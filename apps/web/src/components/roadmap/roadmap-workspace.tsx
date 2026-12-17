"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { isApiErrorResponse } from "@nxtstep/api";
import { getPriorityBadgeTone } from "@nxtstep/design-tokens";
import {
  calculateTaskXpReward,
  type GeneratedRoadmap,
  type Goal,
  type Task,
  type TaskDifficulty,
  type TaskSubtask,
  type UserProfile,
} from "@nxtstep/shared";
import { generateRoadmapRequestSchema, type GenerateRoadmapRequest } from "@nxtstep/validation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Flag,
  Info,
  Layers,
  Loader2,
  Map,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useForm } from "react-hook-form";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  PageTransition,
  PrimaryButton,
  ProgressBar,
  RoadmapCard,
  SecondaryButton,
  SectionHeader,
  SuccessBanner,
  Textarea,
  buttonVariants,
} from "@/components/design-system";
import {
  toggleDashboardSubtaskAction,
  toggleDashboardTaskAction,
} from "@/lib/actions/dashboard-tasks";
import { saveReviewedRoadmapAction, toggleMilestoneAction } from "@/lib/actions/roadmap";
import type { GoalRoadmapBundle } from "@/lib/data/roadmap";
import { cn } from "@/lib/utils";

interface RoadmapWorkspaceProps {
  profile: UserProfile;
  goals: Goal[];
  selectedGoalId: string | null;
  selectedRoadmap: GoalRoadmapBundle | null;
}

interface InspectedTaskDetail {
  taskId?: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  priority: "low" | "medium" | "high" | "urgent";
  difficulty: TaskDifficulty;
  xpReward: number;
  subtasks: TaskSubtask[];
  resources: string[];
  phaseTitle: string;
  milestoneTitle: string;
}

function getBadgeVariantForPriority(priority: "low" | "medium" | "high" | "urgent") {
  const tone = getPriorityBadgeTone(priority);
  return tone === "error"
    ? "error"
    : tone === "warning"
      ? "warning"
      : tone === "neutral"
        ? "neutral"
        : "default";
}

function getBadgeVariantForDifficulty(difficulty: TaskDifficulty) {
  switch (difficulty) {
    case "expert":
      return "error";
    case "hard":
      return "warning";
    case "medium":
      return "default";
    case "easy":
      return "progress";
  }
}

