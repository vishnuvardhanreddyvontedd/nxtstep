import { isApiErrorResponse } from "@nxtstep/api";
import {
  addDaysToIsoDate,
  buildConsistencyMetrics,
  buildDailyActivitySeries,
  buildGoalCompletionSummary,
  calculateGoalProgress,
  calculateLevelFromXp,
  calculateTaskXpReward,
  calculateUpdatedStreak,
  evaluateAchievementProgress,
  toIsoDate,
  type AchievementStatusItem,
  type AiConversation,
  type AiMessage,
  type ConsistencySummary,
  type GeneratedRoadmap,
  type Goal,
  type GoalAnalyticsSummary,
  type GoalStatus,
  type MentorContext,
  type Milestone,
  type RoadmapPhase,
  type Task,
  type UserPreferences,
  type UserProfile,
  type WeeklyProgressPoint,
  type XpTransaction,
} from "@nxtstep/shared";
import type {
  CreateGoalInput,
  CreateTaskInput,
  GenerateRoadmapRequest,
  OnboardingFormInput,
  PreferencesUpdateInput,
  ProfileUpdateInput,
  UpdateGoalInput,
  UpdateTaskInput,
} from "@nxtstep/validation";
import { getMobileApiBaseUrl } from "./env";
import {
  awardMobileGoalCompletionAndAchievement,
  awardMobileMilestoneXpIfNew,
  evaluateAndUnlockMobileAchievements,
} from "./gamification";
import {
  mapAchievementRow,
  mapAiConversationRow,
  mapAiMessageRow,
  mapDailyActivityRow,
  mapGoalRow,
  mapMilestoneRow,
  mapPhaseRow,
  mapTaskRow,
  mapUserAchievementRow,
  mapUserPreferencesRow,
  mapXpTransactionRow,
  parseTaskSubtasks,
  type AchievementRow,
  type AiConversationRow,
  type AiMessageRow,
  type DailyActivityRow,
  type GoalRow,
  type MilestoneRow,
  type RoadmapPhaseRow,
  type TaskRow,
  type UserAchievementRow,
  type UserPreferencesRow,
  type XpTransactionRow,
} from "./mappers";
import { getMobileSupabaseClient } from "./supabase";

const GOAL_SELECT =
  "id, user_id, title, description, target_date, status, progress_percent, created_at, updated_at";
const TASK_SELECT =
  "id, user_id, goal_id, milestone_id, title, description, status, priority, difficulty, subtasks, due_date, estimated_minutes, xp_reward, completed_at, rolled_over_count, created_at, updated_at";
const MILESTONE_SELECT =
  "id, phase_id, goal_id, user_id, title, description, order_index, target_date, completion_criteria, is_completed, completed_at, created_at, updated_at";
const PHASE_SELECT =
  "id, goal_id, user_id, title, description, order_index, estimated_days, learning_objectives, completion_criteria, is_completed, created_at, updated_at";

export interface MobileDashboardBundle {
  goals: Goal[];
  activeGoals: Goal[];
  todayTasks: Task[];
  upcomingMilestones: Milestone[];
  recentXp: XpTransaction[];
}

export interface MobileRoadmapBundle {
  goals: Goal[];
  selectedGoal: Goal | null;
  phases: RoadmapPhase[];
  milestones: Milestone[];
  tasks: Task[];
}

