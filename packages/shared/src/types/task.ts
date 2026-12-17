import type { PriorityLevel, TaskDifficulty } from "./roadmap";

export type TaskStatus = "todo" | "in_progress" | "completed" | "skipped";

export interface TaskSubtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  userId: string;
  goalId: string | null;
  milestoneId: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: PriorityLevel;
  difficulty: TaskDifficulty;
  subtasks: TaskSubtask[];
  dueDate: string | null;
  estimatedMinutes: number | null;
  xpReward: number;
  completedAt: string | null;
  rolledOverCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface TaskCompletionHistory {
  id: string;
  taskId: string;
  userId: string;
  completedAt: string;
  xpEarned: number;
  notes: string | null;
}

export interface TaskFilter {
  search?: string;
  status?: TaskStatus | "all";
  priority?: PriorityLevel | "all";
  goalId?: string;
  dueBefore?: string;
  dueAfter?: string;
}
