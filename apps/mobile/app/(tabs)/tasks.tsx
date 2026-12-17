import { borderRadii, componentDimensions, nativeFontFaces } from "@nxtstep/design-tokens";
import {
  getOverdueIncompleteTasks,
  toIsoDate,
  type PriorityLevel,
  type Task,
  type TaskDifficulty,
} from "@nxtstep/shared";
import { createTaskSchema, updateTaskSchema } from "@nxtstep/validation";
import { useFocusEffect } from "expo-router";
import { CalendarClock, Check, Plus, RotateCcw, Trash2 } from "lucide-react-native";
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
  SearchInput,
  SecondaryButton,
  SectionHeader,
  TaskCard,
} from "@/components/design-system";
import { useMobileTheme } from "@/components/theme-provider";
import { useMobileRealtimeSync } from "@/hooks/use-supabase-realtime";
import { useMobileAuth } from "@/lib/auth-context";
import {
  createMobileTask,
  deleteMobileTask,
  fetchMobileTasks,
  rolloverMobileOverdueTasks,
  toggleMobileTask,
  toggleMobileTaskSubtask,
  updateMobileTask,
} from "@/lib/data";

type FilterTab = "all" | "pending" | "completed";
const PRIORITIES: PriorityLevel[] = ["low", "medium", "high", "urgent"];
const DIFFICULTIES: TaskDifficulty[] = ["easy", "medium", "hard", "expert"];