export async function fetchMobileDashboard(userId: string): Promise<MobileDashboardBundle> {
  const supabase = getMobileSupabaseClient();
  const today = toIsoDate();

  const [goalsRes, tasksRes, milestonesRes, xpRes] = await Promise.all([
    supabase
      .from("goals")
      .select(GOAL_SELECT)
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("tasks")
      .select(TASK_SELECT)
      .eq("user_id", userId)
      .or(`due_date.lte.${today},due_date.is.null`)
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(25),
    supabase
      .from("milestones")
      .select(MILESTONE_SELECT)
      .eq("user_id", userId)
      .eq("is_completed", false)
      .order("order_index", { ascending: true })
      .limit(5),
    supabase
      .from("xp_transactions")
      .select("id, user_id, amount, source, reference_id, description, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  if (goalsRes.error) throw new Error(goalsRes.error.message);
  if (tasksRes.error) throw new Error(tasksRes.error.message);

  const goals = ((goalsRes.data ?? []) as GoalRow[]).map(mapGoalRow);
  const activeGoals = goals.filter((g) => g.status === "active");
  const todayTasks = ((tasksRes.data ?? []) as TaskRow[]).map(mapTaskRow);
  const upcomingMilestones = ((milestonesRes.data ?? []) as MilestoneRow[]).map(mapMilestoneRow);
  const recentXp = ((xpRes.data ?? []) as XpTransactionRow[]).map(mapXpTransactionRow);

  return { goals, activeGoals, todayTasks, upcomingMilestones, recentXp };
}

export async function saveMobileOnboarding(
  userId: string,
  input: OnboardingFormInput,
): Promise<void> {
  const supabase = getMobileSupabaseClient();

  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      full_name: input.fullName,
      primary_goal: input.primaryGoal,
      skill_level: input.skillLevel,
      daily_minutes_available: input.dailyMinutesAvailable,
      target_completion_date: input.targetCompletionDate,
      learning_style: input.learningStyle,
      current_experience: input.currentExperience ?? null,
      onboarding_completed: true,
    })
    .eq("id", userId);

  if (profileError) {
    throw new Error(profileError.message);
  }

  await supabase.from("user_preferences").upsert(
    {
      user_id: userId,
      theme: "light",
    },
    { onConflict: "user_id", ignoreDuplicates: true },
  );

  const { data: existingGoals } = await supabase
    .from("goals")
    .select("id")
    .eq("user_id", userId)
    .limit(1);

  if (!existingGoals || existingGoals.length === 0) {
    await supabase.from("goals").insert({
      user_id: userId,
      title: input.primaryGoal,
      description: input.currentExperience?.trim() || null,
      target_date: input.targetCompletionDate,
      status: "active",
      progress_percent: 0,
    });
  }
}

export async function fetchMobileGoals(userId: string): Promise<Goal[]> {
  const supabase = getMobileSupabaseClient();
  const { data, error } = await supabase
    .from("goals")
    .select(GOAL_SELECT)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return ((data ?? []) as GoalRow[]).map(mapGoalRow);
}

export async function createMobileGoal(userId: string, input: CreateGoalInput): Promise<Goal> {
  const supabase = getMobileSupabaseClient();
  const { data, error } = await supabase
    .from("goals")
    .insert({
      user_id: userId,
      title: input.title,
      description: input.description ?? null,
      target_date: input.targetDate ?? null,
      status: "active",
      progress_percent: 0,
    })
    .select(GOAL_SELECT)
    .single<GoalRow>();

  if (error || !data) throw new Error(error?.message ?? "Failed to create goal.");
  return mapGoalRow(data);
}

export async function updateMobileGoalStatus(
  userId: string,
  goalId: string,
  status: GoalStatus,
): Promise<Goal> {
  const supabase = getMobileSupabaseClient();
  const updates: Record<string, unknown> = { status };
  if (status === "completed") {
    updates.progress_percent = 100;
  }

  const { data, error } = await supabase
    .from("goals")
    .update(updates)
    .eq("id", goalId)
    .eq("user_id", userId)
    .select(GOAL_SELECT)
    .single<GoalRow>();

  if (error || !data) throw new Error(error?.message ?? "Failed to update goal.");

  if (status === "completed") {
    await awardMobileGoalCompletionAndAchievement(supabase, userId, data.id, data.title);
  }

  return mapGoalRow(data);
}

export async function updateMobileGoal(
  userId: string,
  goalId: string,
  input: UpdateGoalInput,
): Promise<Goal> {
  const supabase = getMobileSupabaseClient();
  const updates: Record<string, unknown> = {};
  if (input.title !== undefined) updates.title = input.title;
  if (input.description !== undefined) updates.description = input.description;
  if (input.targetDate !== undefined) updates.target_date = input.targetDate;
  if (input.status !== undefined) {
    updates.status = input.status;
    if (input.status === "completed") {
      updates.progress_percent = 100;
    }
  }

  const { data, error } = await supabase
    .from("goals")
    .update(updates)
    .eq("id", goalId)
    .eq("user_id", userId)
    .select(GOAL_SELECT)
    .single<GoalRow>();

  if (error || !data) throw new Error(error?.message ?? "Failed to update goal.");

  if (input.status === "completed") {
    await awardMobileGoalCompletionAndAchievement(supabase, userId, data.id, data.title);
  }

  return mapGoalRow(data);
}

export async function deleteMobileGoal(userId: string, goalId: string): Promise<void> {
  const supabase = getMobileSupabaseClient();
  const { error } = await supabase.from("goals").delete().eq("id", goalId).eq("user_id", userId);
  if (error) throw new Error(error.message);
}

export async function fetchMobileRoadmap(
  userId: string,
  requestedGoalId?: string | null,
): Promise<MobileRoadmapBundle> {
  const goals = await fetchMobileGoals(userId);
  const selectedGoal =
    (requestedGoalId ? goals.find((g) => g.id === requestedGoalId) : null) ??
    goals.find((g) => g.status === "active") ??
    goals[0] ??
    null;

  if (!selectedGoal) {
    return { goals, selectedGoal: null, phases: [], milestones: [], tasks: [] };
  }

  const supabase = getMobileSupabaseClient();
  const [phasesRes, milestonesRes, tasksRes] = await Promise.all([
    supabase
      .from("roadmap_phases")
      .select(PHASE_SELECT)
      .eq("user_id", userId)
      .eq("goal_id", selectedGoal.id)
      .order("order_index", { ascending: true }),
    supabase
      .from("milestones")
      .select(MILESTONE_SELECT)
      .eq("user_id", userId)
      .eq("goal_id", selectedGoal.id)
      .order("order_index", { ascending: true }),
    supabase
      .from("tasks")
      .select(TASK_SELECT)
      .eq("user_id", userId)
      .eq("goal_id", selectedGoal.id)
      .order("due_date", { ascending: true, nullsFirst: false }),
  ]);

  if (phasesRes.error) throw new Error(phasesRes.error.message);
  if (milestonesRes.error) throw new Error(milestonesRes.error.message);
  if (tasksRes.error) throw new Error(tasksRes.error.message);

  return {
    goals,
    selectedGoal,
    phases: ((phasesRes.data ?? []) as RoadmapPhaseRow[]).map(mapPhaseRow),
    milestones: ((milestonesRes.data ?? []) as MilestoneRow[]).map(mapMilestoneRow),
    tasks: ((tasksRes.data ?? []) as TaskRow[]).map(mapTaskRow),
  };
}

export async function toggleMobileMilestone(
  userId: string,
  milestoneId: string,
  isCompleted: boolean,
): Promise<void> {
  const supabase = getMobileSupabaseClient();
  const { data: milestone, error } = await supabase
    .from("milestones")
    .update({
      is_completed: isCompleted,
      completed_at: isCompleted ? new Date().toISOString() : null,
    })
    .eq("id", milestoneId)
    .eq("user_id", userId)
    .select(MILESTONE_SELECT)
    .single<MilestoneRow>();

  if (error || !milestone) throw new Error(error?.message ?? "Failed to update milestone.");

  if (isCompleted) {
    await awardMobileMilestoneXpIfNew(supabase, userId, milestone.id, milestone.title);
  }

  const { data: nonSkippedTasks } = await supabase
    .from("tasks")
    .select("id", { count: "exact", head: true })
    .eq("goal_id", milestone.goal_id)
    .eq("user_id", userId)
    .neq("status", "skipped");

  if ((nonSkippedTasks?.length ?? 0) > 0) {
    await recalculateMobileGoalProgress(supabase, userId, milestone.goal_id);
    return;
  }

  const { data: allMs } = await supabase
    .from("milestones")
    .select("is_completed")
    .eq("goal_id", milestone.goal_id)
    .eq("user_id", userId);

  if (allMs && allMs.length > 0) {
    const done = allMs.filter((m) => Boolean(m.is_completed)).length;
    const progress = calculateGoalProgress(done, allMs.length);
    await supabase
      .from("goals")
      .update({ progress_percent: progress })
      .eq("id", milestone.goal_id)
      .eq("user_id", userId);
  }
}

export async function fetchMobileTasks(userId: string): Promise<Task[]> {
  const supabase = getMobileSupabaseClient();
  const { data, error } = await supabase
    .from("tasks")
    .select(TASK_SELECT)
    .eq("user_id", userId)
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return ((data ?? []) as TaskRow[]).map(mapTaskRow);
}

export async function createMobileTask(userId: string, input: CreateTaskInput): Promise<Task> {
  const supabase = getMobileSupabaseClient();
  const subtasks = input.subtasks ?? [];
  const xpReward = calculateTaskXpReward(
    input.priority,
    input.estimatedMinutes ?? 30,
    input.difficulty,
    subtasks.length,
  );

  const { data, error } = await supabase
    .from("tasks")
    .insert({
      user_id: userId,
      goal_id: input.goalId ?? null,
      milestone_id: input.milestoneId ?? null,
      title: input.title,
      description: input.description ?? null,
      status: "todo",
      priority: input.priority,
      difficulty: input.difficulty,
      subtasks,
      due_date: input.dueDate ?? toIsoDate(),
      estimated_minutes: input.estimatedMinutes ?? 30,
      xp_reward: xpReward,
    })
    .select(TASK_SELECT)
    .single<TaskRow>();

  if (error || !data) throw new Error(error?.message ?? "Failed to create task.");
  return mapTaskRow(data);
}

async function recalculateMobileMilestoneStatus(
  supabase: ReturnType<typeof getMobileSupabaseClient>,
  userId: string,
  milestoneId: string | null,
): Promise<void> {
  if (!milestoneId) return;

  const { data: msTasks } = await supabase
    .from("tasks")
    .select("status")
    .eq("milestone_id", milestoneId)
    .eq("user_id", userId)
    .neq("status", "skipped");

  if (!msTasks || msTasks.length === 0) return;

  const allDone = msTasks.every((t) => t.status === "completed");
  const { data: milestoneRow } = await supabase
    .from("milestones")
    .update({
      is_completed: allDone,
      completed_at: allDone ? new Date().toISOString() : null,
    })
    .eq("id", milestoneId)
    .eq("user_id", userId)
    .select("id, title")
    .maybeSingle<{ id: string; title: string }>();

  if (allDone && milestoneRow) {
    await awardMobileMilestoneXpIfNew(supabase, userId, milestoneRow.id, milestoneRow.title);
  }
}

async function applyMobileTaskCompletionSideEffects(
  supabase: ReturnType<typeof getMobileSupabaseClient>,
  userId: string,
  existingTask: TaskRow,
  newlyCompleted: boolean,
): Promise<void> {
  const nowIso = new Date().toISOString();
  const today = toIsoDate();

  if (newlyCompleted) {
    const xpEarned = existingTask.xp_reward;
    const minutes = existingTask.estimated_minutes ?? 15;

    const [{ data: profileRow }, { data: existingDaily }] = await Promise.all([
      supabase
        .from("profiles")
        .select("total_xp, current_streak, longest_streak, last_active_date")
        .eq("id", userId)
        .single<{
          total_xp: number;
          current_streak: number;
          longest_streak: number;
          last_active_date: string | null;
        }>(),
      supabase
        .from("daily_activity")
        .select("id, tasks_completed, minutes_logged, xp_earned")
        .eq("user_id", userId)
        .eq("activity_date", today)
        .maybeSingle<{
          id: string;
          tasks_completed: number;
          minutes_logged: number;
          xp_earned: number;
        }>(),
    ]);

    const sideEffects: PromiseLike<unknown>[] = [
      supabase.from("task_completion_history").insert({
        task_id: existingTask.id,
        user_id: userId,
        completed_at: nowIso,
        xp_earned: xpEarned,
      }),
      supabase.from("xp_transactions").insert({
        user_id: userId,
        amount: xpEarned,
        source: "task_completed",
        reference_id: existingTask.id,
        description: `Completed task: ${existingTask.title}`,
      }),
    ];

    if (profileRow) {
      const nextXp = profileRow.total_xp + xpEarned;
      const nextLevel = calculateLevelFromXp(nextXp);
      const streak = calculateUpdatedStreak(
        profileRow.last_active_date,
        profileRow.current_streak,
        profileRow.longest_streak,
        today,
      );

      sideEffects.push(
        supabase
          .from("profiles")
          .update({
            total_xp: nextXp,
            current_level: nextLevel,
            current_streak: streak.currentStreak,
            longest_streak: streak.longestStreak,
            last_active_date: today,
          })
          .eq("id", userId),
      );
    }

    if (existingDaily) {
      sideEffects.push(
        supabase
          .from("daily_activity")
          .update({
            tasks_completed: existingDaily.tasks_completed + 1,
            minutes_logged: existingDaily.minutes_logged + minutes,
            xp_earned: existingDaily.xp_earned + xpEarned,
          })
          .eq("id", existingDaily.id),
      );
    } else {
      sideEffects.push(
        supabase.from("daily_activity").insert({
          user_id: userId,
          activity_date: today,
          tasks_completed: 1,
          minutes_logged: minutes,
          xp_earned: xpEarned,
        }),
      );
    }

    await Promise.all(sideEffects);
    await Promise.all([
      evaluateAndUnlockMobileAchievements(supabase, userId),
      recalculateMobileMilestoneStatus(supabase, userId, existingTask.milestone_id),
      recalculateMobileGoalProgress(supabase, userId, existingTask.goal_id),
    ]);
    return;
  }

  await Promise.all([
    recalculateMobileMilestoneStatus(supabase, userId, existingTask.milestone_id),
    recalculateMobileGoalProgress(supabase, userId, existingTask.goal_id),
  ]);
}

export async function toggleMobileTask(
  userId: string,
  taskId: string,
  complete: boolean,
): Promise<Task> {
  const supabase = getMobileSupabaseClient();
  const { data: existingTask, error: fetchError } = await supabase
    .from("tasks")
    .select(TASK_SELECT)
    .eq("id", taskId)
    .eq("user_id", userId)
    .single<TaskRow>();

  if (fetchError || !existingTask) {
    throw new Error("Task not found.");
  }

  const nowIso = new Date().toISOString();
  const wasCompleted = existingTask.status === "completed";

  const { data: updated, error: updateError } = await supabase
    .from("tasks")
    .update({
      status: complete ? "completed" : "todo",
      completed_at: complete ? nowIso : null,
    })
    .eq("id", taskId)
    .eq("user_id", userId)
    .select(TASK_SELECT)
    .single<TaskRow>();

  if (updateError || !updated) {
    throw new Error(updateError?.message ?? "Failed to update task.");
  }

  await applyMobileTaskCompletionSideEffects(supabase, userId, updated, complete && !wasCompleted);

  return mapTaskRow(updated);
}

export async function toggleMobileTaskSubtask(
  userId: string,
  taskId: string,
  subtaskId: string,
): Promise<Task> {
  const supabase = getMobileSupabaseClient();
  const { data: existingTask, error: fetchError } = await supabase
    .from("tasks")
    .select(TASK_SELECT)
    .eq("id", taskId)
    .eq("user_id", userId)
    .single<TaskRow>();

  if (fetchError || !existingTask) {
    throw new Error("Task not found.");
  }

  const currentSubtasks = parseTaskSubtasks(existingTask.subtasks);
  const nextSubtasks = currentSubtasks.map((st) =>
    st.id === subtaskId ? { ...st, completed: !st.completed } : st,
  );
  const allSubtasksDone = nextSubtasks.length > 0 && nextSubtasks.every((st) => st.completed);

  const wasCompleted = existingTask.status === "completed";
  const nextStatus = allSubtasksDone
    ? "completed"
    : wasCompleted
      ? "in_progress"
      : nextSubtasks.some((st) => st.completed)
        ? "in_progress"
        : existingTask.status;

  const { data: updated, error: updateError } = await supabase
    .from("tasks")
    .update({
      subtasks: nextSubtasks,
      status: nextStatus,
      completed_at:
        nextStatus === "completed" ? (existingTask.completed_at ?? new Date().toISOString()) : null,
    })
    .eq("id", taskId)
    .eq("user_id", userId)
    .select(TASK_SELECT)
    .single<TaskRow>();

  if (updateError || !updated) {
    throw new Error(updateError?.message ?? "Failed to update subtask.");
  }

  await applyMobileTaskCompletionSideEffects(
    supabase,
    userId,
    updated,
    nextStatus === "completed" && !wasCompleted,
  );

  return mapTaskRow(updated);
}

async function recalculateMobileGoalProgress(
  supabase: ReturnType<typeof getMobileSupabaseClient>,
  userId: string,
  goalId: string | null,
): Promise<void> {
  if (!goalId) return;

  const { data: goalTasks } = await supabase
    .from("tasks")
    .select("status")
    .eq("goal_id", goalId)
    .eq("user_id", userId)
    .neq("status", "skipped");

  if (!goalTasks) return;

  const progress =
    goalTasks.length > 0
      ? calculateGoalProgress(
          goalTasks.filter((t) => t.status === "completed").length,
          goalTasks.length,
        )
      : 0;

  await supabase
    .from("goals")
    .update({ progress_percent: progress })
    .eq("id", goalId)
    .eq("user_id", userId);
}

export async function updateMobileTask(
  userId: string,
  taskId: string,
  input: UpdateTaskInput,
): Promise<Task> {
  const supabase = getMobileSupabaseClient();
  const { data: existingTask, error: fetchError } = await supabase
    .from("tasks")
    .select(TASK_SELECT)
    .eq("id", taskId)
    .eq("user_id", userId)
    .single<TaskRow>();

  if (fetchError || !existingTask) {
    throw new Error("Task not found.");
  }

  const updates: Record<string, unknown> = {};
  if (input.title !== undefined) updates.title = input.title;
  if (input.description !== undefined) updates.description = input.description;
  if (input.priority !== undefined) updates.priority = input.priority;
  if (input.difficulty !== undefined) updates.difficulty = input.difficulty;
  if (input.subtasks !== undefined) updates.subtasks = input.subtasks;
  if (input.dueDate !== undefined) updates.due_date = input.dueDate;
  if (input.estimatedMinutes !== undefined) updates.estimated_minutes = input.estimatedMinutes;

  const wasCompleted = existingTask.status === "completed";
  let newlyCompleted = false;

  if (input.status !== undefined) {
    updates.status = input.status;
    if (input.status === "completed") {
      updates.completed_at = wasCompleted ? existingTask.completed_at : new Date().toISOString();
      newlyCompleted = !wasCompleted;
    } else {
      updates.completed_at = null;
    }
  }

  if (
    !wasCompleted &&
    !newlyCompleted &&
    (input.priority !== undefined ||
      input.difficulty !== undefined ||
      input.subtasks !== undefined ||
      input.estimatedMinutes !== undefined)
  ) {
    const nextPriority = input.priority ?? existingTask.priority;
    const nextDifficulty = input.difficulty ?? existingTask.difficulty ?? "medium";
    const nextMinutes =
      input.estimatedMinutes !== undefined
        ? input.estimatedMinutes
        : existingTask.estimated_minutes;
    const nextSubtasksCount =
      input.subtasks !== undefined
        ? input.subtasks.length
        : parseTaskSubtasks(existingTask.subtasks).length;

    updates.xp_reward = calculateTaskXpReward(
      nextPriority,
      nextMinutes,
      nextDifficulty,
      nextSubtasksCount,
    );
  }

  const { data, error } = await supabase
    .from("tasks")
    .update(updates)
    .eq("id", taskId)
    .eq("user_id", userId)
    .select(TASK_SELECT)
    .single<TaskRow>();

  if (error || !data) throw new Error(error?.message ?? "Failed to update task.");
  await applyMobileTaskCompletionSideEffects(supabase, userId, data, newlyCompleted);
  return mapTaskRow(data);
}

export async function deleteMobileTask(userId: string, taskId: string): Promise<void> {
  const supabase = getMobileSupabaseClient();
  const { data: existing } = await supabase
    .from("tasks")
    .select("goal_id")
    .eq("id", taskId)
    .eq("user_id", userId)
    .maybeSingle<{ goal_id: string | null }>();

  const { error } = await supabase.from("tasks").delete().eq("id", taskId).eq("user_id", userId);
  if (error) throw new Error(error.message);

  if (existing?.goal_id) {
    await recalculateMobileGoalProgress(supabase, userId, existing.goal_id);
  }
}

export async function rolloverMobileOverdueTasks(
  userId: string,
  taskIds: string[],
  targetDate: string = toIsoDate(),
): Promise<number> {
  if (taskIds.length === 0) return 0;
  const supabase = getMobileSupabaseClient();

  const { data: rows, error } = await supabase
    .from("tasks")
    .select("id, rolled_over_count")
    .eq("user_id", userId)
    .in("id", taskIds);

  if (error) throw new Error(error.message);

  let updatedCount = 0;
  for (const row of rows ?? []) {
    const { error: updateErr } = await supabase
      .from("tasks")
      .update({
        due_date: targetDate,
        rolled_over_count: (row.rolled_over_count ?? 0) + 1,
      })
      .eq("id", row.id)
      .eq("user_id", userId);

    if (!updateErr) {
      updatedCount += 1;
    }
  }

  return updatedCount;
}

export async function generateMobileRoadmap(
  accessToken: string,
  input: GenerateRoadmapRequest,
): Promise<GeneratedRoadmap> {
  const apiBaseUrl = getMobileApiBaseUrl();
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}/api/ai/roadmap`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(input),
    });
  } catch {
    throw new Error(
      `Unable to reach the NxtStep API at ${apiBaseUrl}. Ensure the web server is running and set EXPO_PUBLIC_API_URL to your computer's LAN IP if testing on a physical device.`,
    );
  }

  const payload = (await response.json()) as unknown;
  if (!response.ok || isApiErrorResponse(payload)) {
    throw new Error(
      isApiErrorResponse(payload) ? payload.error.message : "Failed to generate roadmap.",
    );
  }

  const okPayload = payload as { ok: true; data: { roadmap: GeneratedRoadmap } };
  return okPayload.data.roadmap;
}

