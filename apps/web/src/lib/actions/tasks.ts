"use server";

import { calculateTaskXpReward, type Task } from "@nxtstep/shared";
import {
  createTaskSchema,
  rolloverTasksSchema,
  updateTaskSchema,
  uuidSchema,
  type CreateTaskInput,
  type RolloverTasksInput,
  type UpdateTaskInput,
} from "@nxtstep/validation";
import { revalidatePath } from "next/cache";
import {
  recalculateGoalProgress,
  syncTaskCompletionSideEffects,
} from "@/lib/actions/task-completion-helper";
import { mapTaskRow, type TaskRow } from "@/lib/data/mappers";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

const TASK_SELECT =
  "id, user_id, goal_id, milestone_id, title, description, status, priority, difficulty, subtasks, due_date, estimated_minutes, xp_reward, completed_at, rolled_over_count, created_at, updated_at";

function revalidateTaskPaths() {
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  revalidatePath("/goals");
  revalidatePath("/roadmap");
  revalidatePath("/analytics");
}

export async function createTaskAction(input: CreateTaskInput): Promise<ActionResult<Task>> {
  const parsed = createTaskSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid task details." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const {
    goalId,
    milestoneId,
    title,
    description,
    priority,
    difficulty,
    subtasks,
    dueDate,
    estimatedMinutes,
  } = parsed.data;

  const normalizedSubtasks = subtasks ?? [];
  const xpReward = calculateTaskXpReward(
    priority,
    estimatedMinutes ?? null,
    difficulty,
    normalizedSubtasks.length,
  );

  const { data, error } = await supabase
    .from("tasks")
    .insert({
      user_id: user.id,
      goal_id: goalId ?? null,
      milestone_id: milestoneId ?? null,
      title,
      description: description ?? null,
      status: "todo",
      priority,
      difficulty,
      subtasks: normalizedSubtasks,
      due_date: dueDate ?? null,
      estimated_minutes: estimatedMinutes ?? null,
      xp_reward: xpReward,
    })
    .select(TASK_SELECT)
    .single<TaskRow>();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to create task." };
  }

  await recalculateGoalProgress(supabase, user.id, data.goal_id);
  revalidateTaskPaths();
  return { ok: true, data: mapTaskRow(data) };
}

export async function updateTaskAction(
  taskId: string,
  input: UpdateTaskInput,
): Promise<ActionResult<Task>> {
  const validId = uuidSchema.safeParse(taskId);
  if (!validId.success) {
    return { ok: false, error: "Invalid task ID." };
  }

  const parsed = updateTaskSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid task update." };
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

  const updateFields: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) updateFields.title = parsed.data.title;
  if (parsed.data.description !== undefined) updateFields.description = parsed.data.description;
  if (parsed.data.priority !== undefined) updateFields.priority = parsed.data.priority;
  if (parsed.data.difficulty !== undefined) updateFields.difficulty = parsed.data.difficulty;
  if (parsed.data.subtasks !== undefined) updateFields.subtasks = parsed.data.subtasks;
  if (parsed.data.dueDate !== undefined) updateFields.due_date = parsed.data.dueDate;
  if (parsed.data.estimatedMinutes !== undefined) {
    updateFields.estimated_minutes = parsed.data.estimatedMinutes;
  }

  const wasCompleted = existingTask.status === "completed";
  let newlyCompleted = false;

  if (parsed.data.status !== undefined) {
    updateFields.status = parsed.data.status;
    if (parsed.data.status === "completed") {
      updateFields.completed_at = wasCompleted
        ? existingTask.completed_at
        : new Date().toISOString();
      newlyCompleted = !wasCompleted;
    } else {
      updateFields.completed_at = null;
    }
  }

  if (
    !wasCompleted &&
    !newlyCompleted &&
    (parsed.data.priority !== undefined ||
      parsed.data.difficulty !== undefined ||
      parsed.data.subtasks !== undefined ||
      parsed.data.estimatedMinutes !== undefined)
  ) {
    const nextPriority = parsed.data.priority ?? existingTask.priority;
    const nextDifficulty = parsed.data.difficulty ?? existingTask.difficulty ?? "medium";
    const nextMinutes =
      parsed.data.estimatedMinutes !== undefined
        ? parsed.data.estimatedMinutes
        : existingTask.estimated_minutes;
    const nextSubtasksCount =
      parsed.data.subtasks !== undefined
        ? parsed.data.subtasks.length
        : Array.isArray(existingTask.subtasks)
          ? existingTask.subtasks.length
          : 0;
    updateFields.xp_reward = calculateTaskXpReward(
      nextPriority,
      nextMinutes,
      nextDifficulty,
      nextSubtasksCount,
    );
  }

  const { data: updatedTask, error: updateError } = await supabase
    .from("tasks")
    .update(updateFields)
    .eq("id", existingTask.id)
    .eq("user_id", user.id)
    .select(TASK_SELECT)
    .single<TaskRow>();

  if (updateError || !updatedTask) {
    return { ok: false, error: updateError?.message ?? "Failed to update task." };
  }

  await syncTaskCompletionSideEffects(supabase, user.id, updatedTask, { newlyCompleted });
  revalidateTaskPaths();
  return { ok: true, data: mapTaskRow(updatedTask) };
}

export async function deleteTaskAction(taskId: string): Promise<ActionResult<{ id: string }>> {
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

  const { data: deleted, error } = await supabase
    .from("tasks")
    .delete()
    .eq("id", validId.data)
    .eq("user_id", user.id)
    .select("id, goal_id")
    .single<{ id: string; goal_id: string | null }>();

  if (error || !deleted) {
    return { ok: false, error: error?.message ?? "Failed to delete task." };
  }

  await recalculateGoalProgress(supabase, user.id, deleted.goal_id);
  revalidateTaskPaths();
  return { ok: true, data: { id: deleted.id } };
}

export async function rolloverTasksAction(
  input: RolloverTasksInput,
): Promise<ActionResult<Task[]>> {
  const parsed = rolloverTasksSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid rollover selection." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const { data: targetRows, error: fetchError } = await supabase
    .from("tasks")
    .select(TASK_SELECT)
    .eq("user_id", user.id)
    .in("id", parsed.data.taskIds)
    .neq("status", "completed")
    .neq("status", "skipped");

  if (fetchError) {
    return { ok: false, error: fetchError.message };
  }

  const rows = (targetRows ?? []) as TaskRow[];
  if (rows.length === 0) {
    return { ok: false, error: "No eligible incomplete tasks found to roll over." };
  }

  const updatedTasks: Task[] = [];
  for (const row of rows) {
    const { data: updated, error: updErr } = await supabase
      .from("tasks")
      .update({
        due_date: parsed.data.newDueDate,
        rolled_over_count: row.rolled_over_count + 1,
      })
      .eq("id", row.id)
      .eq("user_id", user.id)
      .select(TASK_SELECT)
      .single<TaskRow>();

    if (!updErr && updated) {
      updatedTasks.push(mapTaskRow(updated));
    }
  }

  revalidateTaskPaths();
  return { ok: true, data: updatedTasks };
}
