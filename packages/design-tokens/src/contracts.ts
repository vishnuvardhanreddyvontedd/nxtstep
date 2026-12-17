import type { TaskPriority } from "./types-compat";

export type SemanticBadgeTone =
  "default" | "neutral" | "progress" | "highlight" | "success" | "warning" | "error" | "outline";

export type CardElevation = "none" | "subtle" | "card" | "floating";

export interface ProgressRingMetrics {
  clampedPercent: number;
  radius: number;
  circumference: number;
  strokeDashoffset: number;
}

/**
 * Computes platform-independent SVG stroke metrics for ProgressRing on both web and mobile.
 */
export function getProgressRingGeometry(
  percent: number,
  size: number,
  strokeWidth: number,
): ProgressRingMetrics {
  const clampedPercent = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = Math.max(1, (size - strokeWidth) / 2);
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clampedPercent / 100) * circumference;

  return {
    clampedPercent,
    radius,
    circumference,
    strokeDashoffset,
  };
}

/**
 * Extracts crisp 1-2 letter uppercase initials from a name or email.
 */
export function getAvatarInitials(nameOrEmail?: string | null): string {
  if (!nameOrEmail) return "NS";
  const cleaned = nameOrEmail.trim();
  if (!cleaned) return "NS";

  const base = cleaned.includes("@") ? (cleaned.split("@")[0] ?? cleaned) : cleaned;
  const parts = base.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]!.charAt(0)}${parts[1]!.charAt(0)}`.toUpperCase();
  }
  return base.slice(0, 2).toUpperCase();
}

export function getPriorityBadgeTone(priority: TaskPriority): SemanticBadgeTone {
  switch (priority) {
    case "urgent":
      return "error";
    case "high":
      return "warning";
    case "medium":
      return "default";
    case "low":
      return "neutral";
  }
}

export interface StatCardModel {
  label: string;
  value: string | number;
  hint?: string;
  tone?: SemanticBadgeTone;
}

export interface GoalCardModel {
  id: string;
  title: string;
  description?: string | null;
  statusLabel: string;
  progressPercent: number;
  targetDate?: string | null;
  category?: string | null;
}

export interface RoadmapCardModel {
  id: string;
  title: string;
  phaseCount: number;
  milestoneCount: number;
  completedMilestones: number;
  totalEstimatedDays?: number;
}

export interface TaskCardModel {
  id: string;
  title: string;
  description?: string | null;
  estimatedMinutes?: number | null;
  priority: TaskPriority;
  completed: boolean;
  dueLabel?: string | null;
}

export interface AchievementCardModel {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  unlocked: boolean;
  unlockedAtLabel?: string | null;
}
