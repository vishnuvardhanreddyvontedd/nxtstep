"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { getPriorityBadgeTone } from "@nxtstep/design-tokens";
import {
  filterAndSortTasks,
  getOverdueIncompleteTasks,
  isDatePastDue,
  toIsoDate,
  type Goal,
  type PriorityLevel,
  type Task,
  type TaskDifficulty,
  type TaskScheduleFilter,
  type TaskStatus,
} from "@nxtstep/shared";
import { createTaskSchema, type CreateTaskInput } from "@nxtstep/validation";
import {
  CalendarClock,
  Check,
  CheckCircle2,
  Edit3,
  History,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useForm } from "react-hook-form";
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  PageTransition,
  PrimaryButton,
  SearchInput,
  SecondaryButton,
  SectionHeader,
  StatCard,
  SuccessBanner,
  Textarea,
} from "@/components/design-system";
import { toggleDashboardSubtaskAction } from "@/lib/actions/dashboard-tasks";
import {
  createTaskAction,
  deleteTaskAction,
  rolloverTasksAction,
  updateTaskAction,
} from "@/lib/actions/tasks";
import type { EnrichedCompletionHistory } from "@/lib/data/tasks";
import { cn } from "@/lib/utils";

interface TasksWorkspaceProps {
  initialTasks: Task[];
  goals: Goal[];
  initialHistory: EnrichedCompletionHistory[];
  initialGoalId: string | null;
}

const STATUS_OPTIONS: { value: "all" | TaskStatus; label: string }[] = [
  { value: "all", label: "All" },
  { value: "todo", label: "To Do" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "skipped", label: "Skipped" },
];

function priorityBadgeVariant(priority: PriorityLevel) {
  const tone = getPriorityBadgeTone(priority);
  return tone === "error"
    ? "error"
    : tone === "warning"
      ? "warning"
      : tone === "neutral"
        ? "neutral"
        : "default";
}

function difficultyBadgeVariant(difficulty: TaskDifficulty) {
  switch (difficulty) {
    case "expert":
      return "highlight" as const;
    case "hard":
      return "warning" as const;
    case "medium":
      return "progress" as const;
    case "easy":
    default:
      return "neutral" as const;
  }
}

