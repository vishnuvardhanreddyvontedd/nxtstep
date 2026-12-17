"use server";

import type { UserPreferences, UserProfile } from "@nxtstep/shared";
import {
  preferencesUpdateSchema,
  profileUpdateSchema,
  type PreferencesUpdateInput,
  type ProfileUpdateInput,
} from "@nxtstep/validation";
import { revalidatePath } from "next/cache";
import { mapProfileRow, resolveAvatarSignedUrl } from "@/lib/auth/profile";
import { mapUserPreferencesRow, type UserPreferencesRow } from "@/lib/data/mappers";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

const PROFILE_SELECT =
  "id, email, full_name, avatar_url, primary_goal, skill_level, daily_minutes_available, target_completion_date, learning_style, current_experience, onboarding_completed, total_xp, current_level, current_streak, longest_streak, last_active_date, created_at, updated_at";

const PREFS_SELECT =
  "id, user_id, theme, daily_reminder_enabled, daily_reminder_time, weekly_summary_enabled, milestone_alerts_enabled, created_at, updated_at";

function revalidateUserRoutes() {
  revalidatePath("/settings");
  revalidatePath("/dashboard");
  revalidatePath("/goals");
  revalidatePath("/roadmap");
  revalidatePath("/tasks");
  revalidatePath("/mentor");
  revalidatePath("/analytics");
}

export async function updateProfileSettingsAction(
  input: ProfileUpdateInput,
): Promise<ActionResult<UserProfile>> {
  const parsed = profileUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check your profile details.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.fullName !== undefined) updates.full_name = parsed.data.fullName;
  if (parsed.data.primaryGoal !== undefined) updates.primary_goal = parsed.data.primaryGoal;
  if (parsed.data.skillLevel !== undefined) updates.skill_level = parsed.data.skillLevel;
  if (parsed.data.dailyMinutesAvailable !== undefined) {
    updates.daily_minutes_available = parsed.data.dailyMinutesAvailable;
  }
  if (parsed.data.targetCompletionDate !== undefined) {
    updates.target_completion_date = parsed.data.targetCompletionDate;
  }
  if (parsed.data.learningStyle !== undefined) updates.learning_style = parsed.data.learningStyle;
  if (parsed.data.currentExperience !== undefined) {
    updates.current_experience = parsed.data.currentExperience;
  }

  const { data, error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("id", user.id)
    .select(PROFILE_SELECT)
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to update profile." };
  }

  const mapped = mapProfileRow(data);
  const avatarUrl = await resolveAvatarSignedUrl(supabase, mapped.avatarUrl);

  revalidateUserRoutes();
  return { ok: true, data: { ...mapped, avatarUrl } };
}

export async function updatePreferencesAction(
  input: PreferencesUpdateInput,
): Promise<ActionResult<UserPreferences>> {
  const parsed = preferencesUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid preferences settings.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const updates: Record<string, unknown> = {
    user_id: user.id,
  };
  if (parsed.data.theme !== undefined) updates.theme = parsed.data.theme;
  if (parsed.data.dailyReminderEnabled !== undefined) {
    updates.daily_reminder_enabled = parsed.data.dailyReminderEnabled;
  }
  if (parsed.data.dailyReminderTime !== undefined) {
    updates.daily_reminder_time = parsed.data.dailyReminderTime;
  }
  if (parsed.data.weeklySummaryEnabled !== undefined) {
    updates.weekly_summary_enabled = parsed.data.weeklySummaryEnabled;
  }
  if (parsed.data.milestoneAlertsEnabled !== undefined) {
    updates.milestone_alerts_enabled = parsed.data.milestoneAlertsEnabled;
  }

  const { data, error } = await supabase
    .from("user_preferences")
    .upsert(updates, { onConflict: "user_id" })
    .select(PREFS_SELECT)
    .single<UserPreferencesRow>();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to update preferences." };
  }

  revalidateUserRoutes();
  return { ok: true, data: mapUserPreferencesRow(data) };
}

export async function saveAvatarPathAction(
  storagePath: string | null,
): Promise<ActionResult<{ avatarUrl: string | null }>> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  if (storagePath !== null && !storagePath.startsWith(`${user.id}/`)) {
    return { ok: false, error: "Invalid avatar storage path." };
  }

  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("avatar_url")
    .eq("id", user.id)
    .maybeSingle<{ avatar_url: string | null }>();

  const previousPath = existingProfile?.avatar_url ?? null;

  const { error: updateError } = await supabase
    .from("profiles")
    .update({ avatar_url: storagePath })
    .eq("id", user.id);

  if (updateError) {
    return { ok: false, error: updateError.message };
  }

  if (previousPath && previousPath !== storagePath && previousPath.startsWith(`${user.id}/`)) {
    await supabase.storage.from("avatars").remove([previousPath]);
  }

  const avatarUrl = await resolveAvatarSignedUrl(supabase, storagePath);
  revalidateUserRoutes();
  return { ok: true, data: { avatarUrl } };
}

export async function exportUserDataAction(): Promise<
  ActionResult<{ filename: string; json: string }>
> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const [
    profileRes,
    prefsRes,
    goalsRes,
    phasesRes,
    milestonesRes,
    tasksRes,
    xpRes,
    achievementsRes,
  ] = await Promise.all([
    supabase.from("profiles").select(PROFILE_SELECT).eq("id", user.id).maybeSingle(),
    supabase.from("user_preferences").select(PREFS_SELECT).eq("user_id", user.id).maybeSingle(),
    supabase.from("goals").select("*").eq("user_id", user.id),
    supabase.from("roadmap_phases").select("*").eq("user_id", user.id),
    supabase.from("milestones").select("*").eq("user_id", user.id),
    supabase.from("tasks").select("*").eq("user_id", user.id),
    supabase.from("xp_transactions").select("*").eq("user_id", user.id),
    supabase.from("user_achievements").select("*, achievements(*)").eq("user_id", user.id),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    application: "NxtStep",
    profile: profileRes.data ?? null,
    preferences: prefsRes.data ?? null,
    goals: goalsRes.data ?? [],
    roadmapPhases: phasesRes.data ?? [],
    milestones: milestonesRes.data ?? [],
    tasks: tasksRes.data ?? [],
    xpTransactions: xpRes.data ?? [],
    achievements: achievementsRes.data ?? [],
  };

  return {
    ok: true,
    data: {
      filename: `nxtstep-export-${new Date().toISOString().slice(0, 10)}.json`,
      json: JSON.stringify(payload, null, 2),
    },
  };
}
