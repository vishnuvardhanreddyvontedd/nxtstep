import type { Goal, Task, TaskCompletionHistory } from "@nxtstep/shared";
import {
  mapGoalRow,
  mapTaskCompletionHistoryRow,
  mapTaskRow,
  type GoalRow,
  type TaskCompletionHistoryRow,
  type TaskRow,
} from "@/lib/data/mappers";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface EnrichedCompletionHistory extends TaskCompletionHistory {
  taskTitle: string;
}

export interface TasksPageData {
  tasks: Task[];
  goals: Goal[];
  completionHistory: EnrichedCompletionHistory[];
}

export async function getTasksPageData(userId: string): Promise<TasksPageData> {
  const supabase = await createSupabaseServerClient();

  const [tasksRes, goalsRes, historyRes] = await Promise.all([
    supabase
      .from("tasks")
      .select(
        "id, user_id, goal_id, milestone_id, title, description, status, priority, difficulty, subtasks, due_date, estimated_minutes, xp_reward, completed_at, rolled_over_count, created_at, updated_at",
      )
      .eq("user_id", userId)
      .order("due_date", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("goals")
      .select(
        "id, user_id, title, description, target_date, status, progress_percent, created_at, updated_at",
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("task_completion_history")
      .select("id, task_id, user_id, completed_at, xp_earned, notes")
      .eq("user_id", userId)
      .order("completed_at", { ascending: false })
      .limit(25),
  ]);

  const tasks = ((tasksRes.data ?? []) as TaskRow[]).map(mapTaskRow);
  const goals = ((goalsRes.data ?? []) as GoalRow[]).map(mapGoalRow);
  const taskMap = new Map(tasks.map((t) => [t.id, t.title]));

  const completionHistory: EnrichedCompletionHistory[] = (
    (historyRes.data ?? []) as TaskCompletionHistoryRow[]
  ).map((row) => ({
    ...mapTaskCompletionHistoryRow(row),
    taskTitle: taskMap.get(row.task_id) ?? "Task",
  }));

  return { tasks, goals, completionHistory };
}
