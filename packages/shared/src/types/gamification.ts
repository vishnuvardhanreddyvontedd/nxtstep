export type XpSource =
  | "task_completed"
  | "milestone_completed"
  | "streak_bonus"
  | "goal_completed"
  | "achievement_unlocked";

export interface XpTransaction {
  id: string;
  userId: string;
  amount: number;
  source: XpSource;
  referenceId: string | null;
  description: string;
  createdAt: string;
}

export interface Achievement {
  id: string;
  code: string;
  title: string;
  description: string;
  iconName: string;
  xpReward: number;
  threshold: number;
}

export interface UserAchievement {
  id: string;
  userId: string;
  achievementId: string;
  unlockedAt: string;
  achievement?: Achievement;
}

export interface LevelProgress {
  level: number;
  totalXp: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
}
