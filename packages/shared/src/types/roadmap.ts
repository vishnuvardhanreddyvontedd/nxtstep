export type PriorityLevel = "low" | "medium" | "high" | "urgent";
export type TaskDifficulty = "easy" | "medium" | "hard" | "expert";

export interface RoadmapPhase {
  id: string;
  goalId: string;
  userId: string;
  title: string;
  description: string | null;
  orderIndex: number;
  estimatedDays: number;
  learningObjectives: string[];
  completionCriteria: string | null;
  isCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Milestone {
  id: string;
  phaseId: string;
  goalId: string;
  userId: string;
  title: string;
  description: string | null;
  orderIndex: number;
  targetDate: string | null;
  completionCriteria: string | null;
  isCompleted: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GeneratedTask {
  title: string;
  description: string;
  estimatedMinutes: number;
  priority: PriorityLevel;
  difficulty: TaskDifficulty;
  dayOffset: number;
  subtasks: string[];
  resources: string[];
}

export interface GeneratedMilestone {
  title: string;
  description: string;
  weekNumber: number;
  completionCriteria: string;
  tasks: GeneratedTask[];
}

export interface GeneratedPhase {
  title: string;
  description: string;
  estimatedDays: number;
  learningObjectives: string[];
  completionCriteria: string;
  milestones: GeneratedMilestone[];
}

export interface GeneratedRoadmap {
  goalTitle: string;
  summary: string;
  totalEstimatedDays: number;
  recommendedDailyMinutes: number;
  phases: GeneratedPhase[];
}
