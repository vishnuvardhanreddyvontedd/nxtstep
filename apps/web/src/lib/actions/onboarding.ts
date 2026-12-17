"use server";

import { onboardingSchema, type OnboardingFormInput } from "@nxtstep/validation";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type ActionResult = { ok: true } | { ok: false; error: string };

export async function completeOnboardingAction(input: OnboardingFormInput): Promise<ActionResult> {
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid onboarding details." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Your session expired. Please log in again." };
  }

  const values = parsed.data;

  const { error: profileError } = await supabase.from("profiles").upsert(
    {
      id: user.id,
      email: user.email ?? "",
      full_name: values.fullName,
      primary_goal: values.primaryGoal,
      skill_level: values.skillLevel,
      daily_minutes_available: values.dailyMinutesAvailable,
      target_completion_date: values.targetCompletionDate,
      learning_style: values.learningStyle,
      current_experience: values.currentExperience,
      onboarding_completed: true,
    },
    { onConflict: "id" },
  );

  if (profileError) {
    return { ok: false, error: profileError.message };
  }

  await supabase.from("user_preferences").upsert({ user_id: user.id }, { onConflict: "user_id" });

  const { count, error: countError } = await supabase
    .from("goals")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);

  if (countError) {
    return { ok: false, error: countError.message };
  }

  if ((count ?? 0) === 0) {
    const { error: goalError } = await supabase.from("goals").insert({
      user_id: user.id,
      title: values.primaryGoal,
      description: `Initial primary goal (${values.skillLevel}, ${values.dailyMinutesAvailable} min/day).`,
      target_date: values.targetCompletionDate,
      status: "active",
      progress_percent: 0,
    });

    if (goalError) {
      return { ok: false, error: goalError.message };
    }
  }

  revalidatePath("/dashboard");
  revalidatePath("/goals");
  revalidatePath("/onboarding");
  return { ok: true };
}
