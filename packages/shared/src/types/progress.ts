export interface DailyActivity {
  id: string;
  userId: string;
  activityDate: string;
  tasksCompleted: number;
  minutesLogged: number;
  xpEarned: number;
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyProgressPoint {
  date: string;
  label: string;
  tasksCompleted: number;
  xpEarned: number;
  minutesLogged: number;
}

export interface WeeklyTrendPoint {
  weekStart: string;
  weekEnd: string;
  label: string;
  tasksCompleted: number;
  minutesLogged: number;
  xpEarned: number;
  activeDays: number;
}

export interface MonthlyProgressPoint {
  monthKey: string;
  label: string;
  tasksCompleted: number;
  minutesLogged: number;
  xpEarned: number;
  activeDays: number;
}

export interface GoalCompletionBreakdownItem {
  goalId: string;
  title: string;
  status: string;
  progressPercent: number;
  completedTasks: number;
  totalTasks: number;
}

export interface GoalAnalyticsSummary {
  totalGoals: number;
  activeCount: number;
  completedCount: number;
  pausedCount: number;
  archivedCount: number;
  averageProgressPercent: number;
  totalTasks: number;
  completedTasks: number;
  taskCompletionRatePercent: number;
  goals: GoalCompletionBreakdownItem[];
}

export interface ConsistencySummary {
  windowDays: number;
  activeDays: number;
  consistencyRatePercent: number;
  avgTasksPerActiveDay: number;
  totalMinutesInWindow: number;
  totalTasksInWindow: number;
  currentStreak: number;
  longestStreak: number;
}

export interface XpHistoryPoint {
  date: string;
  label: string;
  xpEarned: number;
  cumulativeXp: number;
}

export interface DashboardSummary {
  activeGoalsCount: number;
  todayTasksTotal: number;
  todayTasksCompleted: number;
  dailyProgressPercent: number;
  currentStreak: number;
  totalXp: number;
  currentLevel: number;
  upcomingMilestonesCount: number;
}
