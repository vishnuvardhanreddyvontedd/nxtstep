import type {
  Achievement,
  DailyActivity,
  Goal,
  MonthlyProgressPoint,
  Task,
  UserAchievement,
  WeeklyProgressPoint,
  WeeklyTrendPoint,
  XpHistoryPoint,
  XpSource,
  XpTransaction,
  ConsistencySummary,
  GoalAnalyticsSummary,
} from "../types";
import { addDaysToIsoDate, getLastNDaysIsoDates, parseIsoDateUtc, toIsoDate } from "./date";

export interface AchievementMetrics {
  completedTasksCount: number;
  currentStreak: number;
  longestStreak: number;
  completedGoalsCount: number;
  roadmapsCount: number;
}

export interface AchievementStatusItem {
  achievement: Achievement;
  unlocked: boolean;
  unlockedAt: string | null;
  currentValue: number;
  targetValue: number;
  progressPercent: number;
}

function formatShortMonthDay(isoDate: string): string {
  const utc = parseIsoDateUtc(isoDate);
  return utc.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function formatMonthLabel(monthKey: string): string {
  const utc = parseIsoDateUtc(`${monthKey}-01`);
  return utc.toLocaleDateString("en-US", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
}

function getPreviousMonthKeys(months: number, todayIso: string): string[] {
  if (months <= 0) return [];
  const base = parseIsoDateUtc(todayIso);
  const startYear = base.getUTCFullYear();
  const startMonth = base.getUTCMonth();
  const keys: string[] = [];

  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const dt = new Date(Date.UTC(startYear, startMonth - offset, 1));
    keys.push(toIsoDate(dt).slice(0, 7));
  }
  return keys;
}

export function buildDailyActivitySeries(
  activities: DailyActivity[],
  days: number,
  todayIso: string = toIsoDate(),
): WeeklyProgressPoint[] {
  const dates = getLastNDaysIsoDates(days, todayIso);
  const byDate = new Map(activities.map((item) => [item.activityDate, item]));

  return dates.map((date) => {
    const entry = byDate.get(date);
    return {
      date,
      label: formatShortMonthDay(date),
      tasksCompleted: entry?.tasksCompleted ?? 0,
      xpEarned: entry?.xpEarned ?? 0,
      minutesLogged: entry?.minutesLogged ?? 0,
    };
  });
}

export function buildWeeklyTrendSeries(
  activities: DailyActivity[],
  weeks: number,
  todayIso: string = toIsoDate(),
): WeeklyTrendPoint[] {
  if (weeks <= 0) return [];
  const totalDays = weeks * 7;
  const dates = getLastNDaysIsoDates(totalDays, todayIso);
  const byDate = new Map(activities.map((item) => [item.activityDate, item]));
  const result: WeeklyTrendPoint[] = [];

  for (let w = 0; w < weeks; w += 1) {
    const slice = dates.slice(w * 7, (w + 1) * 7);
    const weekStart = slice[0] ?? addDaysToIsoDate(todayIso, -(totalDays - 1));
    const weekEnd = slice[slice.length - 1] ?? todayIso;
    let tasksCompleted = 0;
    let minutesLogged = 0;
    let xpEarned = 0;
    let activeDays = 0;

    for (const date of slice) {
      const entry = byDate.get(date);
      if (entry) {
        tasksCompleted += entry.tasksCompleted;
        minutesLogged += entry.minutesLogged;
        xpEarned += entry.xpEarned;
        if (entry.tasksCompleted > 0 || entry.minutesLogged > 0 || entry.xpEarned > 0) {
          activeDays += 1;
        }
      }
    }

    result.push({
      weekStart,
      weekEnd,
      label: formatShortMonthDay(weekStart),
      tasksCompleted,
      minutesLogged,
      xpEarned,
      activeDays,
    });
  }

  return result;
}

export function buildMonthlyProgressSeries(
  activities: DailyActivity[],
  months: number,
  todayIso: string = toIsoDate(),
): MonthlyProgressPoint[] {
  const keys = getPreviousMonthKeys(months, todayIso);
  const buckets = new Map<string, MonthlyProgressPoint>();

  for (const monthKey of keys) {
    buckets.set(monthKey, {
      monthKey,
      label: formatMonthLabel(monthKey),
      tasksCompleted: 0,
      minutesLogged: 0,
      xpEarned: 0,
      activeDays: 0,
    });
  }

  for (const entry of activities) {
    const monthKey = entry.activityDate.slice(0, 7);
    const bucket = buckets.get(monthKey);
    if (!bucket) continue;
    bucket.tasksCompleted += entry.tasksCompleted;
    bucket.minutesLogged += entry.minutesLogged;
    bucket.xpEarned += entry.xpEarned;
    if (entry.tasksCompleted > 0 || entry.minutesLogged > 0 || entry.xpEarned > 0) {
      bucket.activeDays += 1;
    }
  }

  return keys.map((k) => buckets.get(k)!);
}

export function buildGoalCompletionSummary(goals: Goal[], tasks: Task[]): GoalAnalyticsSummary {
  const nonSkippedTasks = tasks.filter((t) => t.status !== "skipped");
  const completedTasks = nonSkippedTasks.filter((t) => t.status === "completed").length;

  const perGoalTasks = new Map<string, { total: number; completed: number }>();
  for (const task of nonSkippedTasks) {
    if (!task.goalId) continue;
    const stats = perGoalTasks.get(task.goalId) ?? { total: 0, completed: 0 };
    stats.total += 1;
    if (task.status === "completed") {
      stats.completed += 1;
    }
    perGoalTasks.set(task.goalId, stats);
  }

  const activeCount = goals.filter((g) => g.status === "active").length;
  const completedCount = goals.filter((g) => g.status === "completed").length;
  const pausedCount = goals.filter((g) => g.status === "paused").length;
  const archivedCount = goals.filter((g) => g.status === "archived").length;

  const averageProgressPercent =
    goals.length > 0
      ? Math.round(goals.reduce((sum, g) => sum + g.progressPercent, 0) / goals.length)
      : 0;

  const taskCompletionRatePercent =
    nonSkippedTasks.length > 0 ? Math.round((completedTasks / nonSkippedTasks.length) * 100) : 0;

  return {
    totalGoals: goals.length,
    activeCount,
    completedCount,
    pausedCount,
    archivedCount,
    averageProgressPercent,
    totalTasks: nonSkippedTasks.length,
    completedTasks,
    taskCompletionRatePercent,
    goals: goals.map((goal) => {
      const counts = perGoalTasks.get(goal.id) ?? { total: 0, completed: 0 };
      return {
        goalId: goal.id,
        title: goal.title,
        status: goal.status,
        progressPercent: goal.progressPercent,
        completedTasks: counts.completed,
        totalTasks: counts.total,
      };
    }),
  };
}

export function buildConsistencyMetrics(
  activities: DailyActivity[],
  windowDays: number,
  currentStreak: number,
  longestStreak: number,
  todayIso: string = toIsoDate(),
): ConsistencySummary {
  const series = buildDailyActivitySeries(activities, windowDays, todayIso);
  let activeDays = 0;
  let totalMinutesInWindow = 0;
  let totalTasksInWindow = 0;

  for (const point of series) {
    totalMinutesInWindow += point.minutesLogged;
    totalTasksInWindow += point.tasksCompleted;
    if (point.tasksCompleted > 0 || point.minutesLogged > 0 || point.xpEarned > 0) {
      activeDays += 1;
    }
  }

  const safeWindow = Math.max(1, windowDays);
  const consistencyRatePercent = Math.min(100, Math.round((activeDays / safeWindow) * 100));
  const avgTasksPerActiveDay =
    activeDays > 0 ? Math.round((totalTasksInWindow / activeDays) * 10) / 10 : 0;

  return {
    windowDays,
    activeDays,
    consistencyRatePercent,
    avgTasksPerActiveDay,
    totalMinutesInWindow,
    totalTasksInWindow,
    currentStreak: Math.max(0, currentStreak),
    longestStreak: Math.max(currentStreak, longestStreak, 0),
  };
}

export function buildXpHistorySeries(
  transactions: XpTransaction[],
  days: number,
  todayIso: string = toIsoDate(),
): XpHistoryPoint[] {
  const dates = getLastNDaysIsoDates(days, todayIso);
  const firstDate = dates[0] ?? todayIso;
  const dailyXp = new Map<string, number>();
  let baselineXp = 0;

  for (const tx of transactions) {
    const txDate = tx.createdAt.slice(0, 10);
    if (txDate < firstDate) {
      baselineXp += tx.amount;
    } else if (txDate <= todayIso) {
      dailyXp.set(txDate, (dailyXp.get(txDate) ?? 0) + tx.amount);
    }
  }

  let runningXp = Math.max(0, baselineXp);
  return dates.map((date) => {
    const earned = dailyXp.get(date) ?? 0;
    runningXp = Math.max(0, runningXp + earned);
    return {
      date,
      label: formatShortMonthDay(date),
      xpEarned: earned,
      cumulativeXp: runningXp,
    };
  });
}

export function summarizeXpBySource(transactions: XpTransaction[]): Record<XpSource, number> {
  const summary: Record<XpSource, number> = {
    task_completed: 0,
    milestone_completed: 0,
    streak_bonus: 0,
    goal_completed: 0,
    achievement_unlocked: 0,
  };

  for (const tx of transactions) {
    summary[tx.source] += tx.amount;
  }

  return summary;
}

export function getAchievementCurrentValue(code: string, metrics: AchievementMetrics): number {
  const bestStreak = Math.max(metrics.currentStreak, metrics.longestStreak);

  switch (code) {
    case "first_step":
    case "tasks_10":
    case "tasks_50":
      return Math.max(0, metrics.completedTasksCount);
    case "streak_3":
    case "streak_7":
    case "streak_30":
      return Math.max(0, bestStreak);
    case "roadmap_architect":
      return Math.max(0, metrics.roadmapsCount);
    case "goal_finisher":
      return Math.max(0, metrics.completedGoalsCount);
    default:
      return 0;
  }
}

export function evaluateAchievementProgress(
  achievements: Achievement[],
  userAchievements: UserAchievement[],
  metrics: AchievementMetrics,
): AchievementStatusItem[] {
  const unlockedById = new Map(userAchievements.map((ua) => [ua.achievementId, ua]));

  return achievements.map((achievement) => {
    const unlockedRecord = unlockedById.get(achievement.id);
    const unlocked = Boolean(unlockedRecord);
    const rawValue = getAchievementCurrentValue(achievement.code, metrics);
    const targetValue = Math.max(1, achievement.threshold);
    const clampedValue = unlocked ? targetValue : Math.min(targetValue, rawValue);
    const progressPercent = unlocked
      ? 100
      : Math.min(100, Math.round((clampedValue / targetValue) * 100));

    return {
      achievement,
      unlocked,
      unlockedAt: unlockedRecord?.unlockedAt ?? null,
      currentValue: clampedValue,
      targetValue,
      progressPercent,
    };
  });
}
