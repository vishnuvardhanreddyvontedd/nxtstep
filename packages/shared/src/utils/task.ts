import type { Task, TaskFilter } from "../types/task";
import { isDatePastDue } from "./date";

export type TaskScheduleFilter = "all" | "overdue" | "today" | "upcoming";

export interface ExtendedTaskFilter extends TaskFilter {
  schedule?: TaskScheduleFilter;
}

export function getOverdueIncompleteTasks(tasks: Task[], todayIso: string): Task[] {
  return tasks.filter(
    (task) =>
      task.status !== "completed" &&
      task.status !== "skipped" &&
      isDatePastDue(task.dueDate, todayIso),
  );
}

export function filterAndSortTasks(
  tasks: Task[],
  filter: ExtendedTaskFilter,
  todayIso: string,
): Task[] {
  const query = filter.search?.trim().toLowerCase() ?? "";

  const filtered = tasks.filter((task) => {
    if (filter.status && filter.status !== "all" && task.status !== filter.status) {
      return false;
    }
    if (filter.priority && filter.priority !== "all" && task.priority !== filter.priority) {
      return false;
    }
    if (filter.goalId && task.goalId !== filter.goalId) {
      return false;
    }
    if (filter.schedule === "overdue") {
      if (
        task.status === "completed" ||
        task.status === "skipped" ||
        !isDatePastDue(task.dueDate, todayIso)
      ) {
        return false;
      }
    } else if (filter.schedule === "today") {
      if (task.dueDate !== todayIso) {
        return false;
      }
    } else if (filter.schedule === "upcoming") {
      if (!task.dueDate || task.dueDate <= todayIso) {
        return false;
      }
    }
    if (query) {
      const hay = `${task.title} ${task.description ?? ""}`.toLowerCase();
      if (!hay.includes(query)) {
        return false;
      }
    }
    return true;
  });

  const priorityRank: Record<Task["priority"], number> = {
    urgent: 0,
    high: 1,
    medium: 2,
    low: 3,
  };

  return [...filtered].sort((a, b) => {
    const aDone = a.status === "completed" || a.status === "skipped" ? 1 : 0;
    const bDone = b.status === "completed" || b.status === "skipped" ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;

    const aDate = a.dueDate ?? "9999-12-31";
    const bDate = b.dueDate ?? "9999-12-31";
    if (aDate !== bDate) return aDate.localeCompare(bDate);

    return priorityRank[a.priority] - priorityRank[b.priority];
  });
}