export function TasksWorkspace({
  initialTasks,
  goals,
  initialHistory,
  initialGoalId,
}: TasksWorkspaceProps) {
  const router = useRouter();
  const todayIso = React.useMemo(() => toIsoDate(), []);

  const [pendingTaskCounts, setPendingTaskCounts] = React.useState<Record<string, number>>({});
  const taskQueuesRef = React.useRef<Record<string, Promise<void>>>({});
  const [tasks, setTasks] = React.useState<Task[]>(initialTasks);
  const [prevInitialTasks, setPrevInitialTasks] = React.useState<Task[]>(initialTasks);
  if (initialTasks !== prevInitialTasks) {
    setPrevInitialTasks(initialTasks);
    setTasks((prevLocal) => {
      const localMap = new Map(prevLocal.map((t) => [t.id, t]));
      return initialTasks.map((serverTask) =>
        (pendingTaskCounts[serverTask.id] ?? 0) > 0
          ? (localMap.get(serverTask.id) ?? serverTask)
          : serverTask,
      );
    });
  }
  const [history] = React.useState<EnrichedCompletionHistory[]>(initialHistory);

  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"all" | TaskStatus>("all");
  const [priorityFilter, setPriorityFilter] = React.useState<"all" | PriorityLevel>("all");
  const [goalFilter, setGoalFilter] = React.useState<string>(initialGoalId ?? "");
  const [scheduleFilter, setScheduleFilter] = React.useState<TaskScheduleFilter>("all");

  const [modalMode, setModalMode] = React.useState<"closed" | "create" | "edit">("closed");
  const [editingTask, setEditingTask] = React.useState<Task | null>(null);
  const [editStatus, setEditStatus] = React.useState<TaskStatus>("todo");

  const [historyModalOpen, setHistoryModalOpen] = React.useState(false);
  const [rolloverModalOpen, setRolloverModalOpen] = React.useState(false);
  const [selectedRolloverIds, setSelectedRolloverIds] = React.useState<string[]>([]);
  const [rolloverTargetDate, setRolloverTargetDate] = React.useState<string>(todayIso);
  const [rollingOver, setRollingOver] = React.useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const [busyTaskId, setBusyTaskId] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateTaskInput>({
    resolver: zodResolver(createTaskSchema) as never,
    defaultValues: {
      title: "",
      description: "",
      goalId: initialGoalId ?? null,
      priority: "medium",
      difficulty: "medium",
      dueDate: todayIso,
      estimatedMinutes: 30,
    },
  });

  const goalTitleMap = React.useMemo(() => new Map(goals.map((g) => [g.id, g.title])), [goals]);

  const overdueTasks = React.useMemo(
    () => getOverdueIncompleteTasks(tasks, todayIso),
    [tasks, todayIso],
  );

  const filteredTasks = React.useMemo(
    () =>
      filterAndSortTasks(
        tasks,
        {
          search,
          status: statusFilter,
          priority: priorityFilter,
          goalId: goalFilter || undefined,
          schedule: scheduleFilter,
        },
        todayIso,
      ),
    [tasks, search, statusFilter, priorityFilter, goalFilter, scheduleFilter, todayIso],
  );

  const completedCount = tasks.filter((t) => t.status === "completed").length;
  const openCount = tasks.filter((t) => t.status === "todo" || t.status === "in_progress").length;

  const openCreateModal = () => {
    setErrorMsg(null);
    setEditingTask(null);
    reset({
      title: "",
      description: "",
      goalId: goalFilter || null,
      priority: "medium",
      difficulty: "medium",
      dueDate: todayIso,
      estimatedMinutes: 30,
    });
    setModalMode("create");
  };

  const openEditModal = (task: Task) => {
    setErrorMsg(null);
    setEditingTask(task);
    setEditStatus(task.status);
    reset({
      title: task.title,
      description: task.description ?? "",
      goalId: task.goalId ?? null,
      priority: task.priority,
      difficulty: task.difficulty,
      dueDate: task.dueDate ?? "",
      estimatedMinutes: task.estimatedMinutes ?? 30,
    });
    setModalMode("edit");
  };

  const closeModal = () => {
    setModalMode("closed");
    setEditingTask(null);
  };

  const onSubmitTask = async (values: CreateTaskInput) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (modalMode === "edit" && editingTask) {
      const res = await updateTaskAction(editingTask.id, {
        title: values.title,
        description: values.description?.trim() ? values.description.trim() : null,
        priority: values.priority,
        difficulty: values.difficulty,
        dueDate: values.dueDate?.trim() ? values.dueDate.trim() : null,
        estimatedMinutes: values.estimatedMinutes ?? null,
        status: editStatus,
      });

      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }

      setTasks((prev) => prev.map((t) => (t.id === res.data.id ? res.data : t)));
      setSuccessMsg("Task updated.");
      closeModal();
      router.refresh();
      return;
    }

    const res = await createTaskAction({
      title: values.title,
      description: values.description?.trim() ? values.description.trim() : null,
      goalId: values.goalId?.trim() ? values.goalId.trim() : null,
      priority: values.priority,
      difficulty: values.difficulty,
      dueDate: values.dueDate?.trim() ? values.dueDate.trim() : null,
      estimatedMinutes: values.estimatedMinutes ?? null,
    });

    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }

    setTasks((prev) => [res.data, ...prev]);
    setSuccessMsg("Task created.");
    closeModal();
    router.refresh();
  };

  const enqueueTaskSync = (
    task: Task,
    optimisticTask: Task,
    runAction: () => Promise<{ ok: true; data: Task } | { ok: false; error: string }>,
    onSuccessMsg?: (updated: Task) => string | null,
  ) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setTasks((prev) => prev.map((t) => (t.id === task.id ? optimisticTask : t)));
    setPendingTaskCounts((prev) => ({ ...prev, [task.id]: (prev[task.id] ?? 0) + 1 }));

    const prevChain = taskQueuesRef.current[task.id] ?? Promise.resolve();
    taskQueuesRef.current[task.id] = prevChain.then(async () => {
      const res = await runAction();
      let isLastPending = false;
      setPendingTaskCounts((prev) => {
        const nextCount = Math.max(0, (prev[task.id] ?? 1) - 1);
        isLastPending = nextCount === 0;
        if (nextCount === 0) {
          const next = { ...prev };
          delete next[task.id];
          return next;
        }
        return { ...prev, [task.id]: nextCount };
      });

      if (!res.ok) {
        if (isLastPending) {
          setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
        }
        setErrorMsg(res.error);
        return;
      }

      if (isLastPending) {
        setTasks((prev) => prev.map((t) => (t.id === res.data.id ? res.data : t)));
        const msg = onSuccessMsg?.(res.data);
        if (msg) setSuccessMsg(msg);
        React.startTransition(() => {
          router.refresh();
        });
      }
    });
  };

  const handleToggleComplete = (task: Task) => {
    const nextStatus: TaskStatus = task.status === "completed" ? "todo" : "completed";
    const nowIso = new Date().toISOString();
    const optimisticTask: Task = {
      ...task,
      status: nextStatus,
      completedAt: nextStatus === "completed" ? nowIso : null,
      updatedAt: nowIso,
    };

    enqueueTaskSync(
      task,
      optimisticTask,
      () => updateTaskAction(task.id, { status: nextStatus }),
      (updated) =>
        updated.status === "completed"
          ? `Completed "${updated.title}" (+${updated.xpReward} XP).`
          : null,
    );
  };

  const handleToggleSubtask = (task: Task, subtaskId: string) => {
    const nextSubtasks = task.subtasks.map((st) =>
      st.id === subtaskId ? { ...st, completed: !st.completed } : st,
    );
    const allSubtasksDone = nextSubtasks.length > 0 && nextSubtasks.every((st) => st.completed);
    const nextStatus: TaskStatus = allSubtasksDone
      ? "completed"
      : task.status === "completed" || nextSubtasks.some((st) => st.completed)
        ? "in_progress"
        : task.status;
    const nowIso = new Date().toISOString();

    const optimisticTask: Task = {
      ...task,
      subtasks: nextSubtasks,
      status: nextStatus,
      completedAt: nextStatus === "completed" ? (task.completedAt ?? nowIso) : null,
      updatedAt: nowIso,
    };

    enqueueTaskSync(
      task,
      optimisticTask,
      () => toggleDashboardSubtaskAction(task.id, subtaskId),
      (updated) =>
        task.status !== "completed" && updated.status === "completed"
          ? `Completed all steps for "${updated.title}" (+${updated.xpReward} XP).`
          : null,
    );
  };

  const handleStatusChange = (task: Task, status: TaskStatus) => {
    const nowIso = new Date().toISOString();
    const optimisticTask: Task = {
      ...task,
      status,
      completedAt: status === "completed" ? (task.completedAt ?? nowIso) : null,
      updatedAt: nowIso,
    };

    enqueueTaskSync(task, optimisticTask, () => updateTaskAction(task.id, { status }));
  };

  const handleDelete = async (taskId: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusyTaskId(taskId);

    const res = await deleteTaskAction(taskId);
    setBusyTaskId(null);
    setConfirmDeleteId(null);

    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }

    setTasks((prev) => prev.filter((t) => t.id !== res.data.id));
    setSuccessMsg("Task deleted.");
    router.refresh();
  };

  const openRolloverConfirmation = () => {
    setErrorMsg(null);
    setSelectedRolloverIds(overdueTasks.map((t) => t.id));
    setRolloverTargetDate(todayIso);
    setRolloverModalOpen(true);
  };

  const toggleRolloverId = (taskId: string) => {
    setSelectedRolloverIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId],
    );
  };

  const handleConfirmRollover = async () => {
    if (selectedRolloverIds.length === 0) return;
    setErrorMsg(null);
    setRollingOver(true);

    const res = await rolloverTasksAction({
      taskIds: selectedRolloverIds,
      newDueDate: rolloverTargetDate,
    });

    setRollingOver(false);

    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }

    const updatedMap = new Map(res.data.map((t) => [t.id, t]));
    setTasks((prev) => prev.map((t) => updatedMap.get(t.id) ?? t));
    setRolloverModalOpen(false);
    setSuccessMsg(`Rolled over ${res.data.length} task(s) to ${rolloverTargetDate}.`);
    router.refresh();
  };

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6">
      <SectionHeader
        eyebrow="Daily Execution"
        title="Tasks"
        description="Search, prioritize, complete, and explicitly roll over unfinished tasks."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <SecondaryButton size="sm" onClick={() => setHistoryModalOpen(true)}>
              <History className="size-4" />
              History ({history.length})
            </SecondaryButton>
            <PrimaryButton onClick={openCreateModal}>
              <Plus className="size-4" />
              Add Task
            </PrimaryButton>
          </div>
        }
      />

      {/* Compact Stats Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Open Tasks" value={openCount} hint="To do or in progress" />
        <StatCard
          label="Completed"
          value={completedCount}
          hint="Tracked in completion history"
          tone="progress"
        />
        <StatCard
          label="Overdue"
          value={overdueTasks.length}
          hint={overdueTasks.length > 0 ? "Ready for rollover review" : "All caught up"}
          tone={overdueTasks.length > 0 ? "highlight" : "default"}
        />
      </div>

      {/* Explicit Rollover Banner */}
      {overdueTasks.length > 0 ? (
        <div className="flex flex-col gap-3 rounded-[18px] border border-highlight bg-highlight/25 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <CalendarClock className="mt-0.5 size-5 shrink-0 text-foreground" />
            <div>
              <p className="font-heading text-sm font-semibold text-foreground">
                {overdueTasks.length} incomplete{" "}
                {overdueTasks.length === 1 ? "task is" : "tasks are"} past due
              </p>
              <p className="text-xs text-muted-foreground">
                Review overdue items and confirm whether to roll them over to today.
              </p>
            </div>
          </div>
          <Button variant="default" size="sm" onClick={openRolloverConfirmation}>
            <RotateCcw className="size-3.5" />
            Review &amp; Roll Over
          </Button>
        </div>
      ) : null}

      {errorMsg ? <ErrorState message={errorMsg} /> : null}
      {successMsg ? <SuccessBanner message={successMsg} /> : null}

      {/* Search & Multi-Facet Filter Bar */}
      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            <SearchInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch("")}
              placeholder="Search task titles or notes..."
              className="md:col-span-2"
            />

            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as "all" | PriorityLevel)}
              className="h-11 rounded-[12px] border border-input bg-card px-3 text-sm text-foreground focus-visible:border-primary focus-visible:outline-none"
            >
              <option value="all">All Priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              aria-label="Filter by due schedule"
              value={scheduleFilter}
              onChange={(e) => setScheduleFilter(e.target.value as TaskScheduleFilter)}
              className="h-11 rounded-[12px] border border-input bg-card px-3 text-sm text-foreground focus-visible:border-primary focus-visible:outline-none"
            >
              <option value="all">All Dates</option>
              <option value="overdue">Overdue</option>
              <option value="today">Due Today</option>
              <option value="upcoming">Upcoming</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by task status">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === opt.value}
                  onClick={() => setStatusFilter(opt.value)}
                  className={cn(
                    "cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                    statusFilter === opt.value
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {goals.length > 0 ? (
              <select
                aria-label="Filter by goal"
                value={goalFilter}
                onChange={(e) => setGoalFilter(e.target.value)}
                className="h-9 rounded-[10px] border border-border bg-background px-3 text-xs text-foreground focus-visible:border-primary focus-visible:outline-none"
              >
                <option value="">All Goals</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* Tasks List */}
      {filteredTasks.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="size-5" />}
          title="No matching tasks"
          description="Adjust your search/filters or add a new task to get started."
          action={
            <PrimaryButton onClick={openCreateModal}>
              <Plus className="size-4" />
              Add Task
            </PrimaryButton>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filteredTasks.map((task) => {
            const isDone = task.status === "completed";
            const isBusy = busyTaskId === task.id;
            const isOverdue =
              task.status !== "completed" &&
              task.status !== "skipped" &&
              isDatePastDue(task.dueDate, todayIso);
            const isConfirmingDelete = confirmDeleteId === task.id;
            const linkedGoalTitle = task.goalId ? goalTitleMap.get(task.goalId) : null;

            return (
              <div
                key={task.id}
                className={cn(
                  "flex flex-col gap-3 rounded-[16px] border border-border bg-card p-4 transition-colors sm:flex-row sm:items-center sm:justify-between",
                  isDone && "bg-elevated/55",
                )}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleComplete(task)}
                    aria-label={
                      isDone ? `Mark "${task.title}" incomplete` : `Complete "${task.title}"`
                    }
                    className={cn(
                      "mt-0.5 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors",
                      isDone
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-input bg-background hover:border-primary",
                    )}
                  >
                    {isBusy ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : isDone ? (
                      <Check className="size-3.5 stroke-[2.5]" />
                    ) : null}
                  </button>

                  <div className="min-w-0 flex-1 space-y-1">
                    <p
                      className={cn(
                        "text-sm font-medium",
                        isDone ? "text-muted-foreground line-through" : "text-foreground",
                      )}
                    >
                      {task.title}
                    </p>
                    {task.description ? (
                      <p className="line-clamp-1 text-xs text-muted-foreground">
                        {task.description}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {task.dueDate ? (
                        <Badge
                          variant={
                            isOverdue ? "error" : task.dueDate === todayIso ? "progress" : "neutral"
                          }
                          className="tabular-nums"
                        >
                          {isOverdue ? `Overdue · ${task.dueDate}` : task.dueDate}
                        </Badge>
                      ) : null}
                      {linkedGoalTitle ? (
                        <Badge variant="outline" className="max-w-44 truncate font-normal">
                          {linkedGoalTitle}
                        </Badge>
                      ) : null}
                      {task.rolledOverCount > 0 ? (
                        <Badge variant="highlight" className="tabular-nums">
                          Rolled x{task.rolledOverCount}
                        </Badge>
                      ) : null}
                      {task.subtasks.length > 0 ? (
                        <Badge variant="neutral" className="tabular-nums">
                          {task.subtasks.filter((st) => st.completed).length}/{task.subtasks.length}{" "}
                          steps
                        </Badge>
                      ) : null}
                    </div>
                    {task.subtasks.length > 0 ? (
                      <div className="space-y-1.5 pt-2">
                        {task.subtasks.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleSubtask(task, st.id)}
                            aria-label={`Toggle subtask "${st.title}"`}
                            className="flex w-full cursor-pointer items-center gap-2 rounded-[8px] border border-border/70 bg-background/80 px-2.5 py-1.5 text-left text-xs transition-colors hover:border-primary/40"
                          >
                            <span
                              className={cn(
                                "flex size-4 shrink-0 items-center justify-center rounded-[4px] border",
                                st.completed
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-input bg-card",
                              )}
                            >
                              {st.completed ? <Check className="size-2.5 stroke-[3]" /> : null}
                            </span>
                            <span
                              className={cn(
                                "min-w-0 flex-1",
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
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  {task.estimatedMinutes ? (
                    <Badge variant="neutral" className="tabular-nums">
                      {task.estimatedMinutes}m
                    </Badge>
                  ) : null}
                  <Badge variant={difficultyBadgeVariant(task.difficulty)} className="capitalize">
                    {task.difficulty}
                  </Badge>
                  <Badge variant={priorityBadgeVariant(task.priority)}>{task.priority}</Badge>
                  <span className="text-xs font-medium text-muted-foreground tabular-nums">
                    +{task.xpReward} XP
                  </span>

                  <select
                    aria-label={`Change status for ${task.title}`}
                    value={task.status}
                    disabled={isBusy}
                    onChange={(e) => handleStatusChange(task, e.target.value as TaskStatus)}
                    className="h-8 rounded-[8px] border border-border bg-background px-2 text-xs text-foreground"
                  >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="skipped">Skipped</option>
                  </select>

                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => openEditModal(task)}
                    aria-label={`Edit ${task.title}`}
                  >
                    <Edit3 className="size-3.5" />
                  </Button>

                  {isConfirmingDelete ? (
                    <div className="flex items-center gap-1">
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleDelete(task.id)}
                      >
                        Confirm
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => setConfirmDeleteId(task.id)}
                      aria-label={`Delete ${task.title}`}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Task Modal */}
      <Modal
        open={modalMode !== "closed"}
        onClose={closeModal}
        title={modalMode === "edit" ? "Edit Task" : "Create New Task"}
        description="Updates sync immediately across your dashboard, goals, and mobile app."
      >
        <form onSubmit={handleSubmit(onSubmitTask)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="taskTitle" className="text-sm font-medium text-foreground">
              Task title
            </label>
            <Input
              id="taskTitle"
              placeholder="e.g., Write unit tests for goal reducer"
              {...register("title")}
            />
            {errors.title ? (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="taskDescription" className="text-sm font-medium text-foreground">
              Notes (optional)
            </label>
            <Textarea
              id="taskDescription"
              placeholder="Acceptance criteria, links, or reminders..."
              className="min-h-20"
              {...register("description")}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <label htmlFor="taskDifficulty" className="text-xs font-medium text-muted-foreground">
                Difficulty
              </label>
              <select
                id="taskDifficulty"
                {...register("difficulty")}
                className="flex h-11 w-full rounded-[12px] border border-input bg-card px-3 text-sm text-foreground"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
                <option value="expert">Expert</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="taskPriority" className="text-xs font-medium text-muted-foreground">
                Priority
              </label>
              <select
                id="taskPriority"
                {...register("priority")}
                className="flex h-11 w-full rounded-[12px] border border-input bg-card px-3 text-sm text-foreground"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="taskDueDate" className="text-xs font-medium text-muted-foreground">
                Due date
              </label>
              <Input id="taskDueDate" type="date" {...register("dueDate")} />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="taskMinutes" className="text-xs font-medium text-muted-foreground">
                Est. minutes
              </label>
              <Input
                id="taskMinutes"
                type="number"
                min={5}
                max={480}
                {...register("estimatedMinutes", { valueAsNumber: true })}
              />
            </div>
          </div>

          {modalMode === "create" && goals.length > 0 ? (
            <div className="space-y-1.5">
              <label htmlFor="taskGoal" className="text-xs font-medium text-muted-foreground">
                Link to goal (optional)
              </label>
              <select
                id="taskGoal"
                {...register("goalId")}
                className="flex h-11 w-full rounded-[12px] border border-input bg-card px-3 text-sm text-foreground"
              >
                <option value="">No linked goal</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {modalMode === "edit" ? (
            <div className="space-y-1.5">
              <label htmlFor="taskEditStatus" className="text-xs font-medium text-muted-foreground">
                Status
              </label>
              <select
                id="taskEditStatus"
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as TaskStatus)}
                className="flex h-11 w-full rounded-[12px] border border-input bg-card px-3 text-sm text-foreground"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="skipped">Skipped</option>
              </select>
            </div>
          ) : null}

          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <PrimaryButton type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving...
                </>
              ) : modalMode === "edit" ? (
                "Save Changes"
              ) : (
                "Create Task"
              )}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Overdue Rollover Confirmation Modal */}
      <Modal
        open={rolloverModalOpen}
        onClose={() => setRolloverModalOpen(false)}
        title="Roll over incomplete tasks"
        description="Confirm which past-due tasks you want to reschedule. Rolled-over counts are tracked automatically."
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="rolloverDate" className="text-xs font-medium text-muted-foreground">
              New due date
            </label>
            <Input
              id="rolloverDate"
              type="date"
              value={rolloverTargetDate}
              onChange={(e) => setRolloverTargetDate(e.target.value)}
            />
          </div>

          <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
            {overdueTasks.map((task) => {
              const checked = selectedRolloverIds.includes(task.id);
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => toggleRolloverId(task.id)}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between gap-3 rounded-[12px] border px-3.5 py-2.5 text-left transition-colors",
                    checked ? "border-primary bg-primary/10" : "border-border bg-background",
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center rounded-md border",
                        checked
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-input bg-card",
                      )}
                    >
                      {checked ? <Check className="size-3" /> : null}
                    </span>
                    <span className="truncate text-sm font-medium text-foreground">
                      {task.title}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs text-destructive tabular-nums">
                    {task.dueDate}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="outline" onClick={() => setRolloverModalOpen(false)}>
              Cancel
            </Button>
            <PrimaryButton
              disabled={selectedRolloverIds.length === 0 || rollingOver}
              onClick={handleConfirmRollover}
            >
              {rollingOver ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Rolling over...
                </>
              ) : (
                `Roll Over (${selectedRolloverIds.length})`
              )}
            </PrimaryButton>
          </div>
        </div>
      </Modal>

      {/* Completion History Modal */}
      <Modal
        open={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        title="Completion History"
        description="Your most recently completed tasks and XP awards."
      >
        {history.length === 0 ? (
          <EmptyState
            title="No completed tasks yet"
            description="Check off a task to record it in your completion history."
          />
        ) : (
          <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
            {history.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-3 rounded-[12px] border border-border bg-background px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{entry.taskTitle}</p>
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    {new Date(entry.completedAt).toLocaleString()}
                  </p>
                </div>
                <Badge variant="progress" className="shrink-0 tabular-nums">
                  +{entry.xpEarned} XP
                </Badge>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </PageTransition>
  );
}
