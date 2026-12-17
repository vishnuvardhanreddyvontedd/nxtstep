import { NxtStepApiError, toApiErrorResponse } from "@nxtstep/api";
import type { AiRole, MentorContext } from "@nxtstep/shared";
import { aiMentorRequestSchema, aiMentorResponseSchema } from "@nxtstep/validation";
import { NextResponse, type NextRequest } from "next/server";
import { buildMentorPrompt, generateStructuredJson } from "@/lib/ai/gemini";
import { enforceUserRateLimit } from "@/lib/ai/rate-limit";
import { getApiRequestAuth } from "@/lib/auth/api-auth";
import {
  mapAiConversationRow,
  mapAiMessageRow,
  type AiConversationRow,
  type AiMessageRow,
} from "@/lib/data/mappers";

export const maxDuration = 60;

const CONVERSATION_SELECT = "id, user_id, goal_id, title, created_at, updated_at";
const MESSAGE_SELECT =
  "id, conversation_id, user_id, role, content, suggested_actions, recommended_resources, created_at";

function deriveConversationTitle(message: string): string {
  const clean = message.trim().replace(/\s+/g, " ");
  return clean.length > 48 ? `${clean.slice(0, 45)}...` : clean;
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getApiRequestAuth(request);
    if (!auth) {
      throw new NxtStepApiError("UNAUTHORIZED", "Authentication is required.", 401);
    }

    enforceUserRateLimit(`mentor:${auth.userId}`, { maxRequests: 20, windowMs: 5 * 60 * 1000 });

    let body: unknown;
    try {
      body = (await request.json()) as unknown;
    } catch {
      throw new NxtStepApiError("VALIDATION_ERROR", "Request body must be valid JSON.", 400);
    }

    const parsed = aiMentorRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new NxtStepApiError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid mentor request.",
        400,
      );
    }

    const { supabase, userId } = auth;
    const { conversationId, goalId, message } = parsed.data;

    // 1. Load existing conversation or create a new one
    let conversationRow: AiConversationRow | null = null;
    if (conversationId) {
      const { data, error } = await supabase
        .from("ai_conversations")
        .select(CONVERSATION_SELECT)
        .eq("id", conversationId)
        .eq("user_id", userId)
        .maybeSingle<AiConversationRow>();

      if (error) {
        throw new NxtStepApiError("INTERNAL_ERROR", error.message, 500);
      }
      if (!data) {
        throw new NxtStepApiError("NOT_FOUND", "Conversation not found.", 404);
      }
      conversationRow = data;
    } else {
      const { data, error } = await supabase
        .from("ai_conversations")
        .insert({
          user_id: userId,
          goal_id: goalId ?? null,
          title: deriveConversationTitle(message),
        })
        .select(CONVERSATION_SELECT)
        .single<AiConversationRow>();

      if (error || !data) {
        throw new NxtStepApiError(
          "INTERNAL_ERROR",
          error?.message ?? "Failed to create mentor session.",
          500,
        );
      }
      conversationRow = data;
    }

    // 2. Load recent conversation messages & user context in parallel
    const targetGoalId = goalId ?? conversationRow.goal_id;

    const [historyRes, profileRes, goalRes, tasksRes] = await Promise.all([
      supabase
        .from("ai_messages")
        .select(MESSAGE_SELECT)
        .eq("conversation_id", conversationRow.id)
        .eq("user_id", userId)
        .order("created_at", { ascending: true })
        .limit(20),
      supabase
        .from("profiles")
        .select("skill_level, primary_goal")
        .eq("id", userId)
        .maybeSingle<{ skill_level: string | null; primary_goal: string | null }>(),
      targetGoalId
        ? supabase
            .from("goals")
            .select("id, title, progress_percent")
            .eq("id", targetGoalId)
            .eq("user_id", userId)
            .maybeSingle<{ id: string; title: string; progress_percent: number }>()
        : supabase
            .from("goals")
            .select("id, title, progress_percent")
            .eq("user_id", userId)
            .eq("status", "active")
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle<{ id: string; title: string; progress_percent: number }>(),
      supabase
        .from("tasks")
        .select("title")
        .eq("user_id", userId)
        .in("status", ["todo", "in_progress"])
        .order("due_date", { ascending: true, nullsFirst: false })
        .limit(5),
    ]);

    const resolvedGoal = goalRes.data ?? null;
    let currentPhaseTitle: string | null = null;
    if (resolvedGoal?.id) {
      const { data: phaseRow } = await supabase
        .from("roadmap_phases")
        .select("title")
        .eq("goal_id", resolvedGoal.id)
        .eq("user_id", userId)
        .eq("is_completed", false)
        .order("order_index", { ascending: true })
        .limit(1)
        .maybeSingle<{ title: string }>();
      currentPhaseTitle = phaseRow?.title ?? null;
    }

    const context: MentorContext = {
      activeGoalTitle: resolvedGoal?.title ?? profileRes.data?.primary_goal ?? null,
      activeGoalProgress: resolvedGoal?.progress_percent ?? null,
      currentPhaseTitle,
      skillLevel: profileRes.data?.skill_level ?? null,
      pendingTaskTitles: ((tasksRes.data ?? []) as Array<{ title: string }>).map((t) => t.title),
    };

    const priorHistory = ((historyRes.data ?? []) as AiMessageRow[]).map((m) => ({
      role: m.role as AiRole,
      content: m.content,
    }));

    // 3. Persist the user message
    const { data: userMsgRow, error: userMsgError } = await supabase
      .from("ai_messages")
      .insert({
        conversation_id: conversationRow.id,
        user_id: userId,
        role: "user",
        content: message,
      })
      .select(MESSAGE_SELECT)
      .single<AiMessageRow>();

    if (userMsgError || !userMsgRow) {
      throw new NxtStepApiError(
        "INTERNAL_ERROR",
        userMsgError?.message ?? "Failed to save user message.",
        500,
      );
    }

    // 4. Generate validated structured reply via Gemini
    const { systemInstruction, userPrompt } = buildMentorPrompt({
      message,
      context,
      history: priorHistory,
    });

    const reply = await generateStructuredJson({
      systemInstruction,
      userPrompt,
      schema: aiMentorResponseSchema,
      temperature: 0.5,
      timeoutMs: 25_000,
      maxOutputTokens: 1024,
    });

    // 5. Persist assistant message & bump conversation timestamp
    const { data: assistantMsgRow, error: assistantMsgError } = await supabase
      .from("ai_messages")
      .insert({
        conversation_id: conversationRow.id,
        user_id: userId,
        role: "assistant",
        content: reply.answer,
        suggested_actions: reply.nextActions,
        recommended_resources: reply.recommendedResources,
      })
      .select(MESSAGE_SELECT)
      .single<AiMessageRow>();

    if (assistantMsgError || !assistantMsgRow) {
      throw new NxtStepApiError(
        "INTERNAL_ERROR",
        assistantMsgError?.message ?? "Failed to save mentor reply.",
        500,
      );
    }

    const { data: refreshedConv } = await supabase
      .from("ai_conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", conversationRow.id)
      .eq("user_id", userId)
      .select(CONVERSATION_SELECT)
      .single<AiConversationRow>();

    return NextResponse.json({
      ok: true,
      data: {
        conversation: mapAiConversationRow(refreshedConv ?? conversationRow),
        userMessage: mapAiMessageRow(userMsgRow),
        assistantMessage: mapAiMessageRow(assistantMsgRow),
        reply,
        context,
      },
    });
  } catch (error) {
    const formatted = toApiErrorResponse(error);
    return NextResponse.json(formatted.body, { status: formatted.status });
  }
}
