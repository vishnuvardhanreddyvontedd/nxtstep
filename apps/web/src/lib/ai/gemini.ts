import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { NxtStepApiError } from "@nxtstep/api";
import type { AiRole, MentorContext } from "@nxtstep/shared";
import type { GenerateRoadmapRequest } from "@nxtstep/validation";
import { z } from "zod";
import { getGeminiApiKey } from "@/lib/env.server";

const DEFAULT_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-3.1-flash-lite";
const FALLBACK_MODELS = ["gemini-3.5-flash-lite"] as const;
const DEFAULT_TIMEOUT_MS = 45_000;
const PER_ATTEMPT_TIMEOUT_MS = 22_000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientHighDemandError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = error.message.toLowerCase();
  return (
    msg.includes("503") ||
    msg.includes("unavailable") ||
    msg.includes("high demand") ||
    msg.includes("overloaded")
  );
}

const UNSUPPORTED_GEMINI_SCHEMA_KEYS = new Set([
  "$schema",
  "additionalProperties",
  "default",
  "exclusiveMaximum",
  "exclusiveMinimum",
  "format",
  "maxItems",
  "maxLength",
  "maximum",
  "minItems",
  "minLength",
  "minimum",
  "multipleOf",
  "pattern",
  "propertyNames",
]);

/**
 * Converts a Zod schema to a structural JSON Schema accepted by Gemini's structured
 * output grammar (stripping length/range/cardinality bounds that cause state explosion,
 * while full Zod bounds remain enforced after parsing via `safeParse`).
 */
export function toGeminiJsonSchema(schema: z.ZodType): Record<string, unknown> {
  const raw = z.toJSONSchema(schema) as Record<string, unknown>;

  function clean(node: unknown): unknown {
    if (Array.isArray(node)) {
      return node.map(clean);
    }
    if (typeof node === "object" && node !== null) {
      const result: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(node)) {
        if (UNSUPPORTED_GEMINI_SCHEMA_KEYS.has(key)) {
          continue;
        }
        result[key] = clean(value);
      }
      return result;
    }
    return node;
  }

  return clean(raw) as Record<string, unknown>;
}

export function buildRoadmapPrompt(input: GenerateRoadmapRequest): {
  systemInstruction: string;
  userPrompt: string;
} {
  const systemInstruction = [
    "You are NxtStep's principal curriculum architect and senior engineering mentor.",
    "Research the domain deeply from first principles and design a realistic, industry-accurate, project-driven learning roadmap tailored to the learner's skill level, daily minutes, target timeline, and learning style.",
    "Output strict valid JSON matching the requested schema.",
    "CRITICAL STRUCTURAL RULES:",
    "- NEVER fall back to a rigid fixed template (do NOT output a generic 3 phases x 2 milestones x 2 tasks shape).",
    "- Scale depth organically to the topic breadth and timeline: short focused goals (1-3 weeks) use 2-3 phases; medium 30-60 day goals use 3-5 phases; comprehensive job-ready or multi-technology goals (60+ days) use 4-6 distinct phases (e.g. Foundations, Core Engineering, Data & Persistence, Auth/Testing/Security, Capstone & Deployment).",
    "- Vary milestones per phase (2 to 4 concrete milestones) and tasks per milestone (2 to 5 varied, hands-on tasks) naturally based on what each milestone actually requires.",
    "- Assign each task an honest difficulty: 'easy' (environment setup, docs reading, focused drills), 'medium' (building components, CRUD endpoints, core exercises), 'hard' (relational DBs, auth, testing suites, state/architecture), or 'expert' (end-to-end capstone, performance/security hardening, CI/CD deployment).",
    "- Include 2 to 4 crisp, actionable subtasks (3-7 words each) ONLY for multi-step tasks that naturally break down into sub-steps; use [] for simple single-step tasks.",
    "- Keep descriptions sharp (1 concise sentence), set realistic estimatedMinutes, and advance dayOffset progressively.",
    "- Include 1-2 real, well-known official documentation or resource titles (no fabricated URLs).",
  ].join(" ");

  const lines = [
    `Goal: ${input.goalPrompt}`,
    `Current skill level: ${input.skillLevel}`,
    `Daily available time: ${input.dailyMinutesAvailable} minutes/day`,
    `Preferred learning style: ${input.learningStyle}`,
    input.targetDate ? `Target completion date: ${input.targetDate}` : null,
    input.currentExperience ? `Current experience: ${input.currentExperience}` : null,
  ].filter(Boolean);

  return {
    systemInstruction,
    userPrompt: lines.join("\n"),
  };
}

