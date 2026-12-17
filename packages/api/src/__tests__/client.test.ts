import { describe, expect, it, vi } from "vitest";
import { createNxtStepApiClient, NxtStepApiError, toApiErrorResponse } from "../index";

describe("NxtStepApiClient", () => {
  it("checks health endpoint without auth", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ ok: true, service: "nxtstep-web", timestamp: "2026-12-17" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const client = createNxtStepApiClient({
      baseUrl: "http://localhost:3000/",
      fetchFn: fetchMock,
    });

    const health = await client.checkHealth();
    expect(health.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3000/api/health",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("injects bearer token and validates AI mentor response", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: true,
          data: {
            conversationId: "550e8400-e29b-41d4-a716-446655440000",
            reply: {
              answer: "Start with strict TypeScript generics.",
              nextActions: ["Solve 3 generic exercises"],
              recommendedResources: ["TS Handbook"],
            },
          },
        }),
        { status: 200 },
      ),
    );

    const client = createNxtStepApiClient({
      baseUrl: "http://localhost:3000",
      getAccessToken: async () => "jwt-token-123",
      fetchFn: fetchMock,
    });

    const res = await client.sendMentorMessage({ message: "What should I learn next?" });
    expect(res.reply.answer).toContain("TypeScript");

    const [, init] = fetchMock.mock.calls[0] ?? [];
    const headers = init?.headers as Headers;
    expect(headers.get("Authorization")).toBe("Bearer jwt-token-123");
  });

  it("throws UNAUTHORIZED when access token is missing for protected AI route", async () => {
    const client = createNxtStepApiClient({
      baseUrl: "http://localhost:3000",
      getAccessToken: async () => null,
      fetchFn: vi.fn<typeof fetch>(),
    });

    await expect(client.sendMentorMessage({ message: "Help me plan" })).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      status: 401,
    });
  });

  it("throws AI_INVALID_RESPONSE when AI payload fails Zod validation", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: true,
          data: {
            roadmap: { goalTitle: "Broken" },
          },
        }),
        { status: 200 },
      ),
    );

    const client = createNxtStepApiClient({
      baseUrl: "http://localhost:3000",
      getAccessToken: async () => "token",
      fetchFn: fetchMock,
    });

    await expect(
      client.generateRoadmap({
        goalPrompt: "Become a React developer in 90 days",
        skillLevel: "beginner",
        dailyMinutesAvailable: 60,
        learningStyle: "mixed",
      }),
    ).rejects.toMatchObject({
      code: "AI_INVALID_RESPONSE",
      status: 502,
    });
  });

  it("parses structured rate-limit error envelopes", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: false,
          error: {
            code: "RATE_LIMITED",
            message: "Too many AI requests. Please wait a moment.",
          },
        }),
        { status: 429 },
      ),
    );

    const client = createNxtStepApiClient({
      baseUrl: "http://localhost:3000",
      getAccessToken: async () => "token",
      fetchFn: fetchMock,
    });

    await expect(client.sendMentorMessage({ message: "Hello mentor" })).rejects.toMatchObject({
      code: "RATE_LIMITED",
      status: 429,
    });
  });

  it("formats NxtStepApiError cleanly via toApiErrorResponse", () => {
    const err = new NxtStepApiError("TIMEOUT", "Timed out", 504);
    expect(toApiErrorResponse(err)).toEqual({
      status: 504,
      body: {
        ok: false,
        error: {
          code: "TIMEOUT",
          message: "Timed out",
        },
      },
    });
  });
});
