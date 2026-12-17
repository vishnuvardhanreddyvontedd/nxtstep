import { calculateLevelFromXp, getAchievementCurrentValue, type XpSource } from "@nxtstep/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AchievementRow } from "@/lib/data/mappers";

const MILESTONE_COMPLETION_XP = 50;
const GOAL_COMPLETION_XP = 100;

async function awardXpAndRecordTransaction(
  supabase: SupabaseClient,
  userId: string,
  amount: number,
  source: XpSource,
  referenceId: string | null,
  description: string,
): Promise<void> {
  if (amount <= 0) return;

  const { data: profileRow } = await supabase
    .from("profiles")
    .select("total_xp")
    .eq("id", userId)
    .single<{ total_xp: number }>();

  if (profileRow) {
    const nextXp = profileRow.total_xp + amount;
    await supabase
      .from("profiles")
      .update({
        total_xp: nextXp,
        current_level: calculateLevelFromXp(nextXp),
      })
      .eq("id", userId);
  }

  await supabase.from("xp_transactions").insert({
    user_id: userId,
    amount,
    source,
    reference_id: referenceId,
    description,
  });
}

/**
 * Evaluates all seeded achievements against live user metrics and unlocks any newly
 * earned badges idempotently, awarding bonus XP and recording XP transactions.
 */
export async function evaluateAndUnlockAchievements(
  supabase: SupabaseClient,
  userId: string,
): Promise<string[]> {
  const [catalogRes, unlockedRes, profileRes, tasksRes, goalsRes, phasesRes] = await Promise.all([
    supabase
      .from("achievements")
      .select("id, code, title, description, icon_name, xp_reward, threshold")
      .returns<AchievementRow[]>(),
    supabase
      .from("user_achievements")
      .select("achievement_id")
      .eq("user_id", userId)
      .returns<{ achievement_id: string }[]>(),
    supabase
      .from("profiles")
      .select("current_streak, longest_streak")
      .eq("id", userId)
      .maybeSingle<{ current_streak: number; longest_streak: number }>(),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("status", "completed"),
    supabase
      .from("goals")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("status", "completed"),
    supabase
      .from("roadmap_phases")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId),
  ]);

  const catalog = catalogRes.data ?? [];
  if (catalog.length === 0) return [];

  const unlockedIds = new Set((unlockedRes.data ?? []).map((row) => row.achievement_id));
  const metrics = {
    completedTasksCount: tasksRes.count ?? 0,
    currentStreak: profileRes.data?.current_streak ?? 0,
    longestStreak: profileRes.data?.longest_streak ?? 0,
    completedGoalsCount: goalsRes.count ?? 0,
    roadmapsCount: (phasesRes.count ?? 0) > 0 ? 1 : 0,
  };

  const newlyUnlockedTitles: string[] = [];

  for (const achievement of catalog) {
    if (unlockedIds.has(achievement.id)) {
      continue;
    }

    const currentValue = getAchievementCurrentValue(achievement.code, metrics);
    if (currentValue < achievement.threshold) {
      continue;
    }

    const { error: insertError } = await supabase.from("user_achievements").insert({
      user_id: userId,
      achievement_id: achievement.id,
    });

    if (!insertError) {
      newlyUnlockedTitles.push(achievement.title);
      await awardXpAndRecordTransaction(
        supabase,
        userId,
        achievement.xp_reward,
        "achievement_unlocked",
        achievement.id,
        `Unlocked "${achievement.title}" achievement`,
      );
    }
  }

  return newlyUnlockedTitles;
}

export async function awardMilestoneXpIfNew(
  supabase: SupabaseClient,
  userId: string,
  milestoneId: string,
  milestoneTitle: string,
): Promise<void> {
  const { data: existing } = await supabase
    .from("xp_transactions")
    .select("id")
    .eq("user_id", userId)
    .eq("source", "milestone_completed")
    .eq("reference_id", milestoneId)
    .maybeSingle<{ id: string }>();

  if (existing) return;

  await awardXpAndRecordTransaction(
    supabase,
    userId,
    MILESTONE_COMPLETION_XP,
    "milestone_completed",
    milestoneId,
    `Completed milestone "${milestoneTitle}"`,
  );
}

export async function awardGoalCompletionAndAchievement(
  supabase: SupabaseClient,
  userId: string,
  goalId: string,
  goalTitle: string,
): Promise<void> {
  const { data: existing } = await supabase
    .from("xp_transactions")
    .select("id")
    .eq("user_id", userId)
    .eq("source", "goal_completed")
    .eq("reference_id", goalId)
    .maybeSingle<{ id: string }>();

  if (!existing) {
    await awardXpAndRecordTransaction(
      supabase,
      userId,
      GOAL_COMPLETION_XP,
      "goal_completed",
      goalId,
      `Completed goal "${goalTitle}"`,
    );
  }

  await evaluateAndUnlockAchievements(supabase, userId);
}
