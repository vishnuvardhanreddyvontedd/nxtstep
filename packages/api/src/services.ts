import type {
  AiConversation,
  AiMessage,
  DailyActivity,
  DashboardSummary,
  Goal,
  Milestone,
  RoadmapPhase,
  Task,
  TaskCompletionHistory,
  TaskFilter,
  UserAchievement,
  UserPreferences,
  UserProfile,
  XpTransaction,
} from "@nxtstep/shared";
import type {
  CreateGoalInput,
  CreateTaskInput,
  OnboardingFormInput,
  PreferencesUpdateInput,
  ProfileUpdateInput,
  RolloverTasksInput,
  SaveRoadmapInput,
  UpdateGoalInput,
  UpdateTaskInput,
} from "@nxtstep/validation";

export interface ProfileService {
  getProfile(): Promise<UserProfile | null>;
  completeOnboarding(input: OnboardingFormInput): Promise<UserProfile>;
  updateProfile(input: ProfileUpdateInput): Promise<UserProfile>;
  getPreferences(): Promise<UserPreferences | null>;
  updatePreferences(input: PreferencesUpdateInput): Promise<UserPreferences>;
}

export interface GoalService {
  listGoals(): Promise<Goal[]>;
  getGoalById(goalId: string): Promise<Goal | null>;
  createGoal(input: CreateGoalInput): Promise<Goal>;
  updateGoal(goalId: string, input: UpdateGoalInput): Promise<Goal>;
  deleteGoal(goalId: string): Promise<void>;
}

export interface RoadmapService {
  getRoadmapForGoal(goalId: string): Promise<{
    phases: RoadmapPhase[];
    milestones: Milestone[];
  }>;
  saveGeneratedRoadmap(input: SaveRoadmapInput): Promise<Goal>;
  toggleMilestoneCompletion(milestoneId: string, isCompleted: boolean): Promise<Milestone>;
}

export interface TaskService {
  listTasks(filter?: TaskFilter): Promise<Task[]>;
  createTask(input: CreateTaskInput): Promise<Task>;
  updateTask(taskId: string, input: UpdateTaskInput): Promise<Task>;
  deleteTask(taskId: string): Promise<void>;
  completeTask(taskId: string): Promise<{ task: Task; xpAwarded: number }>;
  rolloverTasks(input: RolloverTasksInput): Promise<Task[]>;
  listCompletionHistory(limit?: number): Promise<TaskCompletionHistory[]>;
}

export interface AnalyticsService {
  getDashboardSummary(): Promise<DashboardSummary>;
  getDailyActivity(days: number): Promise<DailyActivity[]>;
  getXpTransactions(limit?: number): Promise<XpTransaction[]>;
  getUserAchievements(): Promise<UserAchievement[]>;
}

export interface MentorService {
  listConversations(): Promise<AiConversation[]>;
  listMessages(conversationId: string): Promise<AiMessage[]>;
}
