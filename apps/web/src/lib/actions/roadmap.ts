"use server";

import {
  addDaysToIsoDate,
  calculateGoalProgress,
  calculateTaskXpReward,
  toIsoDate,
  type Goal,
  type Milestone,
} from "@nxtstep/shared";
import { saveRoadmapSchema, uuidSchema, type SaveRoadmapInput } from "@nxtstep/validation";
import { revalidatePath } from "next/cache";
import { awardMilestoneXpIfNew, evaluateAndUnlockAchievements } from "@/lib/actions/gamification";
import { recalculateGoalProgress } from "@/lib/actions/task-completion-helper";
import { mapGoalRow, mapMilestoneRow, type GoalRow, type MilestoneRow } from "@/lib/data/mappers";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

export async function saveReviewedRoadmapAction(
  input: SaveRoadmapInput & { existingGoalId?: string | null },
): Promise<
  ActionResult<{
    goal: Goal;
    phasesCreated: number;
    milestonesCreated: number;
    tasksCreated: number;
  }>
> {
  const parsed = saveRoadmapSchema.safeParse({
    targetDate: input.targetDate ?? null,
    roadmap: input.roadmap,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Reviewed roadmap failed validation.",
    };
  }

  let existingGoalId: string | null = null;
  if (input.existingGoalId) {
    const validGoalId = uuidSchema.safeParse(input.existingGoalId);
    if (!validGoalId.success) {
      return { ok: false, error: "Invalid target goal identifier." };
    }
    existingGoalId = validGoalId.data;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication is required to save a roadmap." };
  }

  const { roadmap, targetDate } = parsed.data;
  const today = toIsoDate();
  const computedTargetDate = targetDate ?? addDaysToIsoDate(today, roadmap.totalEstimatedDays);

  let savedGoalRow: GoalRow | null = null;

  if (existingGoalId) {
    const { data: updatedGoal, error: goalUpdateError } = await supabase
      .from("goals")
      .update({
        title: roadmap.goalTitle,
        description: roadmap.summary,
        target_date: computedTargetDate,
        status: "active",
      })
      .eq("id", existingGoalId)
      .eq("user_id", user.id)
      .select(
        "id, user_id, title, description, target_date, status, progress_percent, created_at, updated_at",
      )
      .single<GoalRow>();

    if (goalUpdateError || !updatedGoal) {
      return { ok: false, error: goalUpdateError?.message ?? "Unable to update target goal." };
    }
    savedGoalRow = updatedGoal;
  } else {
    const { data: newGoal, error: goalInsertError } = await supabase
      .from("goals")
      .insert({
        user_id: user.id,
        title: roadmap.goalTitle,
        description: roadmap.summary,
        target_date: computedTargetDate,
        status: "active",
        progress_percent: 0,
      })
      .select(
        "id, user_id, title, description, target_date, status, progress_percent, created_at, updated_at",
      )
      .single<GoalRow>();

    if (goalInsertError || !newGoal) {
      return { ok: false, error: goalInsertError?.message ?? "Failed to create goal for roadmap." };
    }
    savedGoalRow = newGoal;
  }

  let phasesCreated = 0;
  let milestonesCreated = 0;
  let tasksCreated = 0;

  for (let phaseIdx = 0; phaseIdx < roadmap.phases.length; phaseIdx += 1) {
    const phase = roadmap.phases[phaseIdx];
    if (!phase) continue;

    const { data: phaseRow, error: phaseError } = await supabase
      .from("roadmap_phases")
      .insert({
        goal_id: savedGoalRow.id,
        user_id: user.id,
        title: phase.title,
        description: phase.description,
        order_index: phaseIdx,
        estimated_days: phase.estimatedDays,
        learning_objectives: phase.learningObjectives,
        completion_criteria: phase.completionCriteria,
        is_completed: false,
      })
      .select("id")
      .single<{ id: string }>();

    if (phaseError || !phaseRow) {
      return { ok: false, error: phaseError?.message ?? "Failed to save roadmap phase." };
    }
    phasesCreated += 1;

    for (let msIdx = 0; msIdx < phase.milestones.length; msIdx += 1) {
      const milestone = phase.milestones[msIdx];
      if (!milestone) continue;

      const milestoneDate = addDaysToIsoDate(today, milestone.weekNumber * 7);
      const { data: milestoneRow, error: milestoneError } = await supabase
        .from("milestones")
        .insert({
          phase_id: phaseRow.id,
          goal_id: savedGoalRow.id,
          user_id: user.id,
          title: milestone.title,
          description: milestone.description,
          order_index: msIdx,
          target_date: milestoneDate,
          completion_criteria: milestone.completionCriteria,
          is_completed: false,
        })
        .select("id")
        .single<{ id: string }>();

      if (milestoneError || !milestoneRow) {
        return { ok: false, error: milestoneError?.message ?? "Failed to save milestone." };
      }
      milestonesCreated += 1;

      const taskInserts = milestone.tasks.map((task) => ({
        user_id: user.id,
        goal_id: savedGoalRow.id,
        milestone_id: milestoneRow.id,
        title: task.title,
        description: task.description,
        status: "todo",
        priority: task.priority,
        difficulty: task.difficulty,
        subtasks: task.subtasks.map((subTitle, idx) => ({
          id: `st-${idx}`,
          title: subTitle,
          completed: false,
        })),
        due_date: addDaysToIsoDate(today, task.dayOffset),
        estimated_minutes: task.estimatedMinutes,
        xp_reward: calculateTaskXpReward(
          task.priority,
          task.estimatedMinutes,
          task.difficulty,
          task.subtasks.length,
        ),
        resources: task.resources,
      }));

      if (taskInserts.length > 0) {
        const { error: tasksError } = await supabase.from("tasks").insert(taskInserts);
        if (tasksError) {
          return { ok: false, error: tasksError.message };
        }
        tasksCreated += taskInserts.length;
      }
    }
  }

  // Unlock eligible achievements (e.g. "roadmap_architect") idempotently
  await evaluateAndUnlockAchievements(supabase, user.id);

  revalidatePath("/roadmap");
  revalidatePath("/goals");
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  revalidatePath("/analytics");

  return {
    ok: true,
    data: {
      goal: mapGoalRow(savedGoalRow),
      phasesCreated,
      milestonesCreated,
      tasksCreated,
    },
  };
}

