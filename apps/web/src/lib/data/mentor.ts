import type { AiConversation, AiMessage, Goal, MentorContext } from "@nxtstep/shared";
import {
  mapAiConversationRow,
  mapAiMessageRow,
  mapGoalRow,
  type AiConversationRow,
  type AiMessageRow,
  type GoalRow,
} from "@/lib/data/mappers";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface MentorPageData {
  conversations: AiConversation[];
  activeConversationId: string | null;
  messages: AiMessage[];
  goals: Goal[];
  selectedGoalId: string | null;
  context: MentorContext;
}

export async function getMentorPageData(
  userId: string,
  requestedConversationId?: string | null,
  requestedGoalId?: string | null,
): Promise<MentorPageData> {
  const supabase = await createSupabaseServerClient();

  const [convsRes, goalsRes, profileRes, tasksRes] = await Promise.all([
    supabase
      .from("ai_conversations")
      .select("id, user_id, goal_id, title, created_at, updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(25),
    supabase
      .from("goals")
      .select(
        "id, user_id, title, description, target_date, status, progress_percent, created_at, updated_at",
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("profiles")
      .select("skill_level, primary_goal")
      .eq("id", userId)
      .maybeSingle<{ skill_level: string | null; primary_goal: string | null }>(),
    supabase
      .from("tasks")
      .select("title")
      .eq("user_id", userId)
      .in("status", ["todo", "in_progress"])
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(5),
  ]);

  const conversations = ((convsRes.data ?? []) as AiConversationRow[]).map(mapAiConversationRow);
  const goals = ((goalsRes.data ?? []) as GoalRow[]).map(mapGoalRow);

  const activeConv =
    requestedConversationId === "new"
      ? null
      : ((requestedConversationId
          ? conversations.find((c) => c.id === requestedConversationId)
          : conversations[0]) ?? null);

  let messages: AiMessage[] = [];
  if (activeConv) {
    const { data: msgRows } = await supabase
      .from("ai_messages")
      .select(
        "id, conversation_id, user_id, role, content, suggested_actions, recommended_resources, created_at",
      )
      .eq("conversation_id", activeConv.id)
      .eq("user_id", userId)
      .order("created_at", { ascending: true });

    messages = ((msgRows ?? []) as AiMessageRow[]).map(mapAiMessageRow);
  }

  const resolvedGoal =
    (requestedGoalId ? goals.find((g) => g.id === requestedGoalId) : null) ??
    (activeConv?.goalId ? goals.find((g) => g.id === activeConv.goalId) : null) ??
    goals.find((g) => g.status === "active") ??
    goals[0] ??
    null;

  let currentPhaseTitle: string | null = null;
  if (resolvedGoal) {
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
    activeGoalProgress: resolvedGoal?.progressPercent ?? null,
    currentPhaseTitle,
    skillLevel: profileRes.data?.skill_level ?? null,
    pendingTaskTitles: ((tasksRes.data ?? []) as Array<{ title: string }>).map((t) => t.title),
  };

  return {
    conversations,
    activeConversationId: activeConv?.id ?? null,
    messages,
    goals,
    selectedGoalId: resolvedGoal?.id ?? null,
    context,
  };
}
