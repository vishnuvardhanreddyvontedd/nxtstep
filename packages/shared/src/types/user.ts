export type SkillLevel = "beginner" | "intermediate" | "advanced";

export type LearningStyle = "hands_on" | "reading" | "video" | "mixed";

export type ThemePreference = "system" | "light" | "dark";

export interface UserProfile {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  primaryGoal: string | null;
  skillLevel: SkillLevel | null;
  dailyMinutesAvailable: number | null;
  targetCompletionDate: string | null;
  learningStyle: LearningStyle | null;
  currentExperience: string | null;
  onboardingCompleted: boolean;
  totalXp: number;
  currentLevel: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferences {
  id: string;
  userId: string;
  theme: ThemePreference;
  dailyReminderEnabled: boolean;
  dailyReminderTime: string | null;
  weeklySummaryEnabled: boolean;
  milestoneAlertsEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OnboardingInput {
  fullName: string;
  primaryGoal: string;
  skillLevel: SkillLevel;
  dailyMinutesAvailable: number;
  targetCompletionDate: string;
  learningStyle: LearningStyle;
  currentExperience: string;
}