export function buildMentorPrompt(input: {
  message: string;
  context: MentorContext;
  history: Array<{ role: AiRole; content: string }>;
}): {
  systemInstruction: string;
  userPrompt: string;
} {
  const systemInstruction = [
    "You are NxtStep's senior engineering and learning mentor.",
    "Explain technical concepts clearly, help debug errors systematically, review progress honestly, and suggest realistic next actions.",
    "Ground your response in the learner's active goal, current roadmap phase, skill level, and pending tasks when available.",
    "Output strict valid JSON matching the requested schema.",
    "Keep nextActions concrete and concise (0 to 4 items) and recommendedResources as real, well-known official docs or resource names (no fabricated URLs).",
  ].join(" ");

  const contextLines = [
    input.context.activeGoalTitle
      ? `Active Goal: ${input.context.activeGoalTitle} (${input.context.activeGoalProgress ?? 0}% complete)`
      : "Active Goal: None selected yet",
    input.context.currentPhaseTitle
      ? `Current Roadmap Phase: ${input.context.currentPhaseTitle}`
      : null,
    input.context.skillLevel ? `Skill Level: ${input.context.skillLevel}` : null,
    input.context.pendingTaskTitles.length > 0
      ? `Pending Tasks: ${input.context.pendingTaskTitles.join("; ")}`
      : "Pending Tasks: None currently queued",
  ].filter(Boolean);

  const historyLines =
    input.history.length > 0
      ? [
          "Recent Conversation:",
          ...input.history.slice(-8).map((m) => `${m.role.toUpperCase()}: ${m.content}`),
        ]
      : [];

  return {
    systemInstruction,
    userPrompt: [
      ...contextLines,
      "",
      ...historyLines,
      historyLines.length > 0 ? "" : null,
      `USER QUESTION: ${input.message}`,
    ]
      .filter((line) => line !== null)
      .join("\n"),
  };
}

function classifyGeminiError(error: unknown): NxtStepApiError {
  if (error instanceof NxtStepApiError) {
    return error;
  }

  if (error instanceof Error) {
    if (error.name === "AbortError" || error.message.toLowerCase().includes("aborted")) {
      return new NxtStepApiError(
        "TIMEOUT",
        "AI generation timed out. Please try again with a slightly narrower goal.",
        504,
      );
    }

    const msg = error.message.toLowerCase();
    if (msg.includes("429") || msg.includes("quota") || msg.includes("rate limit")) {
      return new NxtStepApiError(
        "RATE_LIMITED",
        "AI rate limit reached. Please wait a moment and try again.",
        429,
      );
    }

    if (msg.includes("404") || msg.includes("not_found") || msg.includes("no longer available")) {
      return new NxtStepApiError(
        "AI_UNAVAILABLE",
        "Configured Gemini model is unavailable. Check GEMINI_MODEL on the server.",
        502,
      );
    }

    if (
      msg.includes("api key") ||
      msg.includes("permission") ||
      msg.includes("401") ||
      msg.includes("403")
    ) {
      return new NxtStepApiError(
        "AI_UNAVAILABLE",
        "AI service authentication failed. Check server GEMINI_API_KEY configuration.",
        502,
      );
    }

    if (msg.includes("invalid_argument") || msg.includes("400")) {
      return new NxtStepApiError(
        "AI_INVALID_RESPONSE",
        "The AI request or structured schema was rejected. Please simplify your goal prompt and try again.",
        502,
      );
    }

    if (
      msg.includes("503") ||
      msg.includes("unavailable") ||
      msg.includes("high demand") ||
      msg.includes("overloaded")
    ) {
      return new NxtStepApiError(
        "AI_UNAVAILABLE",
        "Gemini AI is experiencing temporary high demand. Please try again in a few seconds.",
        503,
      );
    }
  }

  return new NxtStepApiError(
    "AI_UNAVAILABLE",
    "Unable to reach the AI service right now. Please try again shortly.",
    502,
  );
}