export async function saveMobileReviewedRoadmap(
  userId: string,
  roadmap: GeneratedRoadmap,
  existingGoalId?: string | null,
): Promise<Goal> {
  const supabase = getMobileSupabaseClient();
  const baseDate = toIsoDate();

  let goalRow: GoalRow | null = null;
  if (existingGoalId) {
    const { data } = await supabase
      .from("goals")
      .select(GOAL_SELECT)
      .eq("id", existingGoalId)
      .eq("user_id", userId)
      .single<GoalRow>();
    goalRow = data ?? null;
  }

  if (!goalRow) {
    const { data, error } = await supabase
      .from("goals")
      .insert({
        user_id: userId,
        title: roadmap.goalTitle,
        description: roadmap.summary,
        target_date: addDaysToIsoDate(baseDate, roadmap.totalEstimatedDays),
        status: "active",
        progress_percent: 0,
      })
      .select(GOAL_SELECT)
      .single<GoalRow>();

    if (error || !data) throw new Error(error?.message ?? "Failed to create goal.");
    goalRow = data;
  }

  for (let pIdx = 0; pIdx < roadmap.phases.length; pIdx++) {
    const phase = roadmap.phases[pIdx]!;
    const { data: phaseRow, error: phaseError } = await supabase
      .from("roadmap_phases")
      .insert({
        goal_id: goalRow.id,
        user_id: userId,
        title: phase.title,
        description: phase.description,
        order_index: pIdx,
        estimated_days: phase.estimatedDays,
        learning_objectives: phase.learningObjectives,
        completion_criteria: phase.completionCriteria,
      })
      .select("id")
      .single<{ id: string }>();

    if (phaseError || !phaseRow) throw new Error(phaseError?.message ?? "Failed to save phase.");

    for (let mIdx = 0; mIdx < phase.milestones.length; mIdx++) {
      const ms = phase.milestones[mIdx]!;
      const { data: msRow, error: msError } = await supabase
        .from("milestones")
        .insert({
          phase_id: phaseRow.id,
          goal_id: goalRow.id,
          user_id: userId,
          title: ms.title,
          description: ms.description,
          order_index: mIdx,
          target_date: addDaysToIsoDate(baseDate, ms.weekNumber * 7),
          completion_criteria: ms.completionCriteria,
        })
        .select("id")
        .single<{ id: string }>();

      if (msError || !msRow) throw new Error(msError?.message ?? "Failed to save milestone.");

      const tasksPayload = ms.tasks.map((task) => ({
        user_id: userId,
        goal_id: goalRow.id,
        milestone_id: msRow.id,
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
        due_date: addDaysToIsoDate(baseDate, task.dayOffset),
        estimated_minutes: task.estimatedMinutes,
        xp_reward: calculateTaskXpReward(
          task.priority,
          task.estimatedMinutes,
          task.difficulty,
          task.subtasks.length,
        ),
        resources: task.resources,
      }));

      if (tasksPayload.length > 0) {
        const { error: tasksError } = await supabase.from("tasks").insert(tasksPayload);
        if (tasksError) throw new Error(tasksError.message);
      }
    }
  }

  await evaluateAndUnlockMobileAchievements(supabase, userId);
  return mapGoalRow(goalRow);
}