export function RoadmapWorkspace({
  profile,
  goals,
  selectedGoalId,
  selectedRoadmap,
}: RoadmapWorkspaceProps) {
  const router = useRouter();
  const hasSavedPhases = (selectedRoadmap?.phases.length ?? 0) > 0;

  const [generatorOpen, setGeneratorOpen] = React.useState(!hasSavedPhases);
  const [draftRoadmap, setDraftRoadmap] = React.useState<GeneratedRoadmap | null>(null);
  const [draftPhaseIdx, setDraftPhaseIdx] = React.useState(0);
  const [savedPhaseIdx, setSavedPhaseIdx] = React.useState(0);
  const [expandedMilestoneIds, setExpandedMilestoneIds] = React.useState<Record<string, boolean>>(
    {},
  );
  const [inspectedTask, setInspectedTask] = React.useState<InspectedTaskDetail | null>(null);
  const [attachGoalId, setAttachGoalId] = React.useState<string>(selectedGoalId ?? "");
  const [generating, setGenerating] = React.useState(false);
  const [genStageIdx, setGenStageIdx] = React.useState(0);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!generating) return;
    const timer = setInterval(() => {
      setGenStageIdx((prev) => (prev + 1) % 3);
    }, 2200);
    return () => clearInterval(timer);
  }, [generating]);

  const generationLabel =
    genStageIdx === 0
      ? "Researching curriculum..."
      : genStageIdx === 1
        ? "Structuring phases & subtasks..."
        : "Calibrating difficulty & XP...";
  const [taskOverrides, setTaskOverrides] = React.useState<Record<string, Task>>({});
  const [milestoneOverrides, setMilestoneOverrides] = React.useState<Record<string, boolean>>({});
  const [pendingTaskCounts, setPendingTaskCounts] = React.useState<Record<string, number>>({});
  const taskQueuesRef = React.useRef<Record<string, Promise<void>>>({});
  const [prevGoalId, setPrevGoalId] = React.useState<string | null>(selectedGoalId);
  if (selectedGoalId !== prevGoalId) {
    setPrevGoalId(selectedGoalId);
    setTaskOverrides({});
    setMilestoneOverrides({});
    setPendingTaskCounts({});
  }
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  const savedTasks = React.useMemo(
    () =>
      (selectedRoadmap?.tasks ?? []).map((t) => {
        const override = taskOverrides[t.id];
        if (!override) return t;
        if ((pendingTaskCounts[t.id] ?? 0) > 0) return override;
        return override.updatedAt >= t.updatedAt ? override : t;
      }),
    [selectedRoadmap?.tasks, taskOverrides, pendingTaskCounts],
  );

  const savedMilestones = React.useMemo(
    () =>
      (selectedRoadmap?.milestones ?? []).map((m) =>
        m.id in milestoneOverrides ? { ...m, isCompleted: milestoneOverrides[m.id]! } : m,
      ),
    [selectedRoadmap?.milestones, milestoneOverrides],
  );

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<GenerateRoadmapRequest>({
    resolver: zodResolver(generateRoadmapRequestSchema) as never,
    defaultValues: {
      goalPrompt: selectedRoadmap?.goal.title ?? profile.primaryGoal ?? "",
      skillLevel: profile.skillLevel ?? "beginner",
      dailyMinutesAvailable: profile.dailyMinutesAvailable ?? 60,
      targetDate: selectedRoadmap?.goal.targetDate ?? profile.targetCompletionDate ?? undefined,
      learningStyle: profile.learningStyle ?? "hands_on",
      currentExperience: profile.currentExperience ?? "",
    },
  });

  const handleGenerate = async (values: GenerateRoadmapRequest) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setGenStageIdx(0);
    setGenerating(true);

    try {
      const response = await fetch("/api/ai/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const payload = (await response.json()) as unknown;

      if (!response.ok || isApiErrorResponse(payload)) {
        const message = isApiErrorResponse(payload)
          ? payload.error.message
          : "Failed to generate roadmap. Please try again.";
        setErrorMsg(message);
        return;
      }

      const dataObj = payload as { ok: true; data: { roadmap: GeneratedRoadmap } };
      setDraftRoadmap(dataObj.data.roadmap);
      setDraftPhaseIdx(0);
      setGeneratorOpen(false);
      setSuccessMsg("Roadmap ready to review. Inspect each phase below before saving.");
    } catch {
      setErrorMsg("Network error while reaching AI service. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  const updateDraftGoalTitle = (title: string) => {
    setDraftRoadmap((prev) => (prev ? { ...prev, goalTitle: title } : prev));
  };

  const removeDraftTask = (phaseIdx: number, milestoneIdx: number, taskIdx: number) => {
    setDraftRoadmap((prev) => {
      if (!prev) return prev;
      const phases = prev.phases.map((phase, pI) => {
        if (pI !== phaseIdx) return phase;
        const milestones = phase.milestones.map((ms, mI) => {
          if (mI !== milestoneIdx || ms.tasks.length <= 1) return ms;
          return {
            ...ms,
            tasks: ms.tasks.filter((_, tI) => tI !== taskIdx),
          };
        });
        return { ...phase, milestones };
      });
      return { ...prev, phases };
    });
  };

  const handleSaveRoadmap = async () => {
    if (!draftRoadmap) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setSaving(true);

    const res = await saveReviewedRoadmapAction({
      existingGoalId: attachGoalId || null,
      targetDate: selectedRoadmap?.goal.targetDate ?? profile.targetCompletionDate ?? null,
      roadmap: draftRoadmap,
    });

    setSaving(false);

    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }

    setDraftRoadmap(null);
    setSavedPhaseIdx(0);
    setGeneratorOpen(false);
    setTaskOverrides({});
    setMilestoneOverrides({});
    setPendingTaskCounts({});
    setSuccessMsg(
      `Saved "${res.data.goal.title}" with ${res.data.phasesCreated} phases, ${res.data.milestonesCreated} milestones, and ${res.data.tasksCreated} tasks.`,
    );
    if (selectedGoalId === res.data.goal.id) {
      React.startTransition(() => {
        router.refresh();
      });
    } else {
      router.push(`/roadmap?goalId=${res.data.goal.id}`);
    }
  };

  const syncMilestoneOverrideForTasks = (nextTask: Task) => {
    if (!nextTask.milestoneId) return;
    const msTasks = savedTasks
      .map((t) => (t.id === nextTask.id ? nextTask : t))
      .filter((t) => t.milestoneId === nextTask.milestoneId && t.status !== "skipped");
    if (msTasks.length === 0) return;
    const allDone = msTasks.every((t) => t.status === "completed");
    setMilestoneOverrides((prev) => ({ ...prev, [nextTask.milestoneId!]: allDone }));
  };

  const handleToggleMilestone = async (milestoneId: string, nextCompleted: boolean) => {
    setErrorMsg(null);
    setMilestoneOverrides((prev) => ({ ...prev, [milestoneId]: nextCompleted }));

    const res = await toggleMilestoneAction(milestoneId, nextCompleted);

    if (!res.ok) {
      setMilestoneOverrides((prev) => {
        const copy = { ...prev };
        delete copy[milestoneId];
        return copy;
      });
      setErrorMsg(res.error);
      return;
    }

    React.startTransition(() => {
      router.refresh();
    });
  };

  const enqueueSavedTaskMutation = (
    targetTask: Task,
    optimisticTask: Task,
    runAction: () => Promise<{ ok: true; data: Task } | { ok: false; error: string }>,
  ) => {
    setErrorMsg(null);
    setTaskOverrides((prev) => ({ ...prev, [targetTask.id]: optimisticTask }));
    syncMilestoneOverrideForTasks(optimisticTask);
    setInspectedTask((prev) =>
      prev && prev.taskId === targetTask.id ? { ...prev, subtasks: optimisticTask.subtasks } : prev,
    );
    setPendingTaskCounts((prev) => ({
      ...prev,
      [targetTask.id]: (prev[targetTask.id] ?? 0) + 1,
    }));

    const prevChain = taskQueuesRef.current[targetTask.id] ?? Promise.resolve();
    taskQueuesRef.current[targetTask.id] = prevChain.then(async () => {
      const res = await runAction();
      let isLastPending = false;
      setPendingTaskCounts((prev) => {
        const nextCount = Math.max(0, (prev[targetTask.id] ?? 1) - 1);
        isLastPending = nextCount === 0;
        if (nextCount === 0) {
          const next = { ...prev };
          delete next[targetTask.id];
          return next;
        }
        return { ...prev, [targetTask.id]: nextCount };
      });

      if (!res.ok) {
        if (isLastPending) {
          setTaskOverrides((prev) => {
            const copy = { ...prev };
            delete copy[targetTask.id];
            return copy;
          });
          if (targetTask.milestoneId) {
            setMilestoneOverrides((prev) => {
              const copy = { ...prev };
              delete copy[targetTask.milestoneId!];
              return copy;
            });
          }
          setInspectedTask((prev) =>
            prev && prev.taskId === targetTask.id
              ? { ...prev, subtasks: targetTask.subtasks }
              : prev,
          );
        }
        setErrorMsg(res.error);
        return;
      }

      if (isLastPending) {
        setTaskOverrides((prev) => ({ ...prev, [res.data.id]: res.data }));
        setInspectedTask((prev) =>
          prev && prev.taskId === res.data.id ? { ...prev, subtasks: res.data.subtasks } : prev,
        );
        React.startTransition(() => {
          router.refresh();
        });
      }
    });
  };

  const handleToggleSavedTask = (task: Task) => {
    const nextComplete = task.status !== "completed";
    const nowIso = new Date().toISOString();
    const optimisticTask: Task = {
      ...task,
      status: nextComplete ? "completed" : "todo",
      completedAt: nextComplete ? nowIso : null,
      updatedAt: nowIso,
    };

    enqueueSavedTaskMutation(task, optimisticTask, () =>
      toggleDashboardTaskAction(task.id, nextComplete),
    );
  };

  const handleToggleSavedSubtask = (taskId: string, subtaskId: string) => {
    const targetTask = savedTasks.find((t) => t.id === taskId);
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
    const nowIso = new Date().toISOString();

    const optimisticTask: Task = {
      ...targetTask,
      subtasks: nextSubtasks,
      status: nextStatus,
      completedAt: nextStatus === "completed" ? (targetTask.completedAt ?? nowIso) : null,
      updatedAt: nowIso,
    };

    enqueueSavedTaskMutation(targetTask, optimisticTask, () =>
      toggleDashboardSubtaskAction(taskId, subtaskId),
    );
  };

  const toggleMilestoneExpand = (key: string, defaultExpanded = false) => {
    setExpandedMilestoneIds((prev) => ({
      ...prev,
      [key]: !(prev[key] ?? defaultExpanded),
    }));
  };

  const safeDraftPhaseIdx = draftRoadmap
    ? Math.min(draftPhaseIdx, Math.max(0, draftRoadmap.phases.length - 1))
    : 0;
  const activeDraftPhase = draftRoadmap?.phases[safeDraftPhaseIdx] ?? null;

  const savedPhases = selectedRoadmap?.phases ?? [];
  const safeSavedPhaseIdx = Math.min(savedPhaseIdx, Math.max(0, savedPhases.length - 1));
  const activeSavedPhase = savedPhases[safeSavedPhaseIdx] ?? null;

  const completedMilestonesCount = savedMilestones.filter((m) => m.isCompleted).length;
  const totalEstimatedDays = savedPhases.reduce((sum, p) => sum + p.estimatedDays, 0);

  return (
    <PageTransition className="mx-auto max-w-5xl space-y-6">
      {/* Studio Header */}
      <SectionHeader
        eyebrow="Roadmap Studio"
        title="Plan with clarity, execute one phase at a time"
        description="Generate structured learning phases with Gemini AI, inspect each milestone without clutter, and commit only what fits your schedule."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            {goals.length > 0 ? (
              <select
                id="goalSelect"
                aria-label="Select goal roadmap"
                value={selectedGoalId ?? ""}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setAttachGoalId(nextId);
                  setSavedPhaseIdx(0);
                  router.push(nextId ? `/roadmap?goalId=${nextId}` : "/roadmap");
                }}
                className="h-10 rounded-[12px] border border-border bg-card px-3 text-sm text-foreground focus-visible:border-primary focus-visible:outline-none"
              >
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            ) : null}

            <SecondaryButton
              size="sm"
              onClick={() => setGeneratorOpen((prev) => !prev)}
              className="h-10"
            >
              <Plus className="size-4" />
              {generatorOpen ? "Hide Generator" : "New AI Roadmap"}
            </SecondaryButton>
          </div>
        }
      />

      {errorMsg ? <ErrorState message={errorMsg} /> : null}
      {successMsg ? <SuccessBanner message={successMsg} /> : null}

      {/* Collapsible AI Generator Card */}
      <AnimatePresence initial={false}>
        {generatorOpen ? (
          <motion.div
            key="ai-generator"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <Card>
              <CardHeader className="border-b border-border/70 pb-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Sparkles className="size-4 text-primary" />
                      Generate a Personalized Roadmap
                    </CardTitle>
                    <CardDescription>
                      Tell NxtStep what you want to learn and how much time you have each day.
                    </CardDescription>
                  </div>
                  {hasSavedPhases ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setGeneratorOpen(false)}
                      className="shrink-0"
                    >
                      Collapse
                    </Button>
                  ) : null}
                </div>
              </CardHeader>

              <CardContent className="pt-5">
                <form onSubmit={handleSubmit(handleGenerate)} className="space-y-4" noValidate>
                  <div className="space-y-1.5">
                    <label htmlFor="goalPrompt" className="text-sm font-medium text-foreground">
                      Learning or career goal
                    </label>
                    <Textarea
                      id="goalPrompt"
                      placeholder='e.g., "Become a job-ready React developer in 90 days"'
                      className="min-h-20"
                      {...register("goalPrompt")}
                    />
                    {errors.goalPrompt ? (
                      <p className="text-xs text-destructive">{errors.goalPrompt.message}</p>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="skillLevel"
                        className="text-xs font-medium text-muted-foreground"
                      >
                        Skill level
                      </label>
                      <select
                        id="skillLevel"
                        {...register("skillLevel")}
                        className="flex h-11 w-full rounded-[12px] border border-input bg-card px-3 text-sm text-foreground focus-visible:border-primary focus-visible:outline-none"
                      >
                        <option value="beginner">Beginner</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="advanced">Advanced</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="dailyMinutesAvailable"
                        className="text-xs font-medium text-muted-foreground"
                      >
                        Daily minutes
                      </label>
                      <Input
                        id="dailyMinutesAvailable"
                        type="number"
                        min={15}
                        max={480}
                        {...register("dailyMinutesAvailable", { valueAsNumber: true })}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="learningStyle"
                        className="text-xs font-medium text-muted-foreground"
                      >
                        Learning style
                      </label>
                      <select
                        id="learningStyle"
                        {...register("learningStyle")}
                        className="flex h-11 w-full rounded-[12px] border border-input bg-card px-3 text-sm text-foreground focus-visible:border-primary focus-visible:outline-none"
                      >
                        <option value="hands_on">Hands-on</option>
                        <option value="reading">Reading</option>
                        <option value="video">Video</option>
                        <option value="mixed">Mixed</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="targetDate"
                        className="text-xs font-medium text-muted-foreground"
                      >
                        Target date
                      </label>
                      <Input id="targetDate" type="date" {...register("targetDate")} />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>Destination:</span>
                      <select
                        aria-label="Destination goal"
                        value={attachGoalId}
                        onChange={(e) => setAttachGoalId(e.target.value)}
                        className="h-9 rounded-[10px] border border-border bg-card px-3 text-xs text-foreground focus-visible:border-primary focus-visible:outline-none"
                      >
                        <option value="">Create as new goal</option>
                        {goals.map((g) => (
                          <option key={g.id} value={g.id}>
                            Attach to: {g.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <PrimaryButton type="submit" disabled={generating}>
                      {generating ? (
                        <>
                          <Loader2 className="size-4 animate-spin" />
                          {generationLabel}
                        </>
                      ) : (
                        <>
                          <Sparkles className="size-4" />
                          Generate Roadmap
                        </>
                      )}
                    </PrimaryButton>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Draft Review Mode (Step-by-step Phase Focus) */}
      {draftRoadmap && activeDraftPhase ? (
        <Card className="border-primary/40">
          <CardHeader className="border-b border-border bg-elevated/35">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="progress">Draft Ready for Review</Badge>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {draftRoadmap.totalEstimatedDays} days · {draftRoadmap.recommendedDailyMinutes}{" "}
                    min/day · {draftRoadmap.phases.length} phases
                  </span>
                </div>
                <Input
                  value={draftRoadmap.goalTitle}
                  onChange={(e) => updateDraftGoalTitle(e.target.value)}
                  aria-label="Edit goal title before saving"
                  className="font-heading text-base font-semibold"
                />
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {draftRoadmap.summary}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <SecondaryButton onClick={() => setDraftRoadmap(null)} disabled={saving}>
                  Discard
                </SecondaryButton>
                <PrimaryButton onClick={handleSaveRoadmap} disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="size-4" />
                      Save Roadmap
                    </>
                  )}
                </PrimaryButton>
              </div>
            </div>

            {/* Phase Stepper Pills */}
            <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
              {draftRoadmap.phases.map((phase, idx) => {
                const active = idx === safeDraftPhaseIdx;
                return (
                  <button
                    key={`${phase.title}-${idx}`}
                    type="button"
                    onClick={() => setDraftPhaseIdx(idx)}
                    className={cn(
                      "flex shrink-0 cursor-pointer items-center gap-2 rounded-[12px] border px-3.5 py-2 text-left text-xs transition-all duration-150",
                      active
                        ? "border-primary bg-primary text-primary-foreground shadow-xs"
                        : "border-border bg-card text-foreground hover:border-primary/40 hover:bg-elevated",
                    )}
                  >
                    <span className="font-heading font-semibold tabular-nums">Phase {idx + 1}</span>
                    <span className={cn("max-w-36 truncate", !active && "text-muted-foreground")}>
                      {phase.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardHeader>

          <CardContent className="space-y-5 pt-6">
            <div className="flex flex-col gap-3 rounded-[16px] border border-border bg-background/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Layers className="size-4 text-primary" />
                  <h3 className="font-heading text-base font-semibold text-foreground">
                    Phase {safeDraftPhaseIdx + 1}: {activeDraftPhase.title}
                  </h3>
                </div>
                <p className="text-sm text-muted-foreground">{activeDraftPhase.description}</p>
              </div>
              <Badge variant="neutral" className="self-start tabular-nums sm:self-center">
                <Clock className="size-3" />
                {activeDraftPhase.estimatedDays} days
              </Badge>
            </div>

            {activeDraftPhase.learningObjectives.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {activeDraftPhase.learningObjectives.map((obj) => (
                  <Badge key={obj} variant="outline" className="font-normal">
                    {obj}
                  </Badge>
                ))}
              </div>
            ) : null}

            <div className="space-y-3">
              {activeDraftPhase.milestones.map((ms, msIdx) => {
                const msKey = `draft-${safeDraftPhaseIdx}-${msIdx}`;
                const isExpanded = expandedMilestoneIds[msKey] ?? msIdx === 0;

                return (
                  <div
                    key={msKey}
                    className="overflow-hidden rounded-[16px] border border-border bg-card"
                  >
                    <button
                      type="button"
                      onClick={() => toggleMilestoneExpand(msKey)}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-elevated/50"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {isExpanded ? (
                          <ChevronDown className="size-4 shrink-0 text-primary" />
                        ) : (
                          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-heading text-sm font-semibold text-foreground">
                            Week {ms.weekNumber}: {ms.title}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {ms.completionCriteria}
                          </p>
                        </div>
                      </div>
                      <Badge variant="neutral" className="shrink-0 tabular-nums">
                        {ms.tasks.length} tasks
                      </Badge>
                    </button>

                    {isExpanded ? (
                      <div className="space-y-2 border-t border-border/70 bg-background/40 px-4 py-3">
                        {ms.tasks.map((task, taskIdx) => {
                          const xpPreview = calculateTaskXpReward(
                            task.priority,
                            task.estimatedMinutes,
                            task.difficulty,
                            task.subtasks.length,
                          );

                          return (
                            <div
                              key={`${task.title}-${taskIdx}`}
                              className="space-y-2 rounded-[12px] border border-border bg-card px-3.5 py-2.5"
                            >
                              <div className="flex items-center justify-between gap-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setInspectedTask({
                                      title: task.title,
                                      description: task.description,
                                      estimatedMinutes: task.estimatedMinutes,
                                      priority: task.priority,
                                      difficulty: task.difficulty,
                                      xpReward: xpPreview,
                                      subtasks: task.subtasks.map((title, idx) => ({
                                        id: `draft-st-${idx}`,
                                        title,
                                        completed: false,
                                      })),
                                      resources: task.resources,
                                      phaseTitle: activeDraftPhase.title,
                                      milestoneTitle: ms.title,
                                    })
                                  }
                                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                                >
                                  <Info className="size-3.5 shrink-0 text-muted-foreground" />
                                  <span className="truncate text-sm font-medium text-foreground">
                                    {task.title}
                                  </span>
                                </button>

                                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                                  <Badge variant={getBadgeVariantForDifficulty(task.difficulty)}>
                                    {task.difficulty}
                                  </Badge>
                                  <Badge variant="highlight" className="tabular-nums">
                                    +{xpPreview} XP
                                  </Badge>
                                  <Badge variant="neutral" className="tabular-nums">
                                    {task.estimatedMinutes}m
                                  </Badge>
                                  {ms.tasks.length > 1 ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        removeDraftTask(safeDraftPhaseIdx, msIdx, taskIdx)
                                      }
                                      aria-label={`Remove ${task.title}`}
                                      className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                                    >
                                      <Trash2 className="size-3.5" />
                                    </button>
                                  ) : null}
                                </div>
                              </div>

                              {task.subtasks.length > 0 ? (
                                <ul className="space-y-1 border-t border-border/60 pt-2 pl-6 text-xs text-muted-foreground">
                                  {task.subtasks.map((sub, subIdx) => (
                                    <li key={`${sub}-${subIdx}`} className="list-disc">
                                      {sub}
                                    </li>
                                  ))}
                                </ul>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Saved Roadmap View */}
      {selectedRoadmap ? (
        <div className="space-y-5">
          <RoadmapCard
            roadmap={{
              id: selectedRoadmap.goal.id,
              title: selectedRoadmap.goal.title,
              phaseCount: savedPhases.length,
              milestoneCount: savedMilestones.length,
              completedMilestones: completedMilestonesCount,
              totalEstimatedDays: totalEstimatedDays > 0 ? totalEstimatedDays : undefined,
            }}
            action={
              <Link
                href={`/tasks?goalId=${selectedRoadmap.goal.id}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Open Tasks
              </Link>
            }
          />

          {savedPhases.length === 0 || !activeSavedPhase ? (
            <EmptyState
              icon={<Map className="size-5" />}
              title="No roadmap saved for this goal yet"
              description="Use the AI generator above to create focused phases, milestones, and daily steps."
              action={
                <PrimaryButton
                  onClick={() => {
                    setValue("goalPrompt", selectedRoadmap.goal.title);
                    setAttachGoalId(selectedRoadmap.goal.id);
                    setGeneratorOpen(true);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  <Sparkles className="size-4" />
                  Generate Plan for This Goal
                </PrimaryButton>
              }
            />
          ) : (
            <div className="space-y-4">
              {/* Phase Switcher Pills */}
              <div className="flex gap-2 overflow-x-auto pb-1">
                {savedPhases.map((phase, idx) => {
                  const pMilestones = savedMilestones.filter((m) => m.phaseId === phase.id);
                  const pDone = pMilestones.filter((m) => m.isCompleted).length;
                  const active = idx === safeSavedPhaseIdx;

                  return (
                    <button
                      key={phase.id}
                      type="button"
                      onClick={() => setSavedPhaseIdx(idx)}
                      className={cn(
                        "flex shrink-0 cursor-pointer items-center gap-2 rounded-[12px] border px-3.5 py-2 text-xs transition-all duration-150",
                        active
                          ? "border-primary bg-primary text-primary-foreground shadow-xs"
                          : "border-border bg-card text-foreground hover:border-primary/40 hover:bg-elevated",
                      )}
                    >
                      <span className="font-heading font-semibold tabular-nums">
                        Phase {idx + 1}
                      </span>
                      <span className={cn("max-w-36 truncate", !active && "text-muted-foreground")}>
                        {phase.title}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[10px] font-medium tabular-nums",
                          active ? "bg-white/20 text-white" : "bg-elevated text-muted-foreground",
                        )}
                      >
                        {pDone}/{pMilestones.length}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Saved Phase Card */}
              <Card>
                <CardHeader className="border-b border-border/70 pb-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Layers className="size-4 text-primary" />
                        <CardTitle>{activeSavedPhase.title}</CardTitle>
                      </div>
                      {activeSavedPhase.description ? (
                        <CardDescription>{activeSavedPhase.description}</CardDescription>
                      ) : null}
                    </div>
                    <Badge variant="neutral" className="tabular-nums">
                      <Clock className="size-3" />
                      {activeSavedPhase.estimatedDays} days
                    </Badge>
                  </div>

                  {activeSavedPhase.learningObjectives.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 pt-2">
                      {activeSavedPhase.learningObjectives.map((obj) => (
                        <Badge key={obj} variant="outline" className="font-normal">
                          {obj}
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                </CardHeader>

                <CardContent className="space-y-3 pt-5">
                  {savedMilestones
                    .filter((m) => m.phaseId === activeSavedPhase.id)
                    .map((ms, msIndex) => {
                      const msTasks = savedTasks.filter((t) => t.milestoneId === ms.id);
                      const doneCount = msTasks.filter((t) => t.status === "completed").length;
                      const defaultExpanded = msIndex === 0;
                      const isExpanded = expandedMilestoneIds[ms.id] ?? defaultExpanded;
                      const pct =
                        msTasks.length > 0
                          ? Math.round((doneCount / msTasks.length) * 100)
                          : ms.isCompleted
                            ? 100
                            : 0;

                      return (
                        <div
                          key={ms.id}
                          className="overflow-hidden rounded-[14px] border border-border bg-background/60"
                        >
                          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                            <button
                              type="button"
                              onClick={() => toggleMilestoneExpand(ms.id, defaultExpanded)}
                              className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5 text-left"
                            >
                              {isExpanded ? (
                                <ChevronDown className="mt-0.5 size-4 shrink-0 text-primary" />
                              ) : (
                                <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                              )}
                              <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="flex items-center gap-2">
                                  <Flag
                                    className={cn(
                                      "size-3.5 shrink-0",
                                      ms.isCompleted ? "text-success" : "text-primary",
                                    )}
                                  />
                                  <p
                                    className={cn(
                                      "truncate font-heading text-sm font-semibold",
                                      ms.isCompleted
                                        ? "text-muted-foreground line-through"
                                        : "text-foreground",
                                    )}
                                  >
                                    {ms.title}
                                  </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground tabular-nums">
                                  <span>
                                    {doneCount}/{msTasks.length} tasks done
                                  </span>
                                  {ms.targetDate ? <span>Target {ms.targetDate}</span> : null}
                                </div>
                                <ProgressBar value={pct} tone="mint" className="h-1.5 max-w-xs" />
                              </div>
                            </button>

                            <Button
                              variant={ms.isCompleted ? "outline" : "secondary"}
                              size="sm"
                              onClick={() => handleToggleMilestone(ms.id, !ms.isCompleted)}
                              className="shrink-0 self-end sm:self-center"
                            >
                              {ms.isCompleted ? (
                                <>
                                  <CheckCircle2 className="size-3.5 text-success" />
                                  Completed
                                </>
                              ) : (
                                <>
                                  <Check className="size-3.5" />
                                  Mark Complete
                                </>
                              )}
                            </Button>
                          </div>

                          {isExpanded && msTasks.length > 0 ? (
                            <div className="space-y-2 border-t border-border/70 bg-card px-4 py-3">
                              {msTasks.map((task: Task) => {
                                const isTaskDone = task.status === "completed";
                                const subDone = task.subtasks.filter((s) => s.completed).length;

                                return (
                                  <div
                                    key={task.id}
                                    className="rounded-[12px] border border-border bg-background/60"
                                  >
                                    <div className="flex items-center justify-between gap-3 px-3 py-2.5">
                                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                        <button
                                          type="button"
                                          onClick={() => handleToggleSavedTask(task)}
                                          aria-label={
                                            isTaskDone
                                              ? `Mark "${task.title}" incomplete`
                                              : `Complete "${task.title}"`
                                          }
                                          className={cn(
                                            "flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all duration-150 active:scale-75",
                                            isTaskDone
                                              ? "border-primary bg-primary text-primary-foreground"
                                              : "border-input bg-card hover:border-primary",
                                          )}
                                        >
                                          {isTaskDone ? (
                                            <Check className="size-3 stroke-[2.5]" />
                                          ) : null}
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() =>
                                            setInspectedTask({
                                              taskId: task.id,
                                              title: task.title,
                                              description:
                                                task.description ?? "No description added.",
                                              estimatedMinutes: task.estimatedMinutes ?? 30,
                                              priority: task.priority,
                                              difficulty: task.difficulty,
                                              xpReward: task.xpReward,
                                              subtasks: task.subtasks,
                                              resources: [],
                                              phaseTitle: activeSavedPhase.title,
                                              milestoneTitle: ms.title,
                                            })
                                          }
                                          className="min-w-0 flex-1 cursor-pointer text-left"
                                        >
                                          <p
                                            className={cn(
                                              "truncate text-xs font-medium",
                                              isTaskDone
                                                ? "text-muted-foreground line-through"
                                                : "text-foreground",
                                            )}
                                          >
                                            {task.title}
                                          </p>
                                          {task.subtasks.length > 0 ? (
                                            <p className="text-[11px] text-muted-foreground tabular-nums">
                                              {subDone}/{task.subtasks.length} subtasks
                                            </p>
                                          ) : null}
                                        </button>
                                      </div>

                                      <div className="flex shrink-0 items-center gap-1.5">
                                        <Badge
                                          variant={getBadgeVariantForDifficulty(task.difficulty)}
                                        >
                                          {task.difficulty}
                                        </Badge>
                                        <Badge variant="highlight" className="tabular-nums">
                                          +{task.xpReward} XP
                                        </Badge>
                                        {task.estimatedMinutes ? (
                                          <span className="text-[11px] text-muted-foreground tabular-nums">
                                            {task.estimatedMinutes}m
                                          </span>
                                        ) : null}
                                      </div>
                                    </div>

                                    {task.subtasks.length > 0 ? (
                                      <div className="space-y-1.5 border-t border-border/60 px-3 py-2 pl-10">
                                        {task.subtasks.map((st) => (
                                          <button
                                            key={st.id}
                                            type="button"
                                            onClick={() => handleToggleSavedSubtask(task.id, st.id)}
                                            className="flex w-full cursor-pointer items-center gap-2 text-left text-xs"
                                          >
                                            <span
                                              className={cn(
                                                "flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors",
                                                st.completed
                                                  ? "border-primary bg-primary text-primary-foreground"
                                                  : "border-input bg-card",
                                              )}
                                            >
                                              {st.completed ? (
                                                <Check className="size-2.5 stroke-[2.5]" />
                                              ) : null}
                                            </span>
                                            <span
                                              className={cn(
                                                st.completed
                                                  ? "text-muted-foreground line-through"
                                                  : "text-foreground",
                                              )}
                                            >
                                              {st.title}
                                            </span>
                                          </button>
                                        ))}
                                      </div>
                                    ) : null}
                                  </div>
                                );
                              })}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      ) : null}

      {/* Clean Task Details & Resources Modal */}
      <Modal
        open={Boolean(inspectedTask)}
        onClose={() => setInspectedTask(null)}
        title={inspectedTask?.title}
        description={
          inspectedTask
            ? `${inspectedTask.phaseTitle} · ${inspectedTask.milestoneTitle}`
            : undefined
        }
      >
        {inspectedTask ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="neutral" className="tabular-nums">
                <Clock className="size-3" />
                {inspectedTask.estimatedMinutes} min
              </Badge>
              <Badge variant={getBadgeVariantForDifficulty(inspectedTask.difficulty)}>
                {inspectedTask.difficulty} difficulty
              </Badge>
              <Badge variant="highlight" className="tabular-nums">
                +{inspectedTask.xpReward} XP
              </Badge>
              <Badge variant={getBadgeVariantForPriority(inspectedTask.priority)}>
                {inspectedTask.priority} priority
              </Badge>
            </div>
            <p className="text-sm leading-relaxed text-foreground">{inspectedTask.description}</p>
            {inspectedTask.subtasks.length > 0 ? (
              <div className="space-y-2 rounded-[12px] border border-border bg-elevated/50 p-3.5">
                <p className="text-xs font-semibold text-foreground">
                  Subtasks ({inspectedTask.subtasks.filter((s) => s.completed).length}/
                  {inspectedTask.subtasks.length})
                </p>
                <div className="space-y-1.5">
                  {inspectedTask.subtasks.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      disabled={!inspectedTask.taskId}
                      onClick={() => {
                        if (inspectedTask.taskId) {
                          void handleToggleSavedSubtask(inspectedTask.taskId, st.id);
                        }
                      }}
                      className={cn(
                        "flex w-full items-center gap-2 text-left text-xs",
                        inspectedTask.taskId ? "cursor-pointer" : "cursor-default",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-4 shrink-0 items-center justify-center rounded-[4px] border",
                          st.completed
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-input bg-card",
                        )}
                      >
                        {st.completed ? <Check className="size-2.5 stroke-[2.5]" /> : null}
                      </span>
                      <span
                        className={cn(
                          st.completed ? "text-muted-foreground line-through" : "text-foreground",
                        )}
                      >
                        {st.title}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            {inspectedTask.resources.length > 0 ? (
              <div className="rounded-[12px] border border-border bg-elevated/60 p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <BookOpen className="size-3.5 text-primary" />
                  Recommended Resources
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-muted-foreground">
                  {inspectedTask.resources.map((res) => (
                    <li key={res}>{res}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </PageTransition>
  );
}
