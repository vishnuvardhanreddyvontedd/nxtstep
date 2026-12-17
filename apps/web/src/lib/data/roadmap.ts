import type { Goal, Milestone, RoadmapPhase, Task } from "@nxtstep/shared";
import {
  mapGoalRow,
  mapMilestoneRow,
  mapTaskRow,
  type GoalRow,
  type MilestoneRow,
  type TaskRow,
} from "@/lib/data/mappers";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface RoadmapPhaseRow {
  id: string;
  goal_id: string;
  user_id: string;
  title: string;
  description: string | null;
  order_index: number;
  estimated_days: number;
  learning_objectives: unknown;
  completion_criteria: string | null;
  is_completed: boolean;
  created_at: string;
  updated_at: string;
}

function mapPhaseRow(row: RoadmapPhaseRow): RoadmapPhase {
  const objectives = Array.isArray(row.learning_objectives)
    ? row.learning_objectives.filter((item): item is string => typeof item === "string")
    : [];

  return {
    id: row.id,
    goalId: row.goal_id,
    userId: row.user_id,
    title: row.title,
    description: row.description,
    orderIndex: row.order_index,
    estimatedDays: row.estimated_days,
    learningObjectives: objectives,
    completionCriteria: row.completion_criteria,
    isCompleted: row.is_completed,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface GoalRoadmapBundle {
  goal: Goal;
  phases: RoadmapPhase[];
  milestones: Milestone[];
  tasks: Task[];
}

export interface RoadmapPageData {
  goals: Goal[];
  selectedGoalId: string | null;
  selectedRoadmap: GoalRoadmapBundle | null;
}

export async function getRoadmapPageData(
  userId: string,
  requestedGoalId?: string | null,
): Promise<RoadmapPageData> {
  const supabase = await createSupabaseServerClient();

  const { data: goalRows } = await supabase
    .from("goals")
    .select(
      "id, user_id, title, description, target_date, status, progress_percent, created_at, updated_at",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .returns<GoalRow[]>();

  const goals = (goalRows ?? []).map(mapGoalRow);
  if (goals.length === 0) {
    return { goals: [], selectedGoalId: null, selectedRoadmap: null };
  }

  const selectedGoal =
    (requestedGoalId ? goals.find((g) => g.id === requestedGoalId) : undefined) ?? goals[0] ?? null;

  if (!selectedGoal) {
    return { goals, selectedGoalId: null, selectedRoadmap: null };
  }

  const [phasesRes, milestonesRes, tasksRes] = await Promise.all([
    supabase
      .from("roadmap_phases")
      .select(
        "id, goal_id, user_id, title, description, order_index, estimated_days, learning_objectives, completion_criteria, is_completed, created_at, updated_at",
      )
      .eq("goal_id", selectedGoal.id)
      .eq("user_id", userId)
      .order("order_index", { ascending: true })
      .returns<RoadmapPhaseRow[]>(),
    supabase
      .from("milestones")
      .select(
        "id, phase_id, goal_id, user_id, title, description, order_index, target_date, completion_criteria, is_completed, completed_at, created_at, updated_at",
      )
      .eq("goal_id", selectedGoal.id)
      .eq("user_id", userId)
      .order("order_index", { ascending: true })
      .returns<MilestoneRow[]>(),
    supabase
      .from("tasks")
      .select(
        "id, user_id, goal_id, milestone_id, title, description, status, priority, difficulty, subtasks, due_date, estimated_minutes, xp_reward, completed_at, rolled_over_count, created_at, updated_at",
      )
      .eq("goal_id", selectedGoal.id)
      .eq("user_id", userId)
      .order("due_date", { ascending: true, nullsFirst: false })
      .returns<TaskRow[]>(),
  ]);

  return {
    goals,
    selectedGoalId: selectedGoal.id,
    selectedRoadmap: {
      goal: selectedGoal,
      phases: (phasesRes.data ?? []).map(mapPhaseRow),
      milestones: (milestonesRes.data ?? []).map(mapMilestoneRow),
      tasks: (tasksRes.data ?? []).map(mapTaskRow),
    },
  };
}