export async function fetchMobileMentorHistory(userId: string): Promise<{
  conversations: AiConversation[];
  messages: AiMessage[];
}> {
  const supabase = getMobileSupabaseClient();
  const { data: convRows, error } = await supabase
    .from("ai_conversations")
    .select("id, user_id, goal_id, title, created_at, updated_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(15);

  if (error) throw new Error(error.message);
  const conversations = ((convRows ?? []) as AiConversationRow[]).map(mapAiConversationRow);

  const firstConv = conversations[0];
  if (!firstConv) {
    return { conversations, messages: [] };
  }

  const { data: msgRows, error: msgError } = await supabase
    .from("ai_messages")
    .select(
      "id, conversation_id, user_id, role, content, suggested_actions, recommended_resources, created_at",
    )
    .eq("conversation_id", firstConv.id)
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (msgError) throw new Error(msgError.message);
  const messages = ((msgRows ?? []) as AiMessageRow[]).map(mapAiMessageRow);
  return { conversations, messages };
}

export async function sendMobileMentorMessage(
  accessToken: string,
  input: { conversationId?: string | null; goalId?: string | null; message: string },
): Promise<{
  conversation: AiConversation;
  userMessage: AiMessage;
  assistantMessage: AiMessage;
  context: MentorContext;
}> {
  const apiBaseUrl = getMobileApiBaseUrl();
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}/api/ai/mentor`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(input),
    });
  } catch {
    throw new Error(
      `Unable to reach the NxtStep API at ${apiBaseUrl}. Ensure the web server is running and set EXPO_PUBLIC_API_URL to your computer's LAN IP if testing on a physical device.`,
    );
  }

  const payload = (await response.json()) as unknown;
  if (!response.ok || isApiErrorResponse(payload)) {
    throw new Error(
      isApiErrorResponse(payload) ? payload.error.message : "Unable to reach AI Mentor.",
    );
  }

  return (
    payload as {
      ok: true;
      data: {
        conversation: AiConversation;
        userMessage: AiMessage;
        assistantMessage: AiMessage;
        context: MentorContext;
      };
    }
  ).data;
}

