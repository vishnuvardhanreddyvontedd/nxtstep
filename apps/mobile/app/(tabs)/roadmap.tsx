import { borderRadii, componentDimensions, nativeFontFaces } from "@nxtstep/design-tokens";
import { calculateTaskXpReward, type GeneratedRoadmap, type Task } from "@nxtstep/shared";
import { generateRoadmapRequestSchema } from "@nxtstep/validation";
import { useFocusEffect } from "expo-router";
import { Check, CheckCircle2, Clock, Flag, Info, Sparkles } from "lucide-react-native";
import * as React from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Badge,
  BottomSheet,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  PrimaryButton,
  ProgressBar,
  RoadmapCard,
  SecondaryButton,
  SectionHeader,
} from "@/components/design-system";
import { useMobileTheme } from "@/components/theme-provider";
import { useMobileRealtimeSync } from "@/hooks/use-supabase-realtime";
import { useMobileAuth } from "@/lib/auth-context";
import {
  fetchMobileRoadmap,
  generateMobileRoadmap,
  saveMobileReviewedRoadmap,
  toggleMobileMilestone,
  toggleMobileTask,
  toggleMobileTaskSubtask,
  type MobileRoadmapBundle,
} from "@/lib/data";

export default function MobileRoadmapScreen() {
  const { colors } = useMobileTheme();
  const { session, profile, refreshProfile } = useMobileAuth();

  const [bundle, setBundle] = React.useState<MobileRoadmapBundle | null>(null);
  const [selectedGoalId, setSelectedGoalId] = React.useState<string | null>(null);
  const [phaseIdx, setPhaseIdx] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const [inspectedTask, setInspectedTask] = React.useState<Task | null>(null);
  const [generatorVisible, setGeneratorVisible] = React.useState(false);
  const [goalPrompt, setGoalPrompt] = React.useState(profile?.primaryGoal ?? "");
  const [dailyMinutes, setDailyMinutes] = React.useState(
    String(profile?.dailyMinutesAvailable ?? 60),
  );
  const [generating, setGenerating] = React.useState(false);
  const [genStageIdx, setGenStageIdx] = React.useState(0);
  const [draftRoadmap, setDraftRoadmap] = React.useState<GeneratedRoadmap | null>(null);
  const [savingDraft, setSavingDraft] = React.useState(false);

  React.useEffect(() => {
    if (!generating) return;
    const timer = setInterval(() => {
      setGenStageIdx((prev) => (prev + 1) % 3);
    }, 2200);
    return () => clearInterval(timer);
  }, [generating]);

  const generationStageText =
    genStageIdx === 0
      ? "Researching curriculum..."
      : genStageIdx === 1
        ? "Structuring phases & subtasks..."
        : "Calibrating difficulty & XP...";

  const userId = session?.user.id;

  const load = React.useCallback(
    async (goalIdOverride?: string | null) => {
      if (!userId) return;
      try {
        const data = await fetchMobileRoadmap(userId, goalIdOverride ?? selectedGoalId);
        setBundle(data);
        setErrorMsg(null);
        if (data.selectedGoal && !selectedGoalId) {
          setSelectedGoalId(data.selectedGoal.id);
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Failed to load roadmap.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [userId, selectedGoalId],
  );

  React.useEffect(() => {
    let active = true;
    async function run() {
      if (!userId) return;
      try {
        const data = await fetchMobileRoadmap(userId, selectedGoalId);
        if (!active) return;
        setBundle(data);
        setErrorMsg(null);
        if (data.selectedGoal && !selectedGoalId) {
          setSelectedGoalId(data.selectedGoal.id);
        }
      } catch (err) {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : "Failed to load roadmap.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void run();
    return () => {
      active = false;
    };
  }, [userId, selectedGoalId]);

  useFocusEffect(
    React.useCallback(() => {
      void load();
    }, [load]),
  );

  const taskQueuesRef = React.useRef<Record<string, Promise<void>>>({});
  const pendingCountsRef = React.useRef<Record<string, number>>({});

  useMobileRealtimeSync(
    userId,
    [{ table: "tasks" }, { table: "milestones" }, { table: "roadmap_phases" }, { table: "goals" }],
    () => {
      const hasPending = Object.values(pendingCountsRef.current).some((c) => c > 0);
      if (!hasPending) {
        void load();
      }
    },
  );

  const applyTaskListToBundle = (
    prev: MobileRoadmapBundle | null,
    nextTasks: Task[],
    milestoneId: string | null,
  ): MobileRoadmapBundle | null => {
    if (!prev) return prev;
    if (!milestoneId) return { ...prev, tasks: nextTasks };
    const msTasks = nextTasks.filter(
      (t) => t.milestoneId === milestoneId && t.status !== "skipped",
    );
    const allDone = msTasks.length > 0 && msTasks.every((t) => t.status === "completed");
    return {
      ...prev,
      tasks: nextTasks,
      milestones: prev.milestones.map((m) =>
        m.id === milestoneId
          ? {
              ...m,
              isCompleted: allDone,
              completedAt: allDone ? (m.completedAt ?? new Date().toISOString()) : null,
            }
          : m,
      ),
    };
  };

  const handleToggleMilestone = async (milestoneId: string, currentlyCompleted: boolean) => {
    if (!session?.user.id || !bundle) return;
    const prevBundle = bundle;
    const nextCompleted = !currentlyCompleted;
    setErrorMsg(null);

    setBundle((prev) =>
      prev
        ? {
            ...prev,
            milestones: prev.milestones.map((m) =>
              m.id === milestoneId
                ? {
                    ...m,
                    isCompleted: nextCompleted,
                    completedAt: nextCompleted ? new Date().toISOString() : null,
                  }
                : m,
            ),
          }
        : prev,
    );

    try {
      await toggleMobileMilestone(session.user.id, milestoneId, nextCompleted);
      void refreshProfile();
    } catch (err) {
      setBundle(prevBundle);
      setErrorMsg(err instanceof Error ? err.message : "Could not update milestone.");
    }
  };

  const enqueueMobileTaskMutation = (
    targetTask: Task,
    optimisticTask: Task,
    runMutation: () => Promise<Task>,
    errorLabel: string,
  ) => {
    if (!bundle) return;
    const prevBundle = bundle;
    setErrorMsg(null);
    setBundle((prev) =>
      applyTaskListToBundle(
        prev,
        (prev?.tasks ?? []).map((t) => (t.id === targetTask.id ? optimisticTask : t)),
        targetTask.milestoneId,
      ),
    );
    setInspectedTask((prev) => (prev && prev.id === targetTask.id ? optimisticTask : prev));

    pendingCountsRef.current[targetTask.id] = (pendingCountsRef.current[targetTask.id] ?? 0) + 1;
    const prevChain = taskQueuesRef.current[targetTask.id] ?? Promise.resolve();

    taskQueuesRef.current[targetTask.id] = prevChain.then(async () => {
      try {
        const updated = await runMutation();
        pendingCountsRef.current[targetTask.id] = Math.max(
          0,
          (pendingCountsRef.current[targetTask.id] ?? 1) - 1,
        );
        if (pendingCountsRef.current[targetTask.id] === 0) {
          setBundle((prev) =>
            applyTaskListToBundle(
              prev,
              (prev?.tasks ?? []).map((t) => (t.id === updated.id ? updated : t)),
              updated.milestoneId,
            ),
          );
          setInspectedTask((prev) => (prev && prev.id === updated.id ? updated : prev));
          void refreshProfile();
        }
      } catch (err) {
        pendingCountsRef.current[targetTask.id] = Math.max(
          0,
          (pendingCountsRef.current[targetTask.id] ?? 1) - 1,
        );
        if (pendingCountsRef.current[targetTask.id] === 0) {
          setBundle(prevBundle);
          setInspectedTask((prev) => (prev && prev.id === targetTask.id ? targetTask : prev));
        }
        setErrorMsg(err instanceof Error ? err.message : errorLabel);
      }
    });
  };

  const handleToggleTask = (task: Task) => {
    if (!session?.user.id || !bundle) return;
    const userIdNow = session.user.id;
    const nextComplete = task.status !== "completed";
    const optimisticTask: Task = {
      ...task,
      status: nextComplete ? "completed" : "todo",
      completedAt: nextComplete ? new Date().toISOString() : null,
    };

    enqueueMobileTaskMutation(
      task,
      optimisticTask,
      () => toggleMobileTask(userIdNow, task.id, nextComplete),
      "Could not update task.",
    );
  };

  const handleToggleSubtask = (taskId: string, subtaskId: string) => {
    if (!session?.user.id || !bundle) return;
    const userIdNow = session.user.id;
    const targetTask = bundle.tasks.find((t) => t.id === taskId);
    if (!targetTask) return;

    const nextSubtasks = targetTask.subtasks.map((st) =>
      st.id === subtaskId ? { ...st, completed: !st.completed } : st,
    );
    const allSubtasksDone = nextSubtasks.length > 0 && nextSubtasks.every((st) => st.completed);
    const nextStatus: Task["status"] = allSubtasksDone
      ? "completed"
      : targetTask.status === "completed" || nextSubtasks.some((st) => st.completed)
        ? "in_progress"
        : targetTask.status;

    const optimisticTask: Task = {
      ...targetTask,
      subtasks: nextSubtasks,
      status: nextStatus,
      completedAt:
        nextStatus === "completed" ? (targetTask.completedAt ?? new Date().toISOString()) : null,
    };

    enqueueMobileTaskMutation(
      targetTask,
      optimisticTask,
      () => toggleMobileTaskSubtask(userIdNow, taskId, subtaskId),
      "Could not update subtask.",
    );
  };

  const handleGenerate = async () => {
    if (!session?.access_token) return;
    setErrorMsg(null);

    const parsed = generateRoadmapRequestSchema.safeParse({
      goalPrompt,
      skillLevel: profile?.skillLevel ?? "beginner",
      dailyMinutesAvailable: Number(dailyMinutes) || 60,
      learningStyle: profile?.learningStyle ?? "hands_on",
      currentExperience: profile?.currentExperience ?? "",
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Enter a clear learning goal.");
      return;
    }

    setGenStageIdx(0);
    setGenerating(true);
    try {
      const roadmap = await generateMobileRoadmap(session.access_token, parsed.data);
      setDraftRoadmap(roadmap);
      setGeneratorVisible(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to generate roadmap.");
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!session?.user.id || !draftRoadmap) return;
    setSavingDraft(true);
    setErrorMsg(null);
    try {
      const goal = await saveMobileReviewedRoadmap(session.user.id, draftRoadmap);
      setDraftRoadmap(null);
      setSelectedGoalId(goal.id);
      setPhaseIdx(0);
      await Promise.all([load(goal.id), refreshProfile()]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save roadmap.");
    } finally {
      setSavingDraft(false);
    }
  };

  const phases = bundle?.phases ?? [];
  const safePhaseIdx = Math.min(phaseIdx, Math.max(0, phases.length - 1));
  const activePhase = phases[safePhaseIdx] ?? null;
  const completedMilestones = bundle?.milestones.filter((m) => m.isCompleted).length ?? 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 18, gap: 16, paddingBottom: 28 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
            tintColor={colors.primary}
          />
        }
      >
        <SectionHeader
          eyebrow="Roadmap Studio"
          title="One phase at a time"
          action={
            <PrimaryButton
              label="New AI Plan"
              size="sm"
              icon={<Sparkles size={14} color={colors.primaryForeground} />}
              onPress={() => setGeneratorVisible(true)}
            />
          }
        />

        {errorMsg ? <ErrorState message={errorMsg} /> : null}

        {/* Review Draft Banner */}
        {draftRoadmap ? (
          <Card padding={16} style={{ borderColor: colors.primary, gap: 12 }}>
            <Badge label="Draft Ready to Save" tone="progress" />
            <Text
              style={{
                fontFamily: nativeFontFaces.headingSemiBold,
                fontSize: 17,
                color: colors.textPrimary,
              }}
            >
              {draftRoadmap.goalTitle}
            </Text>
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyRegular,
                fontSize: 13,
                color: colors.mutedText,
              }}
            >
              {draftRoadmap.phases.length} phases · {draftRoadmap.totalEstimatedDays} days ·{" "}
              {draftRoadmap.recommendedDailyMinutes}m/day ·{" "}
              {draftRoadmap.phases.reduce(
                (pSum, p) =>
                  pSum +
                  p.milestones.reduce(
                    (mSum, m) =>
                      mSum +
                      m.tasks.reduce(
                        (tSum, t) =>
                          tSum +
                          calculateTaskXpReward(
                            t.priority,
                            t.estimatedMinutes,
                            t.difficulty,
                            t.subtasks.length,
                          ),
                        0,
                      ),
                    0,
                  ),
                0,
              )}{" "}
              XP total
            </Text>
            <View style={{ gap: 6 }}>
              {draftRoadmap.phases.slice(0, 4).map((phase, idx) => (
                <Text
                  key={`${phase.title}-${idx}`}
                  numberOfLines={1}
                  style={{
                    fontFamily: nativeFontFaces.bodyRegular,
                    fontSize: 12,
                    color: colors.textSecondary,
                  }}
                >
                  Phase {idx + 1}: {phase.title} ({phase.milestones.length} milestones ·{" "}
                  {phase.milestones.reduce((s, m) => s + m.tasks.length, 0)} tasks)
                </Text>
              ))}
            </View>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View style={{ flex: 1 }}>
                <SecondaryButton label="Discard" onPress={() => setDraftRoadmap(null)} />
              </View>
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  label="Save Roadmap"
                  loading={savingDraft}
                  onPress={handleSaveDraft}
                />
              </View>
            </View>
          </Card>
        ) : null}

        {loading && !bundle ? (
          <LoadingState rows={3} />
        ) : !bundle?.selectedGoal ? (
          <EmptyState
            title="No goal roadmap yet"
            description="Generate your first AI roadmap using the button above."
            action={
              <PrimaryButton label="Generate Roadmap" onPress={() => setGeneratorVisible(true)} />
            }
          />
        ) : (
          <>
            {/* Goal Switcher Chips */}
            {bundle.goals.length > 1 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {bundle.goals.map((g) => {
                    const active = g.id === bundle.selectedGoal?.id;
                    return (
                      <Pressable
                        key={g.id}
                        onPress={() => {
                          setSelectedGoalId(g.id);
                          setPhaseIdx(0);
                          void load(g.id);
                        }}
                        style={{
                          minHeight: 38,
                          paddingHorizontal: 14,
                          borderRadius: borderRadii.full,
                          borderWidth: 1,
                          borderColor: active ? colors.primary : colors.border,
                          backgroundColor: active ? colors.primary : colors.card,
                          justifyContent: "center",
                        }}
                      >
                        <Text
                          numberOfLines={1}
                          style={{
                            maxWidth: 180,
                            fontFamily: nativeFontFaces.bodyMedium,
                            fontSize: 12,
                            color: active ? colors.primaryForeground : colors.textPrimary,
                          }}
                        >
                          {g.title}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
            ) : null}

            <RoadmapCard
              roadmap={{
                id: bundle.selectedGoal.id,
                title: bundle.selectedGoal.title,
                phaseCount: phases.length,
                milestoneCount: bundle.milestones.length,
                completedMilestones,
                totalEstimatedDays:
                  phases.reduce((sum, p) => sum + p.estimatedDays, 0) || undefined,
              }}
            />

            {phases.length === 0 || !activePhase ? (
              <EmptyState
                title="No saved phases for this goal"
                description="Tap New AI Plan to generate phases, milestones, and daily steps."
              />
            ) : (
              <>
                {/* Phase Pills */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    {phases.map((p, idx) => {
                      const active = idx === safePhaseIdx;
                      return (
                        <Pressable
                          key={p.id}
                          onPress={() => setPhaseIdx(idx)}
                          style={{
                            minHeight: componentDimensions.touchTargetMin,
                            borderRadius: borderRadii.button,
                            borderWidth: 1,
                            borderColor: active ? colors.primary : colors.border,
                            backgroundColor: active ? colors.primary : colors.card,
                            paddingHorizontal: 14,
                            justifyContent: "center",
                          }}
                        >
                          <Text
                            style={{
                              fontFamily: nativeFontFaces.headingSemiBold,
                              fontSize: 13,
                              color: active ? colors.primaryForeground : colors.textPrimary,
                            }}
                          >
                            Phase {idx + 1}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </ScrollView>

                {/* Active Phase Header */}
                <Card padding={16} style={{ gap: 8 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
                    <Text
                      style={{
                        flex: 1,
                        fontFamily: nativeFontFaces.headingSemiBold,
                        fontSize: 17,
                        color: colors.textPrimary,
                      }}
                    >
                      {activePhase.title}
                    </Text>
                    <Badge label={`${activePhase.estimatedDays}d`} tone="neutral" />
                  </View>
                  {activePhase.description ? (
                    <Text
                      style={{
                        fontFamily: nativeFontFaces.bodyRegular,
                        fontSize: 13,
                        lineHeight: 19,
                        color: colors.mutedText,
                      }}
                    >
                      {activePhase.description}
                    </Text>
                  ) : null}
                </Card>

                {/* Milestones Inside Active Phase */}
                {bundle.milestones
                  .filter((m) => m.phaseId === activePhase.id)
                  .map((ms) => {
                    const msTasks = bundle.tasks.filter((t) => t.milestoneId === ms.id);
                    const done = msTasks.filter((t) => t.status === "completed").length;
                    const pct =
                      msTasks.length > 0
                        ? Math.round((done / msTasks.length) * 100)
                        : ms.isCompleted
                          ? 100
                          : 0;

                    return (
                      <Card key={ms.id} padding={16} style={{ gap: 12 }}>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 10,
                          }}
                        >
                          <View style={{ flex: 1, gap: 4 }}>
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                              <Flag
                                size={14}
                                color={ms.isCompleted ? colors.success : colors.primary}
                              />
                              <Text
                                style={{
                                  flex: 1,
                                  fontFamily: nativeFontFaces.headingSemiBold,
                                  fontSize: 15,
                                  color: colors.textPrimary,
                                  textDecorationLine: ms.isCompleted ? "line-through" : "none",
                                }}
                              >
                                {ms.title}
                              </Text>
                            </View>
                            <Text
                              style={{
                                fontFamily: nativeFontFaces.bodyRegular,
                                fontSize: 12,
                                color: colors.mutedText,
                              }}
                            >
                              {done}/{msTasks.length} tasks complete
                            </Text>
                          </View>

                          <Pressable
                            onPress={() => handleToggleMilestone(ms.id, ms.isCompleted)}
                            style={{
                              minHeight: componentDimensions.touchTargetMin,
                              borderRadius: borderRadii.button,
                              borderWidth: 1,
                              borderColor: ms.isCompleted ? colors.success : colors.border,
                              backgroundColor: colors.background,
                              paddingHorizontal: 12,
                              flexDirection: "row",
                              alignItems: "center",
                              gap: 6,
                            }}
                          >
                            {ms.isCompleted ? (
                              <CheckCircle2 size={15} color={colors.success} />
                            ) : (
                              <Check size={15} color={colors.textPrimary} />
                            )}
                            <Text
                              style={{
                                fontFamily: nativeFontFaces.bodyMedium,
                                fontSize: 12,
                                color: colors.textPrimary,
                              }}
                            >
                              {ms.isCompleted ? "Done" : "Complete"}
                            </Text>
                          </Pressable>
                        </View>

                        <ProgressBar value={pct} tone="mint" height={6} />

                        {msTasks.length > 0 ? (
                          <View style={{ gap: 8 }}>
                            {msTasks.map((task) => {
                              const isTaskDone = task.status === "completed";
                              const subtasksDone = task.subtasks.filter((s) => s.completed).length;

                              return (
                                <View
                                  key={task.id}
                                  style={{
                                    borderRadius: borderRadii.md,
                                    borderWidth: 1,
                                    borderColor: isTaskDone ? colors.progressAccent : colors.border,
                                    backgroundColor: colors.background,
                                    overflow: "hidden",
                                  }}
                                >
                                  <View
                                    style={{
                                      minHeight: componentDimensions.touchTargetMin,
                                      paddingHorizontal: 10,
                                      paddingVertical: 8,
                                      flexDirection: "row",
                                      alignItems: "center",
                                      gap: 8,
                                    }}
                                  >
                                    <Pressable
                                      accessibilityRole="checkbox"
                                      accessibilityState={{ checked: isTaskDone }}
                                      accessibilityLabel={`Toggle ${task.title}`}
                                      onPress={() => handleToggleTask(task)}
                                      hitSlop={6}
                                      style={{
                                        width: 26,
                                        height: 26,
                                        borderRadius: 13,
                                        borderWidth: 2,
                                        borderColor: isTaskDone
                                          ? colors.primary
                                          : colors.inputBorder,
                                        backgroundColor: isTaskDone ? colors.primary : colors.card,
                                        alignItems: "center",
                                        justifyContent: "center",
                                      }}
                                    >
                                      {isTaskDone ? (
                                        <Check size={14} color={colors.primaryForeground} />
                                      ) : null}
                                    </Pressable>

                                    <Pressable
                                      onPress={() => setInspectedTask(task)}
                                      style={{ flex: 1, gap: 2 }}
                                    >
                                      <Text
                                        numberOfLines={2}
                                        style={{
                                          fontFamily: nativeFontFaces.bodyMedium,
                                          fontSize: 13,
                                          color: isTaskDone ? colors.mutedText : colors.textPrimary,
                                          textDecorationLine: isTaskDone ? "line-through" : "none",
                                        }}
                                      >
                                        {task.title}
                                      </Text>
                                      <Text
                                        style={{
                                          fontFamily: nativeFontFaces.bodyRegular,
                                          fontSize: 11,
                                          color: colors.mutedText,
                                          textTransform: "capitalize",
                                        }}
                                      >
                                        {task.difficulty} · +{task.xpReward} XP ·{" "}
                                        {task.estimatedMinutes ?? 30}m
                                        {task.subtasks.length > 0
                                          ? ` · ${subtasksDone}/${task.subtasks.length} steps`
                                          : ""}
                                      </Text>
                                    </Pressable>

                                    <Pressable
                                      onPress={() => setInspectedTask(task)}
                                      hitSlop={8}
                                      accessibilityLabel={`Inspect ${task.title}`}
                                      style={{ padding: 4 }}
                                    >
                                      <Info size={15} color={colors.mutedText} />
                                    </Pressable>
                                  </View>

                                  {task.subtasks.length > 0 ? (
                                    <View
                                      style={{
                                        borderTopWidth: 1,
                                        borderTopColor: colors.border,
                                        paddingHorizontal: 12,
                                        paddingVertical: 8,
                                        gap: 6,
                                        backgroundColor: colors.card,
                                      }}
                                    >
                                      {task.subtasks.map((st) => (
                                        <Pressable
                                          key={st.id}
                                          onPress={() => handleToggleSubtask(task.id, st.id)}
                                          style={{
                                            minHeight: 32,
                                            flexDirection: "row",
                                            alignItems: "center",
                                            gap: 8,
                                          }}
                                        >
                                          <View
                                            style={{
                                              width: 18,
                                              height: 18,
                                              borderRadius: 5,
                                              borderWidth: 1.5,
                                              borderColor: st.completed
                                                ? colors.primary
                                                : colors.inputBorder,
                                              backgroundColor: st.completed
                                                ? colors.primary
                                                : "transparent",
                                              alignItems: "center",
                                              justifyContent: "center",
                                            }}
                                          >
                                            {st.completed ? (
                                              <Check size={11} color={colors.primaryForeground} />
                                            ) : null}
                                          </View>
                                          <Text
                                            style={{
                                              flex: 1,
                                              fontFamily: nativeFontFaces.bodyRegular,
                                              fontSize: 12,
                                              color: st.completed
                                                ? colors.mutedText
                                                : colors.textSecondary,
                                              textDecorationLine: st.completed
                                                ? "line-through"
                                                : "none",
                                            }}
                                          >
                                            {st.title}
                                          </Text>
                                        </Pressable>
                                      ))}
                                    </View>
                                  ) : null}
                                </View>
                              );
                            })}
                          </View>
                        ) : null}
                      </Card>
                    );
                  })}
              </>
            )}
          </>
        )}
      </ScrollView>

      {/* Task Detail BottomSheet */}
      <BottomSheet
        visible={Boolean(inspectedTask)}
        onClose={() => setInspectedTask(null)}
        title={inspectedTask?.title}
        description={inspectedTask?.dueDate ? `Due ${inspectedTask.dueDate}` : undefined}
      >
        {inspectedTask ? (
          <View style={{ gap: 14, paddingBottom: 12 }}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <Badge label={`${inspectedTask.estimatedMinutes ?? 30} min`} tone="neutral" />
              <Badge label={`${inspectedTask.difficulty} difficulty`} tone="default" />
              <Badge label={`+${inspectedTask.xpReward} XP`} tone="highlight" />
            </View>
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyRegular,
                fontSize: 14,
                lineHeight: 21,
                color: colors.textPrimary,
              }}
            >
              {inspectedTask.description ?? "No additional description provided."}
            </Text>
            {inspectedTask.subtasks.length > 0 ? (
              <View style={{ gap: 8 }}>
                <Text
                  style={{
                    fontFamily: nativeFontFaces.headingSemiBold,
                    fontSize: 13,
                    color: colors.textPrimary,
                  }}
                >
                  Subtasks ({inspectedTask.subtasks.filter((st) => st.completed).length}/
                  {inspectedTask.subtasks.length})
                </Text>
                {inspectedTask.subtasks.map((st) => (
                  <Pressable
                    key={st.id}
                    onPress={() => handleToggleSubtask(inspectedTask.id, st.id)}
                    style={{
                      minHeight: 36,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <View
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: 6,
                        borderWidth: 1.5,
                        borderColor: st.completed ? colors.primary : colors.inputBorder,
                        backgroundColor: st.completed ? colors.primary : "transparent",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {st.completed ? <Check size={12} color={colors.primaryForeground} /> : null}
                    </View>
                    <Text
                      style={{
                        flex: 1,
                        fontFamily: nativeFontFaces.bodyRegular,
                        fontSize: 13,
                        color: st.completed ? colors.mutedText : colors.textPrimary,
                        textDecorationLine: st.completed ? "line-through" : "none",
                      }}
                    >
                      {st.title}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <PrimaryButton
              label={
                inspectedTask.status === "completed" ? "Mark Incomplete" : "Complete Task (+XP)"
              }
              onPress={() => {
                handleToggleTask(inspectedTask);
                setInspectedTask(null);
              }}
            />
          </View>
        ) : null}
      </BottomSheet>

      {/* AI Generator BottomSheet */}
      <BottomSheet
        visible={generatorVisible}
        onClose={() => setGeneratorVisible(false)}
        title="Generate AI Roadmap"
        description="Calls the secure server-side Gemini endpoint and lets you review before saving."
      >
        <View style={{ gap: 14, paddingBottom: 12 }}>
          <Input
            label="What do you want to achieve?"
            value={goalPrompt}
            onChangeText={setGoalPrompt}
            multiline
            numberOfLines={3}
            placeholder="e.g., Become a job-ready React developer in 90 days"
            style={{ minHeight: 84, textAlignVertical: "top" }}
          />
          <Input
            label="Daily available minutes"
            value={dailyMinutes}
            onChangeText={setDailyMinutes}
            keyboardType="number-pad"
            placeholder="60"
          />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Clock size={14} color={colors.mutedText} />
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyRegular,
                fontSize: 12,
                color: colors.mutedText,
              }}
            >
              Uses {profile?.skillLevel ?? "beginner"} level ·{" "}
              {profile?.learningStyle ?? "hands_on"} style
            </Text>
          </View>
          {generating ? <Badge label={generationStageText} tone="progress" /> : null}
          <PrimaryButton label="Generate Plan" loading={generating} onPress={handleGenerate} />
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}
