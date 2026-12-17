"use server";

import type { Goal } from "@nxtstep/shared";
import {
  createGoalSchema,
  updateGoalSchema,
  uuidSchema,
  type CreateGoalInput,
  type UpdateGoalInput,
} from "@nxtstep/validation";
import { revalidatePath } from "next/cache";
import { awardGoalCompletionAndAchievement } from "@/lib/actions/gamification";
import { mapGoalRow, type GoalRow } from "@/lib/data/mappers";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function getCurrentUserId() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }
  return { supabase, userId: user.id };
}

export async function createGoalAction(input: CreateGoalInput): Promise<ActionResult<Goal>> {
  const parsed = createGoalSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid goal input." };
  }

  const auth = await getCurrentUserId();
  if (!auth) {
    return { ok: false, error: "You must be signed in to create a goal." };
  }

  const { data, error } = await auth.supabase
    .from("goals")
    .insert({
      user_id: auth.userId,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      target_date: parsed.data.targetDate ?? null,
      status: "active",
      progress_percent: 0,
    })
    .select(
      "id, user_id, title, description, target_date, status, progress_percent, created_at, updated_at",
    )
    .single<GoalRow>();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to create goal." };
  }

  revalidatePath("/goals");
  revalidatePath("/dashboard");
  return { ok: true, data: mapGoalRow(data) };
}

export async function updateGoalAction(
  goalId: string,
  input: UpdateGoalInput,
): Promise<ActionResult<Goal>> {
  const validId = uuidSchema.safeParse(goalId);
  if (!validId.success) {
    return { ok: false, error: "Invalid goal ID." };
  }

  const parsed = updateGoalSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid goal updates." };
  }

  const auth = await getCurrentUserId();
  if (!auth) {
    return { ok: false, error: "You must be signed in to update a goal." };
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) updates.title = parsed.data.title;
  if (parsed.data.description !== undefined) updates.description = parsed.data.description;
  if (parsed.data.targetDate !== undefined) updates.target_date = parsed.data.targetDate;
  if (parsed.data.status !== undefined) {
    updates.status = parsed.data.status;
    if (parsed.data.status === "completed") {
      updates.progress_percent = 100;
    }
  }

  const { data, error } = await auth.supabase
    .from("goals")
    .update(updates)
    .eq("id", validId.data)
    .eq("user_id", auth.userId)
    .select(
      "id, user_id, title, description, target_date, status, progress_percent, created_at, updated_at",
    )
    .single<GoalRow>();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to update goal." };
  }

  if (parsed.data.status === "completed") {
    await awardGoalCompletionAndAchievement(auth.supabase, auth.userId, data.id, data.title);
  }

  revalidatePath("/goals");
  revalidatePath("/dashboard");
  revalidatePath("/analytics");
  return { ok: true, data: mapGoalRow(data) };
}

export async function deleteGoalAction(goalId: string): Promise<ActionResult<{ id: string }>> {
  const validId = uuidSchema.safeParse(goalId);
  if (!validId.success) {
    return { ok: false, error: "Invalid goal ID." };
  }

  const auth = await getCurrentUserId();
  if (!auth) {
    return { ok: false, error: "You must be signed in to delete a goal." };
  }

  const { error } = await auth.supabase
    .from("goals")
    .delete()
    .eq("id", validId.data)
    .eq("user_id", auth.userId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/goals");
  revalidatePath("/dashboard");
  return { ok: true, data: { id: validId.data } };
}
