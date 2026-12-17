import {
  addDaysToIsoDate,
  buildConsistencyMetrics,
  buildDailyActivitySeries,
  buildGoalCompletionSummary,
  buildMonthlyProgressSeries,
  buildWeeklyTrendSeries,
  buildXpHistorySeries,
  evaluateAchievementProgress,
  getLevelProgress,
  summarizeXpBySource,
  toIsoDate,
  type AchievementStatusItem,
  type ConsistencySummary,
  type GoalAnalyticsSummary,
  type LevelProgress,
  type MonthlyProgressPoint,
  type UserProfile,
  type WeeklyProgressPoint,
  type WeeklyTrendPoint,
  type XpHistoryPoint,
  type XpSource,
  type XpTransaction,
} from "@nxtstep/shared";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  mapAchievementRow,
  mapDailyActivityRow,
  mapGoalRow,
  mapTaskRow,
  mapUserAchievementRow,
  mapXpTransactionRow,
  type AchievementRow,
  type DailyActivityRow,
  type GoalRow,
  type TaskRow,
  type UserAchievementRow,
  type XpTransactionRow,
} from "./mappers";

export interface AnalyticsPageData {
  levelProgress: LevelProgress;
  dailyActivity30: WeeklyProgressPoint[];
  weeklyTrends6: WeeklyTrendPoint[];
  monthlyProgress6: MonthlyProgressPoint[];
  goalSummary: GoalAnalyticsSummary;
  consistency30: ConsistencySummary;
  xpHistory30: XpHistoryPoint[];
  xpBySource: Record<XpSource, number>;
  recentXpTransactions: XpTransaction[];
  achievements: AchievementStatusItem[];
  unlockedAchievementsCount: number;
  totalFocusMinutes: number;
}

export async function getAnalyticsData(
  userId: string,
  profile: UserProfile,
): Promise<AnalyticsPageData> {
  const supabase = await createSupabaseServerClient();
  const today = toIsoDate();
  const historyStart = addDaysToIsoDate(today, -180);

  const [goalsRes, tasksRes, activityRes, xpRes, catalogRes, unlockedRes, phasesRes] =
    await Promise.all([
      supabase
        .from("goals")
        .select(
          "id, user_id, title, description, target_date, status, progress_percent, created_at, updated_at",
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .returns<GoalRow[]>(),
      supabase
        .from("tasks")
        .select(
          "id, user_id, goal_id, milestone_id, title, description, status, priority, difficulty, subtasks, due_date, estimated_minutes, xp_reward, completed_at, rolled_over_count, created_at, updated_at",
        )
        .eq("user_id", userId)
        .returns<TaskRow[]>(),
      supabase
        .from("daily_activity")
        .select(
          "id, user_id, activity_date, tasks_completed, minutes_logged, xp_earned, created_at, updated_at",
        )
        .eq("user_id", userId)
        .gte("activity_date", historyStart)
        .lte("activity_date", today)
        .order("activity_date", { ascending: true })
        .returns<DailyActivityRow[]>(),
      supabase
        .from("xp_transactions")
        .select("id, user_id, amount, source, reference_id, description, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(300)
        .returns<XpTransactionRow[]>(),
      supabase
        .from("achievements")
        .select("id, code, title, description, icon_name, xp_reward, threshold")
        .order("threshold", { ascending: true })
        .order("xp_reward", { ascending: true })
        .returns<AchievementRow[]>(),
      supabase
        .from("user_achievements")
        .select("id, user_id, achievement_id, unlocked_at")
        .eq("user_id", userId)
        .returns<UserAchievementRow[]>(),
      supabase
        .from("roadmap_phases")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId),
    ]);

  const goals = (goalsRes.data ?? []).map(mapGoalRow);
  const tasks = (tasksRes.data ?? []).map(mapTaskRow);
  const activities = (activityRes.data ?? []).map(mapDailyActivityRow);
  const transactions = (xpRes.data ?? []).map(mapXpTransactionRow);
  const catalog = (catalogRes.data ?? []).map(mapAchievementRow);
  const userAchievements = (unlockedRes.data ?? []).map(mapUserAchievementRow);

  const dailyActivity30 = buildDailyActivitySeries(activities, 30, today);
  const weeklyTrends6 = buildWeeklyTrendSeries(activities, 6, today);
  const monthlyProgress6 = buildMonthlyProgressSeries(activities, 6, today);
  const goalSummary = buildGoalCompletionSummary(goals, tasks);
  const consistency30 = buildConsistencyMetrics(
    activities,
    30,
    profile.currentStreak,
    profile.longestStreak,
    today,
  );
  const xpHistory30 = buildXpHistorySeries(transactions, 30, today);
  const xpBySource = summarizeXpBySource(transactions);

  const achievements = evaluateAchievementProgress(catalog, userAchievements, {
    completedTasksCount: goalSummary.completedTasks,
    currentStreak: profile.currentStreak,
    longestStreak: profile.longestStreak,
    completedGoalsCount: goalSummary.completedCount,
    roadmapsCount: (phasesRes.count ?? 0) > 0 ? 1 : 0,
  });

  const unlockedAchievementsCount = achievements.filter((item) => item.unlocked).length;
  const totalFocusMinutes = activities.reduce((sum, entry) => sum + entry.minutesLogged, 0);

  return {
    levelProgress: getLevelProgress(profile.totalXp),
    dailyActivity30,
    weeklyTrends6,
    monthlyProgress6,
    goalSummary,
    consistency30,
    xpHistory30,
    xpBySource,
    recentXpTransactions: transactions.slice(0, 15),
    achievements,
    unlockedAchievementsCount,
    totalFocusMinutes,
  };
}
