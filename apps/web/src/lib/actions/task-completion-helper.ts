import {
  calculateGoalProgress,
  calculateLevelFromXp,
  calculateUpdatedStreak,
  toIsoDate,
} from "@nxtstep/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { awardMilestoneXpIfNew, evaluateAndUnlockAchievements } from "@/lib/actions/gamification";
import type { TaskRow } from "@/lib/data/mappers";

/**
 * Records XP, level, streak, completion history, and daily_activity when a task
 * transitions to completed, and recalculates milestone & goal progress.
 */
export async function syncTaskCompletionSideEffects(
  supabase: SupabaseClient,
  userId: string,
  task: Pick<
    TaskRow,
    "id" | "title" | "goal_id" | "milestone_id" | "xp_reward" | "estimated_minutes"
  >,
  options: { newlyCompleted: boolean },
): Promise<void> {
  if (options.newlyCompleted) {
    const nowIso = new Date().toISOString();
    const today = toIsoDate();
    const xpEarned = task.xp_reward;
    const minutes = task.estimated_minutes ?? 15;

    const { data: profileRow } = await supabase
      .from("profiles")
      .select("total_xp, current_streak, longest_streak, last_active_date")
      .eq("id", userId)
      .single<{
        total_xp: number;
        current_streak: number;
        longest_streak: number;
        last_active_date: string | null;
      }>();

    if (profileRow) {
      const nextXp = profileRow.total_xp + xpEarned;
      const nextLevel = calculateLevelFromXp(nextXp);
      const streak = calculateUpdatedStreak(
        profileRow.last_active_date,
        profileRow.current_streak,
        profileRow.longest_streak,
        today,
      );

      await supabase
        .from("profiles")
        .update({
          total_xp: nextXp,
          current_level: nextLevel,
          current_streak: streak.currentStreak,
          longest_streak: streak.longestStreak,
          last_active_date: today,
        })
        .eq("id", userId);
    }

    await supabase.from("task_completion_history").insert({
      task_id: task.id,
      user_id: userId,
      completed_at: nowIso,
      xp_earned: xpEarned,
    });

    await supabase.from("xp_transactions").insert({
      user_id: userId,
      amount: xpEarned,
      source: "task_completed",
      reference_id: task.id,
      description: `Completed "${task.title}"`,
    });

    const { data: existingDaily } = await supabase
      .from("daily_activity")
      .select("id, tasks_completed, minutes_logged, xp_earned")
      .eq("user_id", userId)
      .eq("activity_date", today)
      .maybeSingle<{
        id: string;
        tasks_completed: number;
        minutes_logged: number;
        xp_earned: number;
      }>();

    if (existingDaily) {
      await supabase
        .from("daily_activity")
        .update({
          tasks_completed: existingDaily.tasks_completed + 1,
          minutes_logged: existingDaily.minutes_logged + minutes,
          xp_earned: existingDaily.xp_earned + xpEarned,
        })
        .eq("id", existingDaily.id);
    } else {
      await supabase.from("daily_activity").insert({
        user_id: userId,
        activity_date: today,
        tasks_completed: 1,
        minutes_logged: minutes,
        xp_earned: xpEarned,
      });
    }

    await evaluateAndUnlockAchievements(supabase, userId);
  }

  await recalculateMilestoneCompletionFromTasks(supabase, userId, task.milestone_id);
  await recalculateGoalProgress(supabase, userId, task.goal_id);
}

export async function recalculateMilestoneCompletionFromTasks(
  supabase: SupabaseClient,
  userId: string,
  milestoneId: string | null,
): Promise<void> {
  if (!milestoneId) return;

  const { data: msTasks } = await supabase
    .from("tasks")
    .select("status")
    .eq("milestone_id", milestoneId)
    .eq("user_id", userId)
    .neq("status", "skipped");

  if (!msTasks || msTasks.length === 0) return;

  const allDone = msTasks.every((t) => t.status === "completed");
  const { data: milestoneRow } = await supabase
    .from("milestones")
    .update({
      is_completed: allDone,
      completed_at: allDone ? new Date().toISOString() : null,
    })
    .eq("id", milestoneId)
    .eq("user_id", userId)
    .select("id, title")
    .maybeSingle<{ id: string; title: string }>();

  if (allDone && milestoneRow) {
    await awardMilestoneXpIfNew(supabase, userId, milestoneRow.id, milestoneRow.title);
  }
}

export async function recalculateGoalProgress(
  supabase: SupabaseClient,
  userId: string,
  goalId: string | null,
): Promise<void> {
  if (!goalId) return;

  const { data: goalTasks } = await supabase
    .from("tasks")
    .select("status")
    .eq("goal_id", goalId)
    .eq("user_id", userId)
    .neq("status", "skipped");

  if (!goalTasks) return;

  const progress =
    goalTasks.length > 0
      ? calculateGoalProgress(
          goalTasks.filter((t) => t.status === "completed").length,
          goalTasks.length,
        )
      : 0;

  await supabase
    .from("goals")
    .update({ progress_percent: progress })
    .eq("id", goalId)
    .eq("user_id", userId);
}