export interface MobileProgressBundle {
  weeklyActivity: WeeklyProgressPoint[];
  consistency30: ConsistencySummary;
  goalSummary: GoalAnalyticsSummary;
  achievements: AchievementStatusItem[];
  recentXp: XpTransaction[];
}

export async function fetchMobileProgressBundle(
  userId: string,
  profile: UserProfile | null,
): Promise<MobileProgressBundle> {
  const supabase = getMobileSupabaseClient();
  const today = toIsoDate();
  const thirtyDaysAgo = addDaysToIsoDate(today, -30);

  const [goalsRes, tasksRes, activityRes, xpRes, catalogRes, unlockedRes, phasesRes] =
    await Promise.all([
      supabase.from("goals").select(GOAL_SELECT).eq("user_id", userId),
      supabase.from("tasks").select(TASK_SELECT).eq("user_id", userId),
      supabase
        .from("daily_activity")
        .select(
          "id, user_id, activity_date, tasks_completed, minutes_logged, xp_earned, created_at, updated_at",
        )
        .eq("user_id", userId)
        .gte("activity_date", thirtyDaysAgo)
        .lte("activity_date", today),
      supabase
        .from("xp_transactions")
        .select("id, user_id, amount, source, reference_id, description, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(8),
      supabase
        .from("achievements")
        .select("id, code, title, description, icon_name, xp_reward, threshold")
        .order("threshold", { ascending: true }),
      supabase
        .from("user_achievements")
        .select("id, user_id, achievement_id, unlocked_at")
        .eq("user_id", userId),
      supabase
        .from("roadmap_phases")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId),
    ]);

  const goals = ((goalsRes.data ?? []) as GoalRow[]).map(mapGoalRow);
  const tasks = ((tasksRes.data ?? []) as TaskRow[]).map(mapTaskRow);
  const activities = ((activityRes.data ?? []) as DailyActivityRow[]).map(mapDailyActivityRow);
  const recentXp = ((xpRes.data ?? []) as XpTransactionRow[]).map(mapXpTransactionRow);
  const catalog = ((catalogRes.data ?? []) as AchievementRow[]).map(mapAchievementRow);
  const unlocked = ((unlockedRes.data ?? []) as UserAchievementRow[]).map(mapUserAchievementRow);

  const weeklyActivity = buildDailyActivitySeries(activities, 7, today);
  const consistency30 = buildConsistencyMetrics(
    activities,
    30,
    profile?.currentStreak ?? 0,
    profile?.longestStreak ?? 0,
    today,
  );
  const goalSummary = buildGoalCompletionSummary(goals, tasks);
  const achievements = evaluateAchievementProgress(catalog, unlocked, {
    completedTasksCount: goalSummary.completedTasks,
    currentStreak: profile?.currentStreak ?? 0,
    longestStreak: profile?.longestStreak ?? 0,
    completedGoalsCount: goalSummary.completedCount,
    roadmapsCount: (phasesRes.count ?? 0) > 0 ? 1 : 0,
  });

  return {
    weeklyActivity,
    consistency30,
    goalSummary,
    achievements,
    recentXp,
  };
}

