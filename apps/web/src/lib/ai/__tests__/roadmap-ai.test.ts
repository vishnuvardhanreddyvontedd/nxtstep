import { NxtStepApiError } from "@nxtstep/api";
import { aiGeneratedRoadmapSchema, aiMentorResponseSchema } from "@nxtstep/validation";
import { describe, expect, it } from "vitest";
import { buildMentorPrompt, buildRoadmapPrompt, toGeminiJsonSchema } from "../gemini";
import { enforceUserRateLimit, resetRateLimitStore } from "../rate-limit";

describe("AI roadmap helpers", () => {
  it("converts Zod roadmap schema into Gemini JSON schema without state-exploding bounds", () => {
    const jsonSchema = toGeminiJsonSchema(aiGeneratedRoadmapSchema);
    const serialized = JSON.stringify(jsonSchema);
    expect(jsonSchema.type).toBe("object");
    expect(jsonSchema.$schema).toBeUndefined();
    expect(jsonSchema.additionalProperties).toBeUndefined();
    expect(jsonSchema.properties).toBeDefined();
    expect(serialized).not.toContain('"minItems"');
    expect(serialized).not.toContain('"maxItems"');
    expect(serialized).not.toContain('"minLength"');
    expect(serialized).not.toContain('"maxLength"');
    expect(serialized).not.toContain('"minimum"');
    expect(serialized).not.toContain('"maximum"');
  });

  it("builds tailored roadmap prompts from user parameters", () => {
    const { systemInstruction, userPrompt } = buildRoadmapPrompt({
      goalPrompt: "Become a job-ready React developer in 90 days",
      skillLevel: "beginner",
      dailyMinutesAvailable: 60,
      learningStyle: "hands_on",
      targetDate: "2027-03-17",
      currentExperience: "Basic HTML and JS",
    });

    expect(systemInstruction).toContain("JSON");
    expect(userPrompt).toContain("React developer");
    expect(userPrompt).toContain("60 minutes/day");
    expect(userPrompt).toContain("hands_on");
  });

  it("builds context-grounded AI mentor prompts and converts mentor response schema", () => {
    const jsonSchema = toGeminiJsonSchema(aiMentorResponseSchema);
    expect(jsonSchema.type).toBe("object");
    expect(jsonSchema.$schema).toBeUndefined();

    const { systemInstruction, userPrompt } = buildMentorPrompt({
      message: "Why does my useEffect re-fetch endlessly?",
      context: {
        activeGoalTitle: "React Engineer in 90 days",
        activeGoalProgress: 42,
        currentPhaseTitle: "Hooks & State",
        skillLevel: "intermediate",
        pendingTaskTitles: ["Refactor useAsync hook"],
      },
      history: [{ role: "user", content: "I am starting Phase 2." }],
    });

    expect(systemInstruction).toContain("JSON");
    expect(userPrompt).toContain("React Engineer in 90 days (42% complete)");
    expect(userPrompt).toContain("Hooks & State");
    expect(userPrompt).toContain("Refactor useAsync hook");
    expect(userPrompt).toContain("Why does my useEffect re-fetch endlessly?");
  });

  it("enforces per-user AI rate limits with 429 RATE_LIMITED", () => {
    resetRateLimitStore();
    enforceUserRateLimit("user-1", { maxRequests: 2, windowMs: 60_000 });
    enforceUserRateLimit("user-1", { maxRequests: 2, windowMs: 60_000 });

    expect(() => enforceUserRateLimit("user-1", { maxRequests: 2, windowMs: 60_000 })).toThrowError(
      NxtStepApiError,
    );

    try {
      enforceUserRateLimit("user-1", { maxRequests: 2, windowMs: 60_000 });
    } catch (err) {
      expect(err).toBeInstanceOf(NxtStepApiError);
      expect((err as NxtStepApiError).code).toBe("RATE_LIMITED");
      expect((err as NxtStepApiError).status).toBe(429);
    }
  });
});
