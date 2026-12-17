"use server";

import type { Task } from "@nxtstep/shared";
import { uuidSchema } from "@nxtstep/validation";
import { revalidatePath } from "next/cache";
import { syncTaskCompletionSideEffects } from "@/lib/actions/task-completion-helper";
import { parseTaskSubtasks, mapTaskRow, type TaskRow } from "@/lib/data/mappers";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

const TASK_SELECT =
  "id, user_id, goal_id, milestone_id, title, description, status, priority, difficulty, subtasks, due_date, estimated_minutes, xp_reward, completed_at, rolled_over_count, created_at, updated_at";

export async function toggleDashboardTaskAction(
  taskId: string,
  complete: boolean,
): Promise<ActionResult<Task>> {
  const validId = uuidSchema.safeParse(taskId);
  if (!validId.success) {
    return { ok: false, error: "Invalid task ID." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const { data: existingTask, error: fetchError } = await supabase
    .from("tasks")
    .select(TASK_SELECT)
    .eq("id", validId.data)
    .eq("user_id", user.id)
    .single<TaskRow>();

  if (fetchError || !existingTask) {
    return { ok: false, error: "Task not found." };
  }

  const wasCompleted = existingTask.status === "completed";
  const nextStatus = complete ? "completed" : "todo";

  const { data: updatedTask, error: updateError } = await supabase
    .from("tasks")
    .update({
      status: nextStatus,
      completed_at: complete ? new Date().toISOString() : null,
    })
    .eq("id", existingTask.id)
    .eq("user_id", user.id)
    .select(TASK_SELECT)
    .single<TaskRow>();

  if (updateError || !updatedTask) {
    return { ok: false, error: updateError?.message ?? "Failed to update task." };
  }

  await syncTaskCompletionSideEffects(supabase, user.id, existingTask, {
    newlyCompleted: complete && !wasCompleted,
  });

  revalidatePath("/dashboard");
  revalidatePath("/goals");
  revalidatePath("/tasks");
  revalidatePath("/roadmap");
  revalidatePath("/analytics");
  return { ok: true, data: mapTaskRow(updatedTask) };
}

export async function toggleDashboardSubtaskAction(
  taskId: string,
  subtaskId: string,
): Promise<ActionResult<Task>> {
  const validId = uuidSchema.safeParse(taskId);
  if (!validId.success || !subtaskId.trim()) {
    return { ok: false, error: "Invalid task or subtask identifier." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const { data: existingTask, error: fetchError } = await supabase
    .from("tasks")
    .select(TASK_SELECT)
    .eq("id", validId.data)
    .eq("user_id", user.id)
    .single<TaskRow>();

  if (fetchError || !existingTask) {
    return { ok: false, error: "Task not found." };
  }

  const currentSubtasks = parseTaskSubtasks(existingTask.subtasks);
  const nextSubtasks = currentSubtasks.map((st) =>
    st.id === subtaskId ? { ...st, completed: !st.completed } : st,
  );
  const allSubtasksCompleted = nextSubtasks.length > 0 && nextSubtasks.every((st) => st.completed);

  const wasCompleted = existingTask.status === "completed";
  const nextStatus = allSubtasksCompleted
    ? "completed"
    : wasCompleted
      ? "in_progress"
      : nextSubtasks.some((st) => st.completed)
        ? "in_progress"
        : existingTask.status;

  const { data: updatedTask, error: updateError } = await supabase
    .from("tasks")
    .update({
      subtasks: nextSubtasks,
      status: nextStatus,
      completed_at:
        nextStatus === "completed" ? (existingTask.completed_at ?? new Date().toISOString()) : null,
    })
    .eq("id", existingTask.id)
    .eq("user_id", user.id)
    .select(TASK_SELECT)
    .single<TaskRow>();

  if (updateError || !updatedTask) {
    return { ok: false, error: updateError?.message ?? "Failed to update subtask." };
  }

  await syncTaskCompletionSideEffects(supabase, user.id, updatedTask, {
    newlyCompleted: nextStatus === "completed" && !wasCompleted,
  });

  revalidatePath("/dashboard");
  revalidatePath("/goals");
  revalidatePath("/tasks");
  revalidatePath("/roadmap");
  revalidatePath("/analytics");
  return { ok: true, data: mapTaskRow(updatedTask) };
}