export async function fetchMobileUserPreferences(userId: string): Promise<UserPreferences> {
  const supabase = getMobileSupabaseClient();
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

export async function updateMobileUserPreferences(
  userId: string,
  input: PreferencesUpdateInput,
): Promise<UserPreferences> {
  const supabase = getMobileSupabaseClient();
  const updates: Record<string, unknown> = { user_id: userId };
  if (input.theme !== undefined) updates.theme = input.theme;
  if (input.dailyReminderEnabled !== undefined) {
    updates.daily_reminder_enabled = input.dailyReminderEnabled;
  }
  if (input.dailyReminderTime !== undefined) {
    updates.daily_reminder_time = input.dailyReminderTime;
  }
  if (input.weeklySummaryEnabled !== undefined) {
    updates.weekly_summary_enabled = input.weeklySummaryEnabled;
  }
  if (input.milestoneAlertsEnabled !== undefined) {
    updates.milestone_alerts_enabled = input.milestoneAlertsEnabled;
  }

  const { data, error } = await supabase
    .from("user_preferences")
    .upsert(updates, { onConflict: "user_id" })
    .select(
      "id, user_id, theme, daily_reminder_enabled, daily_reminder_time, weekly_summary_enabled, milestone_alerts_enabled, created_at, updated_at",
    )
    .single<UserPreferencesRow>();

  if (error || !data) throw new Error(error?.message ?? "Failed to save preferences.");
  return mapUserPreferencesRow(data);
}

export async function updateMobileProfile(
  userId: string,
  input: ProfileUpdateInput,
): Promise<void> {
  const supabase = getMobileSupabaseClient();
  const updates: Record<string, unknown> = {};
  if (input.fullName !== undefined) updates.full_name = input.fullName;
  if (input.primaryGoal !== undefined) updates.primary_goal = input.primaryGoal;
  if (input.skillLevel !== undefined) updates.skill_level = input.skillLevel;
  if (input.dailyMinutesAvailable !== undefined) {
    updates.daily_minutes_available = input.dailyMinutesAvailable;
  }
  if (input.targetCompletionDate !== undefined) {
    updates.target_completion_date = input.targetCompletionDate;
  }
  if (input.learningStyle !== undefined) updates.learning_style = input.learningStyle;
  if (input.currentExperience !== undefined) {
    updates.current_experience = input.currentExperience;
  }

  const { error } = await supabase.from("profiles").update(updates).eq("id", userId);
  if (error) throw new Error(error.message);
}

export async function updateMobilePassword(password: string): Promise<void> {
  const supabase = getMobileSupabaseClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error(error.message);
}
