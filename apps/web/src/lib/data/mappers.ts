import type {
  Achievement,
  AiConversation,
  AiMessage,
  AiRole,
  DailyActivity,
  Goal,
  GoalStatus,
  Milestone,
  PriorityLevel,
  Task,
  TaskCompletionHistory,
  TaskDifficulty,
  TaskStatus,
  TaskSubtask,
  ThemePreference,
  UserAchievement,
  UserPreferences,
  XpSource,
  XpTransaction,
} from "@nxtstep/shared";

export interface GoalRow {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  target_date: string | null;
  status: GoalStatus;
  progress_percent: number;
  created_at: string;
  updated_at: string;
}

export interface MilestoneRow {
  id: string;
  phase_id: string;
  goal_id: string;
  user_id: string;
  title: string;
  description: string | null;
  order_index: number;
  target_date: string | null;
  completion_criteria: string | null;
  is_completed: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskRow {
  id: string;
  user_id: string;
  goal_id: string | null;
  milestone_id: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: PriorityLevel;
  difficulty?: TaskDifficulty | null;
  subtasks?: unknown;
  due_date: string | null;
  estimated_minutes: number | null;
  xp_reward: number;
  completed_at: string | null;
  rolled_over_count: number;
  created_at: string;
  updated_at: string;
}

export interface DailyActivityRow {
  id: string;
  user_id: string;
  activity_date: string;
  tasks_completed: number;
  minutes_logged: number;
  xp_earned: number;
  created_at: string;
  updated_at: string;
}

export interface XpTransactionRow {
  id: string;
  user_id: string;
  amount: number;
  source: XpSource;
  reference_id: string | null;
  description: string;
  created_at: string;
}

export function mapGoalRow(row: GoalRow): Goal {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    description: row.description,
    targetDate: row.target_date,
    status: row.status,
    progressPercent: row.progress_percent,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapMilestoneRow(row: MilestoneRow): Milestone {
  return {
    id: row.id,
    phaseId: row.phase_id,
    goalId: row.goal_id,
    userId: row.user_id,
    title: row.title,
    description: row.description,
    orderIndex: row.order_index,
    targetDate: row.target_date,
    completionCriteria: row.completion_criteria,
    isCompleted: row.is_completed,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function parseTaskSubtasks(raw: unknown): TaskSubtask[] {
  if (!Array.isArray(raw)) return [];
  const items: TaskSubtask[] = [];
  for (let idx = 0; idx < raw.length; idx += 1) {
    const entry = raw[idx];
    if (typeof entry === "string" && entry.trim()) {
      items.push({ id: `st-${idx}`, title: entry.trim(), completed: false });
    } else if (typeof entry === "object" && entry !== null) {
      const candidate = entry as { id?: unknown; title?: unknown; completed?: unknown };
      if (typeof candidate.title === "string" && candidate.title.trim()) {
        items.push({
          id: typeof candidate.id === "string" && candidate.id ? candidate.id : `st-${idx}`,
          title: candidate.title.trim(),
          completed: Boolean(candidate.completed),
        });
      }
    }
  }
  return items;
}

export function mapTaskRow(row: TaskRow): Task {
  const difficulty: TaskDifficulty =
    row.difficulty === "easy" ||
    row.difficulty === "medium" ||
    row.difficulty === "hard" ||
    row.difficulty === "expert"
      ? row.difficulty
      : "medium";

  return {
    id: row.id,
    userId: row.user_id,
    goalId: row.goal_id,
    milestoneId: row.milestone_id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    difficulty,
    subtasks: parseTaskSubtasks(row.subtasks),
    dueDate: row.due_date,
    estimatedMinutes: row.estimated_minutes,
    xpReward: row.xp_reward,
    completedAt: row.completed_at,
    rolledOverCount: row.rolled_over_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface TaskCompletionHistoryRow {
  id: string;
  task_id: string;
  user_id: string;
  completed_at: string;
  xp_earned: number;
  notes: string | null;
}

export function mapTaskCompletionHistoryRow(row: TaskCompletionHistoryRow): TaskCompletionHistory {
  return {
    id: row.id,
    taskId: row.task_id,
    userId: row.user_id,
    completedAt: row.completed_at,
    xpEarned: row.xp_earned,
    notes: row.notes,
  };
}

export function mapDailyActivityRow(row: DailyActivityRow): DailyActivity {
  return {
    id: row.id,
    userId: row.user_id,
    activityDate: row.activity_date,
    tasksCompleted: row.tasks_completed,
    minutesLogged: row.minutes_logged,
    xpEarned: row.xp_earned,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface AiConversationRow {
  id: string;
  user_id: string;
  goal_id: string | null;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface AiMessageRow {
  id: string;
  conversation_id: string;
  user_id: string;
  role: AiRole;
  content: string;
  suggested_actions: unknown;
  recommended_resources: unknown;
  created_at: string;
}

export function mapAiConversationRow(row: AiConversationRow): AiConversation {
  return {
    id: row.id,
    userId: row.user_id,
    goalId: row.goal_id,
    title: row.title,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapAiMessageRow(row: AiMessageRow): AiMessage {
  const suggestedActions = Array.isArray(row.suggested_actions)
    ? row.suggested_actions.filter((s): s is string => typeof s === "string")
    : [];
  const recommendedResources = Array.isArray(row.recommended_resources)
    ? row.recommended_resources.filter((s): s is string => typeof s === "string")
    : [];

  return {
    id: row.id,
    conversationId: row.conversation_id,
    userId: row.user_id,
    role: row.role,
    content: row.content,
    suggestedActions,
    recommendedResources,
    createdAt: row.created_at,
  };
}

export function mapXpTransactionRow(row: XpTransactionRow): XpTransaction {
  return {
    id: row.id,
    userId: row.user_id,
    amount: row.amount,
    source: row.source,
    referenceId: row.reference_id,
    description: row.description,
    createdAt: row.created_at,
  };
}

export interface AchievementRow {
  id: string;
  code: string;
  title: string;
  description: string;
  icon_name: string;
  xp_reward: number;
  threshold: number;
}

export interface UserAchievementRow {
  id: string;
  user_id: string;
  achievement_id: string;
  unlocked_at: string;
}

export interface UserPreferencesRow {
  id: string;
  user_id: string;
  theme: ThemePreference;
  daily_reminder_enabled: boolean;
  daily_reminder_time: string | null;
  weekly_summary_enabled: boolean;
  milestone_alerts_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export function mapAchievementRow(row: AchievementRow): Achievement {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    description: row.description,
    iconName: row.icon_name,
    xpReward: row.xp_reward,
    threshold: row.threshold,
  };
}

export function mapUserAchievementRow(row: UserAchievementRow): UserAchievement {
  return {
    id: row.id,
    userId: row.user_id,
    achievementId: row.achievement_id,
    unlockedAt: row.unlocked_at,
  };
}

export function mapUserPreferencesRow(row: UserPreferencesRow): UserPreferences {
  return {
    id: row.id,
    userId: row.user_id,
    theme: row.theme,
    dailyReminderEnabled: row.daily_reminder_enabled,
    dailyReminderTime: row.daily_reminder_time,
    weeklySummaryEnabled: row.weekly_summary_enabled,
    milestoneAlertsEnabled: row.milestone_alerts_enabled,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