export async function toggleMilestoneAction(
  milestoneId: string,
  isCompleted: boolean,
): Promise<ActionResult<Milestone>> {
  const validId = uuidSchema.safeParse(milestoneId);
  if (!validId.success) {
    return { ok: false, error: "Invalid milestone ID." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const { data, error } = await supabase
    .from("milestones")
    .update({
      is_completed: isCompleted,
      completed_at: isCompleted ? new Date().toISOString() : null,
    })
    .eq("id", validId.data)
    .eq("user_id", user.id)
    .select(
      "id, phase_id, goal_id, user_id, title, description, order_index, target_date, completion_criteria, is_completed, completed_at, created_at, updated_at",
    )
    .single<MilestoneRow>();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to update milestone." };
  }

  if (isCompleted) {
    await awardMilestoneXpIfNew(supabase, user.id, data.id, data.title);
  }

  const { count: goalTaskCount } = await supabase
    .from("tasks")
    .select("id", { count: "exact", head: true })
    .eq("goal_id", data.goal_id)
    .eq("user_id", user.id)
    .neq("status", "skipped");

  if ((goalTaskCount ?? 0) > 0) {
    await recalculateGoalProgress(supabase, user.id, data.goal_id);
  } else {
    const { data: allMs } = await supabase
      .from("milestones")
      .select("is_completed")
      .eq("goal_id", data.goal_id)
      .eq("user_id", user.id);

    if (allMs && allMs.length > 0) {
      const done = allMs.filter((m) => Boolean(m.is_completed)).length;
      await supabase
        .from("goals")
        .update({ progress_percent: calculateGoalProgress(done, allMs.length) })
        .eq("id", data.goal_id)
        .eq("user_id", user.id);
    }
  }

  revalidatePath("/roadmap");
  revalidatePath("/goals");
  revalidatePath("/dashboard");
  revalidatePath("/analytics");
  return { ok: true, data: mapMilestoneRow(data) };
}
