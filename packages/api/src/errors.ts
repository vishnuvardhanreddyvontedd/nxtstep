export type ApiErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "RATE_LIMITED"
  | "TIMEOUT"
  | "AI_INVALID_RESPONSE"
  | "AI_UNAVAILABLE"
  | "NETWORK_ERROR"
  | "INTERNAL_ERROR";

export interface ApiErrorPayload {
  code: ApiErrorCode;
  message: string;
  details?: Record<string, string[]>;
}

export interface ApiErrorResponse {
  ok: false;
  error: ApiErrorPayload;
}

export class NxtStepApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly details?: Record<string, string[]>;

  constructor(
    code: ApiErrorCode,
    message: string,
    status = 500,
    details?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "NxtStepApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  if (record.ok !== false || typeof record.error !== "object" || record.error === null) {
    return false;
  }
  const err = record.error as Record<string, unknown>;
  return typeof err.code === "string" && typeof err.message === "string";
}

export function toApiErrorResponse(error: unknown): {
  status: number;
  body: ApiErrorResponse;
} {
  if (error instanceof NxtStepApiError) {
    return {
      status: error.status,
      body: {
        ok: false,
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
        },
      },
    };
  }

  return {
    status: 500,
    body: {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: error instanceof Error ? error.message : "An unexpected error occurred",
      },
    },
  };
}

export function mapHttpStatusToErrorCode(status: number): ApiErrorCode {
  if (status === 401) return "UNAUTHORIZED";
  if (status === 403) return "FORBIDDEN";
  if (status === 404) return "NOT_FOUND";
  if (status === 400 || status === 422) return "VALIDATION_ERROR";
  if (status === 429) return "RATE_LIMITED";
  if (status === 504 || status === 408) return "TIMEOUT";
  if (status === 502 || status === 503) return "AI_UNAVAILABLE";
  return "INTERNAL_ERROR";
}