export default function MobileTasksScreen() {
  const { colors } = useMobileTheme();
  const { session, refreshProfile } = useMobileAuth();

  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [search, setSearch] = React.useState("");
  const [filter, setFilter] = React.useState<FilterTab>("all");
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const [selectedTask, setSelectedTask] = React.useState<Task | null>(null);
  const [editTitle, setEditTitle] = React.useState("");
  const [editDescription, setEditDescription] = React.useState("");
  const [editPriority, setEditPriority] = React.useState<PriorityLevel>("medium");
  const [editDifficulty, setEditDifficulty] = React.useState<TaskDifficulty>("medium");
  const [savingEdit, setSavingEdit] = React.useState(false);
  const [deletingTask, setDeletingTask] = React.useState(false);
  const [rolloverVisible, setRolloverVisible] = React.useState(false);
  const [rollingOver, setRollingOver] = React.useState(false);

  const [createVisible, setCreateVisible] = React.useState(false);
  const [newTitle, setNewTitle] = React.useState("");
  const [newDescription, setNewDescription] = React.useState("");
  const [newPriority, setNewPriority] = React.useState<PriorityLevel>("medium");
  const [newDifficulty, setNewDifficulty] = React.useState<TaskDifficulty>("medium");
  const [creating, setCreating] = React.useState(false);

  const userId = session?.user.id;

  const load = React.useCallback(async () => {
    if (!userId) return;
    try {
      const list = await fetchMobileTasks(userId);
      setTasks(list);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load tasks.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userId]);

  React.useEffect(() => {
    let active = true;
    async function run() {
      if (!userId) return;
      try {
        const list = await fetchMobileTasks(userId);
        if (active) {
          setTasks(list);
          setErrorMsg(null);
        }
      } catch (err) {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : "Failed to load tasks.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void run();
    return () => {
      active = false;
    };
  }, [userId]);

  useFocusEffect(
    React.useCallback(() => {
      void load();
    }, [load]),
  );

  useMobileRealtimeSync(userId, [{ table: "tasks" }], () => {
    void load();
  });

  const openTaskDetail = (task: Task) => {
    setSelectedTask(task);
    setEditTitle(task.title);
    setEditDescription(task.description ?? "");
    setEditPriority(task.priority);
    setEditDifficulty(task.difficulty);
  };

  const handleSaveTaskEdit = async () => {
    if (!session?.user.id || !selectedTask) return;
    setErrorMsg(null);
    const parsed = updateTaskSchema.safeParse({
      title: editTitle,
      description: editDescription.trim() || null,
      priority: editPriority,
      difficulty: editDifficulty,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Enter valid task details.");
      return;
    }

    setSavingEdit(true);
    try {
      const updated = await updateMobileTask(session.user.id, selectedTask.id, parsed.data);
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setSelectedTask(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not update task.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!session?.user.id || !selectedTask) return;
    setErrorMsg(null);
    setDeletingTask(true);
    try {
      await deleteMobileTask(session.user.id, selectedTask.id);
      setTasks((prev) => prev.filter((t) => t.id !== selectedTask.id));
      setSelectedTask(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not delete task.");
    } finally {
      setDeletingTask(false);
    }
  };

  const todayIso = toIsoDate();
  const overdueTasks = getOverdueIncompleteTasks(tasks, todayIso);

  const handleConfirmRollover = async () => {
    if (!session?.user.id || overdueTasks.length === 0) return;
    setRollingOver(true);
    setErrorMsg(null);
    try {
      await rolloverMobileOverdueTasks(
        session.user.id,
        overdueTasks.map((t) => t.id),
        todayIso,
      );
      setRolloverVisible(false);
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not roll over overdue tasks.");
    } finally {
      setRollingOver(false);
    }
  };

  const taskQueuesRef = React.useRef<Record<string, Promise<void>>>({});
  const pendingCountsRef = React.useRef<Record<string, number>>({});

  const enqueueTaskMutation = (
    targetTask: Task,
    optimisticTask: Task,
    runMutation: () => Promise<Task>,
    errorLabel: string,
  ) => {
    const prevTasks = tasks;
    setErrorMsg(null);
    setTasks((prev) => prev.map((t) => (t.id === targetTask.id ? optimisticTask : t)));
    if (selectedTask?.id === targetTask.id) {
      setSelectedTask(optimisticTask);
    }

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
          setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
          if (selectedTask?.id === updated.id) {
            setSelectedTask(updated);
          }
          void refreshProfile();
        }
      } catch (err) {
        pendingCountsRef.current[targetTask.id] = Math.max(
          0,
          (pendingCountsRef.current[targetTask.id] ?? 1) - 1,
        );
        if (pendingCountsRef.current[targetTask.id] === 0) {
          setTasks(prevTasks);
          if (selectedTask?.id === targetTask.id) {
            setSelectedTask(targetTask);
          }
        }
        setErrorMsg(err instanceof Error ? err.message : errorLabel);
      }
    });
  };

  const handleToggle = (task: Task) => {
    if (!session?.user.id) return;
    const userIdNow = session.user.id;
    const nextComplete = task.status !== "completed";
    const optimisticTask: Task = {
      ...task,
      status: nextComplete ? "completed" : "todo",
      completedAt: nextComplete ? new Date().toISOString() : null,
    };

    enqueueTaskMutation(
      task,
      optimisticTask,
      () => toggleMobileTask(userIdNow, task.id, nextComplete),
      "Could not toggle task.",
    );
  };

  const handleToggleSubtask = (taskId: string, subtaskId: string) => {
    if (!session?.user.id) return;
    const userIdNow = session.user.id;
    const targetTask = tasks.find((t) => t.id === taskId);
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

    enqueueTaskMutation(
      targetTask,
      optimisticTask,
      () => toggleMobileTaskSubtask(userIdNow, taskId, subtaskId),
      "Could not toggle subtask.",
    );
  };

  const handleCreate = async () => {
    if (!session?.user.id) return;
    setErrorMsg(null);
    const parsed = createTaskSchema.safeParse({
      title: newTitle,
      description: newDescription.trim() || null,
      priority: newPriority,
      difficulty: newDifficulty,
      estimatedMinutes: 30,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Enter a valid task title.");
      return;
    }

    setCreating(true);
    try {
      const created = await createMobileTask(session.user.id, parsed.data);
      setTasks((prev) => [created, ...prev]);
      setNewTitle("");
      setNewDescription("");
      setNewDifficulty("medium");
      setCreateVisible(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to add task.");
    } finally {
      setCreating(false);
    }
  };

  const filtered = tasks.filter((t) => {
    if (filter === "pending" && t.status === "completed") return false;
    if (filter === "completed" && t.status !== "completed") return false;
    if (search.trim()) {
      return t.title.toLowerCase().includes(search.trim().toLowerCase());
    }
    return true;
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 18, gap: 14, paddingBottom: 28 }}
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
          eyebrow="Execution"
          title="Tasks"
          action={
            <PrimaryButton
              label="Add Task"
              size="sm"
              icon={<Plus size={15} color={colors.primaryForeground} />}
              onPress={() => setCreateVisible(true)}
            />
          }
        />

        <SearchInput
          value={search}
          onChangeText={setSearch}
          onClear={() => setSearch("")}
          placeholder="Search tasks..."
        />

        <View style={{ flexDirection: "row", gap: 8 }}>
          {(["all", "pending", "completed"] as const).map((tab) => {
            const active = filter === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setFilter(tab)}
                style={{
                  minHeight: 38,
                  borderRadius: borderRadii.full,
                  borderWidth: 1,
                  borderColor: active ? colors.primary : colors.border,
                  backgroundColor: active ? colors.primary : colors.card,
                  paddingHorizontal: 14,
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontFamily: nativeFontFaces.bodyMedium,
                    fontSize: 12,
                    textTransform: "capitalize",
                    color: active ? colors.primaryForeground : colors.textPrimary,
                  }}
                >
                  {tab}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {errorMsg ? <ErrorState message={errorMsg} /> : null}

        {overdueTasks.length > 0 ? (
          <Card padding={14} style={{ borderColor: colors.secondaryHighlight, gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <CalendarClock size={16} color={colors.warning} />
              <Text
                style={{
                  flex: 1,
                  fontFamily: nativeFontFaces.headingSemiBold,
                  fontSize: 13,
                  color: colors.textPrimary,
                }}
              >
                {overdueTasks.length} overdue {overdueTasks.length === 1 ? "task" : "tasks"} pending
              </Text>
            </View>
            <SecondaryButton
              label="Roll over to today"
              size="sm"
              icon={<RotateCcw size={14} color={colors.textPrimary} />}
              onPress={() => setRolloverVisible(true)}
            />
          </Card>
        ) : null}

        {loading ? (
          <LoadingState rows={4} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No matching tasks"
            description="Create a task or generate an AI roadmap to populate your daily checklist."
            action={<PrimaryButton label="New Task" onPress={() => setCreateVisible(true)} />}
          />
        ) : (
          <View style={{ gap: 10 }}>
            {filtered.map((task) => {
              const doneSubtasks = task.subtasks.filter((st) => st.completed).length;
              const metaLabel = [
                task.difficulty,
                `+${task.xpReward} XP`,
                task.subtasks.length > 0 ? `${doneSubtasks}/${task.subtasks.length} steps` : null,
                task.dueDate ? `Due ${task.dueDate}` : null,
              ]
                .filter(Boolean)
                .join(" · ");

              return (
                <TaskCard
                  key={task.id}
                  task={{
                    id: task.id,
                    title: task.title,
                    description: task.description,
                    estimatedMinutes: task.estimatedMinutes,
                    priority: task.priority,
                    completed: task.status === "completed",
                    dueLabel: metaLabel,
                  }}
                  onToggle={() => handleToggle(task)}
                  onPress={() => openTaskDetail(task)}
                />
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Task Details & Edit BottomSheet */}
      <BottomSheet
        visible={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        title="Task Details"
        description={selectedTask?.dueDate ? `Due ${selectedTask.dueDate}` : undefined}
      >
        {selectedTask ? (
          <View style={{ gap: 12, paddingBottom: 12 }}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <Badge label={`${selectedTask.estimatedMinutes ?? 30}m`} tone="neutral" />
              <Badge label={selectedTask.difficulty} tone="progress" />
              <Badge label={`${selectedTask.priority} priority`} tone="default" />
              <Badge label={`+${selectedTask.xpReward} XP`} tone="highlight" />
            </View>
            {selectedTask.subtasks.length > 0 ? (
              <View style={{ gap: 6 }}>
                <Text
                  style={{
                    fontFamily: nativeFontFaces.bodyMedium,
                    fontSize: 12,
                    color: colors.mutedText,
                  }}
                >
                  Subtasks ({selectedTask.subtasks.filter((s) => s.completed).length}/
                  {selectedTask.subtasks.length})
                </Text>
                {selectedTask.subtasks.map((st) => (
                  <Pressable
                    key={st.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: st.completed }}
                    onPress={() => handleToggleSubtask(selectedTask.id, st.id)}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: colors.border,
                      backgroundColor: colors.background,
                      paddingHorizontal: 10,
                      paddingVertical: 9,
                    }}
                  >
                    <View
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: 5,
                        borderWidth: 1.5,
                        borderColor: st.completed ? colors.primary : colors.border,
                        backgroundColor: st.completed ? colors.primary : "transparent",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {st.completed ? (
                        <Check size={11} color={colors.primaryForeground} strokeWidth={3} />
                      ) : null}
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
            <Input label="Title" value={editTitle} onChangeText={setEditTitle} />
            <Input
              label="Description"
              value={editDescription}
              onChangeText={setEditDescription}
              multiline
              numberOfLines={3}
              style={{ minHeight: 74, textAlignVertical: "top" }}
            />
            <View style={{ gap: 6 }}>
              <Text
                style={{
                  fontFamily: nativeFontFaces.bodyMedium,
                  fontSize: 12,
                  color: colors.mutedText,
                }}
              >
                Difficulty
              </Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {DIFFICULTIES.map((d) => {
                  const active = editDifficulty === d;
                  return (
                    <Pressable
                      key={d}
                      onPress={() => setEditDifficulty(d)}
                      style={{
                        flex: 1,
                        minHeight: componentDimensions.touchTargetMin - 4,
                        borderRadius: borderRadii.button,
                        borderWidth: 1,
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active ? colors.primarySoft : colors.background,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: nativeFontFaces.bodyMedium,
                          fontSize: 12,
                          textTransform: "capitalize",
                          color: active ? colors.primary : colors.textPrimary,
                        }}
                      >
                        {d}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <View style={{ gap: 6 }}>
              <Text
                style={{
                  fontFamily: nativeFontFaces.bodyMedium,
                  fontSize: 12,
                  color: colors.mutedText,
                }}
              >
                Priority
              </Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {PRIORITIES.map((p) => {
                  const active = editPriority === p;
                  return (
                    <Pressable
                      key={p}
                      onPress={() => setEditPriority(p)}
                      style={{
                        flex: 1,
                        minHeight: componentDimensions.touchTargetMin,
                        borderRadius: borderRadii.button,
                        borderWidth: 1,
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active ? colors.primarySoft : colors.background,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: nativeFontFaces.bodyMedium,
                          fontSize: 12,
                          textTransform: "capitalize",
                          color: active ? colors.primary : colors.textPrimary,
                        }}
                      >
                        {p}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <PrimaryButton label="Save Changes" loading={savingEdit} onPress={handleSaveTaskEdit} />
            <SecondaryButton
              label={deletingTask ? "Deleting..." : "Delete Task"}
              loading={deletingTask}
              icon={<Trash2 size={15} color={colors.error} />}
              onPress={handleDeleteTask}
            />
          </View>
        ) : null}
      </BottomSheet>

      {/* Overdue Rollover Confirmation Sheet */}
      <BottomSheet
        visible={rolloverVisible}
        onClose={() => setRolloverVisible(false)}
        title="Roll over overdue tasks?"
        description={`Reschedule ${overdueTasks.length} incomplete overdue ${overdueTasks.length === 1 ? "task" : "tasks"} to today (${todayIso}).`}
      >
        <View style={{ gap: 10, paddingBottom: 12 }}>
          <PrimaryButton
            label="Confirm Rollover to Today"
            loading={rollingOver}
            onPress={handleConfirmRollover}
          />
          <SecondaryButton label="Cancel" onPress={() => setRolloverVisible(false)} />
        </View>
      </BottomSheet>

      {/* Add Task BottomSheet */}
      <BottomSheet
        visible={createVisible}
        onClose={() => setCreateVisible(false)}
        title="Add Focus Task"
        description="Syncs immediately with your web dashboard."
      >
        <View style={{ gap: 14, paddingBottom: 12 }}>
          <Input
            label="Task title"
            value={newTitle}
            onChangeText={setNewTitle}
            placeholder="e.g., Implement Zod schema validation"
          />
          <Input
            label="Description (optional)"
            value={newDescription}
            onChangeText={setNewDescription}
            multiline
            numberOfLines={3}
            placeholder="Key steps or acceptance criteria..."
            style={{ minHeight: 80, textAlignVertical: "top" }}
          />
          <View style={{ gap: 8 }}>
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyMedium,
                fontSize: 13,
                color: colors.textPrimary,
              }}
            >
              Priority
            </Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {PRIORITIES.map((p) => {
                const active = newPriority === p;
                return (
                  <Pressable
                    key={p}
                    onPress={() => setNewPriority(p)}
                    style={{
                      flex: 1,
                      minHeight: componentDimensions.touchTargetMin,
                      borderRadius: borderRadii.button,
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? colors.primarySoft : colors.background,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: nativeFontFaces.bodyMedium,
                        fontSize: 12,
                        textTransform: "capitalize",
                        color: active ? colors.primary : colors.textPrimary,
                      }}
                    >
                      {p}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View style={{ gap: 8 }}>
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyMedium,
                fontSize: 13,
                color: colors.textPrimary,
              }}
            >
              Difficulty (determines XP)
            </Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {DIFFICULTIES.map((d) => {
                const active = newDifficulty === d;
                return (
                  <Pressable
                    key={d}
                    onPress={() => setNewDifficulty(d)}
                    style={{
                      flex: 1,
                      minHeight: componentDimensions.touchTargetMin,
                      borderRadius: borderRadii.button,
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? colors.primarySoft : colors.background,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: nativeFontFaces.bodyMedium,
                        fontSize: 12,
                        textTransform: "capitalize",
                        color: active ? colors.primary : colors.textPrimary,
                      }}
                    >
                      {d}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <PrimaryButton label="Save Task" loading={creating} onPress={handleCreate} />
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}
