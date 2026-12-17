import type { UserPreferences } from "@nxtstep/shared";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { mapUserPreferencesRow, type UserPreferencesRow } from "./mappers";

export async function getUserPreferences(userId: string): Promise<UserPreferences> {
  const supabase = await createSupabaseServerClient();

  const { data } = await supabase
    .from("user_preferences")
    .select(
      "id, user_id, theme, daily_reminder_enabled, daily_reminder_time, weekly_summary_enabled, milestone_alerts_enabled, created_at, updated_at",
    )
    .eq("user_id", userId)
    .maybeSingle<UserPreferencesRow>();

  if (data) {
    return mapUserPreferencesRow(data);
  }

  const { data: inserted } = await supabase
    .from("user_preferences")
    .upsert(
      {
        user_id: userId,
        theme: "light",
        daily_reminder_enabled: true,
        daily_reminder_time: "09:00",
        weekly_summary_enabled: true,
        milestone_alerts_enabled: true,
      },
      { onConflict: "user_id" },
    )
    .select(
      "id, user_id, theme, daily_reminder_enabled, daily_reminder_time, weekly_summary_enabled, milestone_alerts_enabled, created_at, updated_at",
    )
    .single<UserPreferencesRow>();

  if (inserted) {
    return mapUserPreferencesRow(inserted);
  }

  const now = new Date().toISOString();
  return {
    id: userId,
    userId,
    theme: "light",
    dailyReminderEnabled: true,
    dailyReminderTime: "09:00",
    weeklySummaryEnabled: true,
    milestoneAlertsEnabled: true,
    createdAt: now,
    updatedAt: now,
  };
}
