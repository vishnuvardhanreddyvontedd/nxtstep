import type { LevelProgress, PriorityLevel, TaskDifficulty } from "../types";
import { daysBetweenIsoDates } from "./date";

const BASE_LEVEL_XP = 100;
const LEVEL_STEP_INCREMENT = 50;

/**
 * Total cumulative XP required to reach `level` (Level 1 = 0 XP, Level 2 = 100 XP, Level 3 = 250 XP, ...).
 */
export function getTotalXpForLevel(level: number): number {
  if (level <= 1) {
    return 0;
  }
  const completedSteps = level - 1;
  return (
    completedSteps * BASE_LEVEL_XP +
    ((completedSteps * (completedSteps - 1)) / 2) * LEVEL_STEP_INCREMENT
  );
}

export function calculateLevelFromXp(totalXp: number): number {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (getTotalXpForLevel(level + 1) <= safeXp) {
    level += 1;
  }
  return level;
}

export function getLevelProgress(totalXp: number): LevelProgress {
  const safeXp = Math.max(0, Math.floor(totalXp));
  const level = calculateLevelFromXp(safeXp);
  const currentLevelXp = getTotalXpForLevel(level);
  const nextLevelXp = getTotalXpForLevel(level + 1);
  const span = Math.max(1, nextLevelXp - currentLevelXp);
  const progressPercent = Math.min(100, Math.round(((safeXp - currentLevelXp) / span) * 100));

  return {
    level,
    totalXp: safeXp,
    currentLevelXp,
    nextLevelXp,
    progressPercent,
  };
}

const PRIORITY_XP_BONUS: Record<PriorityLevel, number> = {
  low: 10,
  medium: 20,
  high: 35,
  urgent: 50,
};

const DIFFICULTY_XP_CONFIG: Record<
  TaskDifficulty,
  { base: number; maxDurationBonus: number; perSubtask: number; maxSubtaskBonus: number }
> = {
  easy: { base: 15, maxDurationBonus: 15, perSubtask: 3, maxSubtaskBonus: 15 },
  medium: { base: 30, maxDurationBonus: 20, perSubtask: 4, maxSubtaskBonus: 20 },
  hard: { base: 50, maxDurationBonus: 30, perSubtask: 5, maxSubtaskBonus: 25 },
  expert: { base: 80, maxDurationBonus: 40, perSubtask: 6, maxSubtaskBonus: 30 },
};

export function calculateTaskXpReward(
  priority: PriorityLevel,
  estimatedMinutes: number | null = null,
  difficulty?: TaskDifficulty,
  subtasksCount = 0,
): number {
  const stepSlots =
    estimatedMinutes && estimatedMinutes > 0 ? Math.floor(estimatedMinutes / 15) : 0;

  if (difficulty) {
    const cfg = DIFFICULTY_XP_CONFIG[difficulty];
    const durationBonus = Math.min(cfg.maxDurationBonus, stepSlots * 5);
    const subtaskBonus =
      subtasksCount > 0 ? Math.min(cfg.maxSubtaskBonus, subtasksCount * cfg.perSubtask) : 0;
    return cfg.base + durationBonus + subtaskBonus;
  }

  const base = PRIORITY_XP_BONUS[priority];
  const durationBonus = Math.min(30, stepSlots * 5);
  return base + durationBonus;
}

export interface StreakUpdateResult {
  currentStreak: number;
  longestStreak: number;
  streakIncremented: boolean;
}

export function calculateUpdatedStreak(
  lastActiveDate: string | null,
  currentStreak: number,
  longestStreak: number,
  todayIsoDate: string,
): StreakUpdateResult {
  const safeCurrent = Math.max(0, currentStreak);
  const safeLongest = Math.max(safeCurrent, longestStreak);

  if (!lastActiveDate) {
    return {
      currentStreak: 1,
      longestStreak: Math.max(1, safeLongest),
      streakIncremented: true,
    };
  }

  const diffDays = daysBetweenIsoDates(lastActiveDate, todayIsoDate);

  if (diffDays <= 0) {
    return {
      currentStreak: Math.max(1, safeCurrent),
      longestStreak: Math.max(1, safeLongest),
      streakIncremented: false,
    };
  }

  if (diffDays === 1) {
    const nextStreak = safeCurrent + 1;
    return {
      currentStreak: nextStreak,
      longestStreak: Math.max(nextStreak, safeLongest),
      streakIncremented: true,
    };
  }

  return {
    currentStreak: 1,
    longestStreak: Math.max(1, safeLongest),
    streakIncremented: true,
  };
}