export async function generateStructuredJson<TSchema extends z.ZodType>(options: {
  systemInstruction: string;
  userPrompt: string;
  schema: TSchema;
  temperature?: number;
  timeoutMs?: number;
  model?: string;
  maxOutputTokens?: number;
}): Promise<z.infer<TSchema>> {
  const apiKey = getGeminiApiKey();
  const ai = new GoogleGenAI({ apiKey });
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const primaryModel = options.model ?? DEFAULT_MODEL;
  const knownModels = [DEFAULT_MODEL, ...FALLBACK_MODELS];
  const candidateModels = [primaryModel, ...knownModels.filter((m) => m !== primaryModel)];
  const jsonSchema = toGeminiJsonSchema(options.schema);

  try {
    let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
    let lastError: unknown = null;

    for (let i = 0; i < candidateModels.length; i++) {
      const model = candidateModels[i]!;
      const hasNext = i < candidateModels.length - 1;
      const attemptController = new AbortController();
      const attemptTimer = hasNext
        ? setTimeout(() => attemptController.abort(), PER_ATTEMPT_TIMEOUT_MS)
        : null;
      const onOverallAbort = () => attemptController.abort();
      controller.signal.addEventListener("abort", onOverallAbort, { once: true });

      try {
        response = await ai.models.generateContent({
          model,
          contents: options.userPrompt,
          config: {
            systemInstruction: options.systemInstruction,
            temperature: options.temperature ?? 0.4,
            maxOutputTokens: options.maxOutputTokens,
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            responseMimeType: "application/json",
            responseJsonSchema: jsonSchema,
            abortSignal: attemptController.signal,
          },
        });
        break;
      } catch (err) {
        lastError = err;
        const attemptTimedOut = attemptController.signal.aborted && !controller.signal.aborted;
        if (
          hasNext &&
          !controller.signal.aborted &&
          (attemptTimedOut || isTransientHighDemandError(err))
        ) {
          console.warn(
            `[NxtStep Gemini] Model ${model} failed (${attemptTimedOut ? "timeout" : "high demand"}); trying fallback ${candidateModels[i + 1]}`,
          );
          if (!attemptTimedOut) {
            await sleep(400);
          }
          continue;
        }
        throw err;
      } finally {
        if (attemptTimer) clearTimeout(attemptTimer);
        controller.signal.removeEventListener("abort", onOverallAbort);
      }
    }

    if (!response) {
      throw lastError ?? new Error("Gemini response unavailable");
    }

    const rawText = response.text?.trim();
    if (!rawText) {
      throw new NxtStepApiError(
        "AI_INVALID_RESPONSE",
        "AI returned an empty response. Please try again.",
        502,
      );
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawText) as unknown;
    } catch {
      throw new NxtStepApiError(
        "AI_INVALID_RESPONSE",
        "AI returned malformed JSON output. Please try again.",
        502,
      );
    }

    const validated = options.schema.safeParse(parsedJson);
    if (!validated.success) {
      throw new NxtStepApiError(
        "AI_INVALID_RESPONSE",
        "AI output failed validation checks. Please try generating again.",
        502,
      );
    }

    return validated.data;
  } catch (error) {
    console.error("[NxtStep Gemini Error]", error instanceof Error ? error.message : error);
    throw classifyGeminiError(error);
  } finally {
    clearTimeout(timer);
  }
}
