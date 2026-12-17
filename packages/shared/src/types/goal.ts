export type GoalStatus = "active" | "paused" | "completed" | "archived";

export interface Goal {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  targetDate: string | null;
  status: GoalStatus;
  progressPercent: number;
  createdAt: string;
  updatedAt: string;
}
