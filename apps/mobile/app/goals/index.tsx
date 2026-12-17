import { borderRadii, nativeFontFaces } from "@nxtstep/design-tokens";
import type { Goal, GoalStatus } from "@nxtstep/shared";
import { createGoalSchema, updateGoalSchema } from "@nxtstep/validation";
import { useRouter } from "expo-router";
import { ArrowLeft, CheckCircle2, Pause, Play, Plus, Trash2 } from "lucide-react-native";
import * as React from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  BottomSheet,
  EmptyState,
  ErrorState,
  GoalCard,
  IconButton,
  Input,
  LoadingState,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
} from "@/components/design-system";
import { useMobileTheme } from "@/components/theme-provider";
import { useMobileRealtimeSync } from "@/hooks/use-supabase-realtime";
import { useMobileAuth } from "@/lib/auth-context";
import {
  createMobileGoal,
  deleteMobileGoal,
  fetchMobileGoals,
  updateMobileGoal,
  updateMobileGoalStatus,
} from "@/lib/data";

export default function MobileGoalsScreen() {
  const router = useRouter();
  const { colors } = useMobileTheme();
  const { session, refreshProfile } = useMobileAuth();

  const [goals, setGoals] = React.useState<Goal[]>([]);
  const [filter, setFilter] = React.useState<"all" | GoalStatus>("all");
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const [selectedGoal, setSelectedGoal] = React.useState<Goal | null>(null);
  const [editTitle, setEditTitle] = React.useState("");
  const [editDescription, setEditDescription] = React.useState("");
  const [savingEdit, setSavingEdit] = React.useState(false);
  const [deletingGoal, setDeletingGoal] = React.useState(false);
  const [createVisible, setCreateVisible] = React.useState(false);
  const [newTitle, setNewTitle] = React.useState("");
  const [newDescription, setNewDescription] = React.useState("");
  const [creating, setCreating] = React.useState(false);

  const userId = session?.user.id;

  const load = React.useCallback(async () => {
    if (!userId) return;
    try {
      const list = await fetchMobileGoals(userId);
      setGoals(list);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load goals.");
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
        const list = await fetchMobileGoals(userId);
        if (active) {
          setGoals(list);
          setErrorMsg(null);
        }
      } catch (err) {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : "Failed to load goals.");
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

  useMobileRealtimeSync(userId, [{ table: "goals" }], () => {
    void load();
  });

  const handleCreateGoal = async () => {
    if (!session?.user.id) return;
    setErrorMsg(null);

    const parsed = createGoalSchema.safeParse({
      title: newTitle,
      description: newDescription.trim() || null,
      targetDate: null,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Enter a valid goal title.");
      return;
    }

    setCreating(true);
    try {
      const created = await createMobileGoal(session.user.id, parsed.data);
      setGoals((prev) => [created, ...prev]);
      setNewTitle("");
      setNewDescription("");
      setCreateVisible(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to create goal.");
    } finally {
      setCreating(false);
    }
  };

  const openGoalSheet = (goal: Goal) => {
    setSelectedGoal(goal);
    setEditTitle(goal.title);
    setEditDescription(goal.description ?? "");
  };

  const handleUpdateStatus = async (goalId: string, status: GoalStatus) => {
    if (!session?.user.id) return;
    setErrorMsg(null);
    try {
      const updated = await updateMobileGoalStatus(session.user.id, goalId, status);
      setGoals((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
      setSelectedGoal(null);
      if (status === "completed") {
        await refreshProfile();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not update goal.");
    }
  };

  const handleSaveGoalEdit = async () => {
    if (!session?.user.id || !selectedGoal) return;
    setErrorMsg(null);
    const parsed = updateGoalSchema.safeParse({
      title: editTitle,
      description: editDescription.trim() || null,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Enter valid goal details.");
      return;
    }

    setSavingEdit(true);
    try {
      const updated = await updateMobileGoal(session.user.id, selectedGoal.id, parsed.data);
      setGoals((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
      setSelectedGoal(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not update goal.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteGoal = async () => {
    if (!session?.user.id || !selectedGoal) return;
    setErrorMsg(null);
    setDeletingGoal(true);
    try {
      await deleteMobileGoal(session.user.id, selectedGoal.id);
      setGoals((prev) => prev.filter((g) => g.id !== selectedGoal.id));
      setSelectedGoal(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not delete goal.");
    } finally {
      setDeletingGoal(false);
    }
  };

  const filtered = filter === "all" ? goals : goals.filter((g) => g.status === filter);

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
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <IconButton
            accessibilityLabel="Back"
            icon={<ArrowLeft size={18} color={colors.textPrimary} />}
            onPress={() => router.back()}
          />
          <View style={{ flex: 1 }}>
            <SectionHeader
              title="Goals"
              action={
                <PrimaryButton
                  label="New Goal"
                  size="sm"
                  icon={<Plus size={14} color={colors.primaryForeground} />}
                  onPress={() => setCreateVisible(true)}
                />
              }
            />
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 8 }}>
          {(["all", "active", "paused", "completed"] as const).map((tab) => {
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

        {loading ? (
          <LoadingState rows={3} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No goals found"
            description="Create a goal to link your AI roadmap and daily tasks."
            action={<PrimaryButton label="Create Goal" onPress={() => setCreateVisible(true)} />}
          />
        ) : (
          <View style={{ gap: 12 }}>
            {filtered.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={{
                  id: goal.id,
                  title: goal.title,
                  description: goal.description,
                  statusLabel: goal.status.charAt(0).toUpperCase() + goal.status.slice(1),
                  progressPercent: goal.progressPercent,
                  targetDate: goal.targetDate,
                }}
                onPress={() => openGoalSheet(goal)}
              />
            ))}
          </View>
        )}
      </ScrollView>

      {/* Goal Details, Edit & Status Action Sheet */}
      <BottomSheet
        visible={Boolean(selectedGoal)}
        onClose={() => setSelectedGoal(null)}
        title="Manage Goal"
        description={selectedGoal?.title}
      >
        {selectedGoal ? (
          <View style={{ gap: 10, paddingBottom: 12 }}>
            <Input label="Goal title" value={editTitle} onChangeText={setEditTitle} />
            <Input
              label="Description"
              value={editDescription}
              onChangeText={setEditDescription}
              multiline
              numberOfLines={2}
              style={{ minHeight: 68, textAlignVertical: "top" }}
            />
            <PrimaryButton
              label="Save Goal Details"
              loading={savingEdit}
              onPress={handleSaveGoalEdit}
            />

            {selectedGoal.status === "active" ? (
              <SecondaryButton
                label="Pause Goal"
                icon={<Pause size={16} color={colors.textPrimary} />}
                onPress={() => handleUpdateStatus(selectedGoal.id, "paused")}
              />
            ) : null}
            {selectedGoal.status === "paused" ? (
              <PrimaryButton
                label="Resume Goal"
                icon={<Play size={16} color={colors.primaryForeground} />}
                onPress={() => handleUpdateStatus(selectedGoal.id, "active")}
              />
            ) : null}
            {selectedGoal.status !== "completed" ? (
              <PrimaryButton
                label="Mark Completed (+100 XP)"
                icon={<CheckCircle2 size={16} color={colors.primaryForeground} />}
                onPress={() => handleUpdateStatus(selectedGoal.id, "completed")}
              />
            ) : null}
            <SecondaryButton
              label={deletingGoal ? "Deleting..." : "Delete Goal"}
              loading={deletingGoal}
              icon={<Trash2 size={16} color={colors.error} />}
              onPress={handleDeleteGoal}
            />
          </View>
        ) : null}
      </BottomSheet>

      {/* Create Goal BottomSheet */}
      <BottomSheet
        visible={createVisible}
        onClose={() => setCreateVisible(false)}
        title="Create New Goal"
      >
        <View style={{ gap: 14, paddingBottom: 12 }}>
          <Input
            label="Goal title"
            value={newTitle}
            onChangeText={setNewTitle}
            placeholder="e.g., Ship production React Native app"
          />
          <Input
            label="Description (optional)"
            value={newDescription}
            onChangeText={setNewDescription}
            multiline
            numberOfLines={3}
            placeholder="Key projects and outcomes..."
            style={{ minHeight: 80, textAlignVertical: "top" }}
          />
          <PrimaryButton label="Save Goal" loading={creating} onPress={handleCreateGoal} />
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}
