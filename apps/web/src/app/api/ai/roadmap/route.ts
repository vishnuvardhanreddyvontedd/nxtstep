import { NxtStepApiError, toApiErrorResponse } from "@nxtstep/api";
import { aiGeneratedRoadmapSchema, generateRoadmapRequestSchema } from "@nxtstep/validation";
import { NextResponse, type NextRequest } from "next/server";
import { buildRoadmapPrompt, generateStructuredJson } from "@/lib/ai/gemini";
import { enforceUserRateLimit } from "@/lib/ai/rate-limit";
import { getApiRequestAuth } from "@/lib/auth/api-auth";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const auth = await getApiRequestAuth(request);
    if (!auth) {
      throw new NxtStepApiError("UNAUTHORIZED", "Authentication is required.", 401);
    }

    enforceUserRateLimit(auth.userId, { maxRequests: 8, windowMs: 5 * 60 * 1000 });

    let body: unknown;
    try {
      body = (await request.json()) as unknown;
    } catch {
      throw new NxtStepApiError("VALIDATION_ERROR", "Request body must be valid JSON.", 400);
    }

    const parsed = generateRoadmapRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new NxtStepApiError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid roadmap generation request.",
        400,
      );
    }

    const { systemInstruction, userPrompt } = buildRoadmapPrompt(parsed.data);
    const roadmap = await generateStructuredJson({
      systemInstruction,
      userPrompt,
      schema: aiGeneratedRoadmapSchema,
      model: process.env.GEMINI_ROADMAP_MODEL?.trim() || "gemini-3.5-flash-lite",
      timeoutMs: 45_000,
      temperature: 0.45,
      maxOutputTokens: 3600,
    });

    return NextResponse.json({
      ok: true,
      data: { roadmap },
    });
  } catch (error) {
    const formatted = toApiErrorResponse(error);
    return NextResponse.json(formatted.body, { status: formatted.status });
  }
}
