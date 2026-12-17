import {
  getLastNDaysIsoDates,
  toIsoDate,
  type Goal,
  type Milestone,
  type Task,
  type WeeklyProgressPoint,
  type XpTransaction,
} from "@nxtstep/shared";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  mapDailyActivityRow,
  mapGoalRow,
  mapMilestoneRow,
  mapTaskRow,
  mapXpTransactionRow,
  type DailyActivityRow,
  type GoalRow,
  type MilestoneRow,
  type TaskRow,
  type XpTransactionRow,
} from "./mappers";

export interface DashboardData {
  goals: Goal[];
  activeGoals: Goal[];
  todayTasks: Task[];
  completedTodayCount: number;
  upcomingMilestones: Milestone[];
  weeklyActivity: WeeklyProgressPoint[];
  recentXpTransactions: XpTransaction[];
}

function formatShortWeekday(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year ?? 2026, (month ?? 1) - 1, day ?? 1));
  return date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
}

export async function getGoalsForUser(userId: string): Promise<Goal[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("goals")
    .select(
      "id, user_id, title, description, target_date, status, progress_percent, created_at, updated_at",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .returns<GoalRow[]>();

  if (error || !data) {
    return [];
  }

  return data.map(mapGoalRow);
}

export async function getDashboardData(userId: string): Promise<DashboardData> {
  const supabase = await createSupabaseServerClient();
  const today = toIsoDate();
  const weekDates = getLastNDaysIsoDates(7, today);
  const weekStart = weekDates[0] ?? today;

  const [goalsRes, tasksRes, milestonesRes, activityRes, xpRes] = await Promise.all([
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
      .or(`due_date.lte.${today},due_date.is.null`)
      .order("due_date", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false })
      .limit(25)
      .returns<TaskRow[]>(),
    supabase
      .from("milestones")
      .select(
        "id, phase_id, goal_id, user_id, title, description, order_index, target_date, completion_criteria, is_completed, completed_at, created_at, updated_at",
      )
      .eq("user_id", userId)
      .eq("is_completed", false)
      .order("target_date", { ascending: true, nullsFirst: false })
      .order("order_index", { ascending: true })
      .limit(5)
      .returns<MilestoneRow[]>(),
    supabase
      .from("daily_activity")
      .select(
        "id, user_id, activity_date, tasks_completed, minutes_logged, xp_earned, created_at, updated_at",
      )
      .eq("user_id", userId)
      .gte("activity_date", weekStart)
      .lte("activity_date", today)
      .returns<DailyActivityRow[]>(),
    supabase
      .from("xp_transactions")
      .select("id, user_id, amount, source, reference_id, description, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(6)
      .returns<XpTransactionRow[]>(),
  ]);

  const goals = (goalsRes.data ?? []).map(mapGoalRow);
  const activeGoals = goals.filter((goal) => goal.status === "active");

  const rawTasks = (tasksRes.data ?? []).map(mapTaskRow);
  const todayTasks = rawTasks.filter(
    (task) =>
      task.status !== "skipped" &&
      (task.status !== "completed" || task.completedAt?.slice(0, 10) === today),
  );
  const completedTodayCount = todayTasks.filter((task) => task.status === "completed").length;

  const upcomingMilestones = (milestonesRes.data ?? []).map(mapMilestoneRow);

  const activityByDate = new Map(
    (activityRes.data ?? []).map((row) => {
      const mapped = mapDailyActivityRow(row);
      return [mapped.activityDate, mapped];
    }),
  );

  const weeklyActivity: WeeklyProgressPoint[] = weekDates.map((date) => {
    const entry = activityByDate.get(date);
    return {
      date,
      label: formatShortWeekday(date),
      tasksCompleted: entry?.tasksCompleted ?? 0,
      xpEarned: entry?.xpEarned ?? 0,
      minutesLogged: entry?.minutesLogged ?? 0,
    };
  });

  const recentXpTransactions = (xpRes.data ?? []).map(mapXpTransactionRow);

  return {
    goals,
    activeGoals,
    todayTasks,
    completedTodayCount,
    upcomingMilestones,
    weeklyActivity,
    recentXpTransactions,
  };
}
