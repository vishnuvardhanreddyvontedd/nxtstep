import type { MentorReply } from "@nxtstep/shared";
import type { ApiErrorResponse } from "./errors";

export interface ApiSuccessResponse<T> {
  ok: true;
  data: T;
}

export type ApiResult<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export interface HealthCheckResponse {
  ok: boolean;
  service: string;
  timestamp: string;
}

export interface AiMentorApiResponse {
  conversationId: string;
  reply: MentorReply;
}

export type AuthTokenProvider = () => Promise<string | null>;

export interface ApiClientOptions {
  baseUrl: string;
  getAccessToken?: AuthTokenProvider;
  timeoutMs?: number;
  fetchFn?: typeof fetch;
}
