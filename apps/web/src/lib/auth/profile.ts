import type { SupabaseClient } from "@supabase/supabase-js";
import type { LearningStyle, SkillLevel, UserProfile } from "@nxtstep/shared";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface ProfileRow {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  primary_goal: string | null;
  skill_level: SkillLevel | null;
  daily_minutes_available: number | null;
  target_completion_date: string | null;
  learning_style: LearningStyle | null;
  current_experience: string | null;
  onboarding_completed: boolean;
  total_xp: number;
  current_level: number;
  current_streak: number;
  longest_streak: number;
  last_active_date: string | null;
  created_at: string;
  updated_at: string;
}

export function mapProfileRow(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    avatarUrl: row.avatar_url,
    primaryGoal: row.primary_goal,
    skillLevel: row.skill_level,
    dailyMinutesAvailable: row.daily_minutes_available,
    targetCompletionDate: row.target_completion_date,
    learningStyle: row.learning_style,
    currentExperience: row.current_experience,
    onboardingCompleted: row.onboarding_completed,
    totalXp: row.total_xp,
    currentLevel: row.current_level,
    currentStreak: row.current_streak,
    longestStreak: row.longest_streak,
    lastActiveDate: row.last_active_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function resolveAvatarSignedUrl(
  supabase: SupabaseClient,
  avatarPathOrUrl: string | null,
): Promise<string | null> {
  if (!avatarPathOrUrl) return null;
  if (avatarPathOrUrl.startsWith("http://") || avatarPathOrUrl.startsWith("https://")) {
    return avatarPathOrUrl;
  }

  const { data } = await supabase.storage.from("avatars").createSignedUrl(avatarPathOrUrl, 3600);
  return data?.signedUrl ?? null;
}

export async function getAuthenticatedProfile(): Promise<{
  userId: string;
  email: string;
  profile: UserProfile | null;
} | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data } = await supabase
    .from("profiles")
    .select(
      "id, email, full_name, avatar_url, primary_goal, skill_level, daily_minutes_available, target_completion_date, learning_style, current_experience, onboarding_completed, total_xp, current_level, current_streak, longest_streak, last_active_date, created_at, updated_at",
    )
    .eq("id", user.id)
    .maybeSingle<ProfileRow>();

  if (!data) {
    return {
      userId: user.id,
      email: user.email ?? "",
      profile: null,
    };
  }

  const mapped = mapProfileRow(data);
  const resolvedAvatar = await resolveAvatarSignedUrl(supabase, mapped.avatarUrl);

  return {
    userId: user.id,
    email: user.email ?? "",
    profile: {
      ...mapped,
      avatarUrl: resolvedAvatar,
    },
  };
}
