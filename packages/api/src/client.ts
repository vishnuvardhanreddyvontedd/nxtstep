import type { GeneratedRoadmap } from "@nxtstep/shared";
import {
  aiGeneratedRoadmapSchema,
  aiMentorRequestSchema,
  aiMentorResponseSchema,
  generateRoadmapRequestSchema,
  type AiMentorRequest,
  type GenerateRoadmapRequest,
} from "@nxtstep/validation";
import { isApiErrorResponse, mapHttpStatusToErrorCode, NxtStepApiError } from "./errors";
import type { AiMentorApiResponse, ApiClientOptions, HealthCheckResponse } from "./types";

const DEFAULT_TIMEOUT_MS = 30_000;

export class NxtStepApiClient {
  private readonly baseUrl: string;
  private readonly getAccessToken?: () => Promise<string | null>;
  private readonly timeoutMs: number;
  private readonly fetchFn: typeof fetch;

  constructor(options: ApiClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.getAccessToken = options.getAccessToken;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.fetchFn = options.fetchFn ?? fetch;
  }

  async checkHealth(): Promise<HealthCheckResponse> {
    const response = await this.requestRaw("/api/health", { method: "GET" }, false);
    const data = (await this.parseJson(response)) as HealthCheckResponse;
    return data;
  }

  async generateRoadmap(input: GenerateRoadmapRequest): Promise<GeneratedRoadmap> {
    const parsedInput = generateRoadmapRequestSchema.safeParse(input);
    if (!parsedInput.success) {
      throw new NxtStepApiError(
        "VALIDATION_ERROR",
        parsedInput.error.issues[0]?.message ?? "Invalid roadmap request",
        400,
      );
    }

    const response = await this.requestRaw(
      "/api/ai/roadmap",
      {
        method: "POST",
        body: JSON.stringify(parsedInput.data),
      },
      true,
    );

    const payload = await this.parseEnvelope<{ roadmap: unknown }>(response);
    const validated = aiGeneratedRoadmapSchema.safeParse(payload.roadmap);
    if (!validated.success) {
      throw new NxtStepApiError(
        "AI_INVALID_RESPONSE",
        "AI returned an invalid roadmap structure. Please try again.",
        502,
      );
    }

    return validated.data;
  }

  async sendMentorMessage(input: AiMentorRequest): Promise<AiMentorApiResponse> {
    const parsedInput = aiMentorRequestSchema.safeParse(input);
    if (!parsedInput.success) {
      throw new NxtStepApiError(
        "VALIDATION_ERROR",
        parsedInput.error.issues[0]?.message ?? "Invalid mentor request",
        400,
      );
    }

    const response = await this.requestRaw(
      "/api/ai/mentor",
      {
        method: "POST",
        body: JSON.stringify(parsedInput.data),
      },
      true,
    );

    const payload = await this.parseEnvelope<{ conversationId: string; reply: unknown }>(response);
    const validatedReply = aiMentorResponseSchema.safeParse(payload.reply);
    if (!validatedReply.success || typeof payload.conversationId !== "string") {
      throw new NxtStepApiError(
        "AI_INVALID_RESPONSE",
        "AI mentor returned an unexpected response format. Please try again.",
        502,
      );
    }

    return {
      conversationId: payload.conversationId,
      reply: validatedReply.data,
    };
  }

  private async requestRaw(
    path: string,
    init: RequestInit,
    requireAuth: boolean,
  ): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const headers = new Headers(init.headers);
      if (init.body && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }

      if (this.getAccessToken) {
        const token = await this.getAccessToken();
        if (token) {
          headers.set("Authorization", `Bearer ${token}`);
        } else if (requireAuth) {
          throw new NxtStepApiError("UNAUTHORIZED", "Authentication is required.", 401);
        }
      }

      return await this.fetchFn(`${this.baseUrl}${path}`, {
        ...init,
        headers,
        signal: controller.signal,
      });
    } catch (error) {
      if (error instanceof NxtStepApiError) {
        throw error;
      }
      if (error instanceof Error && error.name === "AbortError") {
        throw new NxtStepApiError(
          "TIMEOUT",
          "Request timed out. Please check your connection and try again.",
          504,
        );
      }
      throw new NxtStepApiError(
        "NETWORK_ERROR",
        error instanceof Error ? error.message : "Network request failed.",
        0,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  private async parseJson(response: Response): Promise<unknown> {
    const text = await response.text();
    if (!text) {
      if (!response.ok) {
        throw new NxtStepApiError(
          mapHttpStatusToErrorCode(response.status),
          `Request failed with status ${response.status}`,
          response.status,
        );
      }
      throw new NxtStepApiError("INTERNAL_ERROR", "Server returned an empty response.", 502);
    }

    try {
      return JSON.parse(text) as unknown;
    } catch {
      throw new NxtStepApiError("INTERNAL_ERROR", "Server returned malformed JSON.", 502);
    }
  }

  private async parseEnvelope<T>(response: Response): Promise<T> {
    const json = await this.parseJson(response);

    if (isApiErrorResponse(json)) {
      throw new NxtStepApiError(
        json.error.code,
        json.error.message,
        response.status,
        json.error.details,
      );
    }

    if (!response.ok) {
      throw new NxtStepApiError(
        mapHttpStatusToErrorCode(response.status),
        `Request failed with status ${response.status}`,
        response.status,
      );
    }

    if (typeof json === "object" && json !== null && "ok" in json && "data" in json) {
      const envelope = json as { ok: boolean; data: T };
      if (envelope.ok) {
        return envelope.data;
      }
    }

    return json as T;
  }
}

export function createNxtStepApiClient(options: ApiClientOptions): NxtStepApiClient {
  return new NxtStepApiClient(options);
}
