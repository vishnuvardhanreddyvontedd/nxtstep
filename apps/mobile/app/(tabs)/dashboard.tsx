import { nativeFontFaces } from "@nxtstep/design-tokens";
import { getLevelProgress } from "@nxtstep/shared";
import { useFocusEffect, type Href } from "expo-router";
import { CheckCircle2, Flame, Map, Target, Trophy } from "lucide-react-native";
import * as React from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  ErrorState,
  GoalCard,
  LoadingState,
  MeshStrip,
  PrimaryButton,
  ProgressBar,
  SecondaryButton,
  SectionHeader,
  StatCard,
  TaskCard,
} from "@/components/design-system";
import { useMobileTheme } from "@/components/theme-provider";
import { useNavLoading } from "@/hooks/use-nav-loading";
import { useMobileRealtimeSync } from "@/hooks/use-supabase-realtime";
import { useMobileAuth } from "@/lib/auth-context";
import { fetchMobileDashboard, toggleMobileTask, type MobileDashboardBundle } from "@/lib/data";

export default function MobileDashboardScreen() {
  const { colors } = useMobileTheme();
  const { isPending, navigate } = useNavLoading();
  const { session, profile, refreshProfile } = useMobileAuth();

  const [bundle, setBundle] = React.useState<MobileDashboardBundle | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const userId = session?.user.id;

  const load = React.useCallback(async () => {
    if (!userId) return;
    try {
      const data = await fetchMobileDashboard(userId);
      setBundle(data);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load dashboard.");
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
        const data = await fetchMobileDashboard(userId);
        if (active) {
          setBundle(data);
          setErrorMsg(null);
        }
      } catch (err) {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : "Failed to load dashboard.");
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
      void refreshProfile();
    }, [load, refreshProfile]),
  );

  useMobileRealtimeSync(
    userId,
    [{ table: "tasks" }, { table: "goals" }, { table: "daily_activity" }],
    () => {
      void load();
    },
  );

  const handleToggleTask = async (taskId: string, currentlyDone: boolean) => {
    if (!session?.user.id || !bundle) return;
    const prevBundle = bundle;
    const nextComplete = !currentlyDone;
    setErrorMsg(null);

    setBundle((prev) =>
      prev
        ? {
            ...prev,
            todayTasks: prev.todayTasks.map((t) =>
              t.id === taskId
                ? {
                    ...t,
                    status: nextComplete ? "completed" : "todo",
                    completedAt: nextComplete ? new Date().toISOString() : null,
                  }
                : t,
            ),
          }
        : prev,
    );

    try {
      const updated = await toggleMobileTask(session.user.id, taskId, nextComplete);
      setBundle((prev) =>
        prev
          ? {
              ...prev,
              todayTasks: prev.todayTasks.map((t) => (t.id === updated.id ? updated : t)),
            }
          : prev,
      );
      void refreshProfile();
    } catch (err) {
      setBundle(prevBundle);
      setErrorMsg(err instanceof Error ? err.message : "Could not update task.");
    }
  };

  const firstName = profile?.fullName?.split(" ")[0] ?? "Builder";
  const levelInfo = getLevelProgress(profile?.totalXp ?? 0);
  const todayTasks = bundle?.todayTasks ?? [];
  const completedToday = todayTasks.filter((t) => t.status === "completed").length;
  const dailyPct =
    todayTasks.length > 0 ? Math.round((completedToday / todayTasks.length) * 100) : 0;
  const primaryGoal = bundle?.activeGoals[0] ?? bundle?.goals[0] ?? null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 18, gap: 18, paddingBottom: 28 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load();
              void refreshProfile();
            }}
            tintColor={colors.primary}
          />
        }
      >
        {/* Top Architectural Greeting Card matching Web Dashboard */}
        <Card elevation="card" padding={0} style={{ overflow: "hidden", borderRadius: 20 }}>
          <MeshStrip height={4} />
          <View
            style={{
              padding: 18,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontFamily: nativeFontFaces.bodySemiBold,
                  fontSize: 11,
                  letterSpacing: 1.2,
                  textTransform: "uppercase",
                  color: colors.primary,
                }}
              >
                Welcome back, {firstName}
              </Text>
              <Text
                numberOfLines={2}
                style={{
                  marginTop: 3,
                  fontFamily: nativeFontFaces.headingBold,
                  fontSize: 21,
                  color: colors.textPrimary,
                }}
              >
                {primaryGoal ? primaryGoal.title : "Your NxtStep Workspace"}
              </Text>
              <Text
                style={{
                  marginTop: 4,
                  fontFamily: nativeFontFaces.bodyRegular,
                  fontSize: 12,
                  color: colors.mutedText,
                }}
              >
                {primaryGoal
                  ? `${primaryGoal.progressPercent}% complete · Level ${levelInfo.level}`
                  : `Level ${levelInfo.level} · ${profile?.totalXp ?? 0} XP`}
              </Text>
            </View>
            <Avatar name={profile?.fullName ?? profile?.email} src={profile?.avatarUrl} size="md" />
          </View>
        </Card>

        {errorMsg ? <ErrorState message={errorMsg} /> : null}

        {loading && !bundle ? (
          <LoadingState rows={3} />
        ) : (
          <>
            {/* Compact Stat Stack (2x2 native grid) */}
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={{ flex: 1 }}>
                <StatCard
                  label="Daily Focus"
                  value={`${completedToday}/${todayTasks.length}`}
                  hint={`${dailyPct}% done`}
                  icon={<CheckCircle2 size={16} color={colors.success} />}
                />
              </View>
              <View style={{ flex: 1 }}>
                <StatCard
                  label="Streak"
                  value={`${profile?.currentStreak ?? 0}d`}
                  hint={`Best ${profile?.longestStreak ?? 0}d`}
                  icon={<Flame size={16} color={colors.warning} />}
                />
              </View>
            </View>

            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={{ flex: 1 }}>
                <StatCard
                  label={`Level ${levelInfo.level}`}
                  value={`${profile?.totalXp ?? 0} XP`}
                  hint={`${levelInfo.progressPercent}% next lvl`}
                  icon={<Trophy size={16} color={colors.primary} />}
                />
              </View>
              <View style={{ flex: 1 }}>
                <StatCard
                  label="Active Goals"
                  value={bundle?.activeGoals.length ?? 0}
                  hint={`${bundle?.goals.length ?? 0} tracked`}
                  icon={<Target size={16} color={colors.primary} />}
                />
              </View>
            </View>

            {/* Quick Actions */}
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  label="AI Roadmap"
                  size="sm"
                  loading={isPending("roadmap")}
                  icon={<Map size={15} color={colors.primaryForeground} />}
                  onPress={() => navigate("roadmap", "/(tabs)/roadmap" as Href)}
                />
              </View>
              <View style={{ flex: 1 }}>
                <SecondaryButton
                  label="Manage Goals"
                  size="sm"
                  loading={isPending("goals")}
                  icon={<Target size={15} color={colors.textPrimary} />}
                  onPress={() => navigate("goals", "/goals" as Href)}
                />
              </View>
            </View>

            {/* Today's Tasks */}
            <SectionHeader
              title="Today's Tasks"
              description="Tap a circle to complete and earn XP"
              action={<Badge label={`${dailyPct}%`} tone="progress" />}
            />
            <ProgressBar value={dailyPct} tone="mint" />

            {todayTasks.length === 0 ? (
              <EmptyState
                title="No tasks scheduled today"
                description="Generate an AI roadmap or add a task to build daily momentum."
                action={
                  <PrimaryButton
                    label="Open Roadmap"
                    size="sm"
                    loading={isPending("roadmap-empty")}
                    onPress={() => navigate("roadmap-empty", "/(tabs)/roadmap" as Href)}
                  />
                }
              />
            ) : (
              <View style={{ gap: 10 }}>
                {todayTasks.slice(0, 6).map((task) => (
                  <TaskCard
                    key={task.id}
                    task={{
                      id: task.id,
                      title: task.title,
                      description: task.description,
                      estimatedMinutes: task.estimatedMinutes,
                      priority: task.priority,
                      completed: task.status === "completed",
                      dueLabel: task.dueDate ? `Due ${task.dueDate}` : null,
                    }}
                    onToggle={() => handleToggleTask(task.id, task.status === "completed")}
                    onPress={() => navigate(`task-${task.id}`, "/(tabs)/tasks" as Href)}
                  />
                ))}
              </View>
            )}

            {/* Primary Goal Card */}
            {primaryGoal ? (
              <>
                <SectionHeader title="Primary Goal" />
                <GoalCard
                  goal={{
                    id: primaryGoal.id,
                    title: primaryGoal.title,
                    description: primaryGoal.description,
                    statusLabel:
                      primaryGoal.status.charAt(0).toUpperCase() + primaryGoal.status.slice(1),
                    progressPercent: primaryGoal.progressPercent,
                    targetDate: primaryGoal.targetDate,
                  }}
                  onPress={() => navigate("primary-goal", "/goals" as Href)}
                />
              </>
            ) : null}

            {/* Upcoming Milestones */}
            {bundle && bundle.upcomingMilestones.length > 0 ? (
              <>
                <SectionHeader title="Upcoming Milestones" />
                <Card padding={14} style={{ gap: 10 }}>
                  {bundle.upcomingMilestones.slice(0, 3).map((ms) => (
                    <View
                      key={ms.id}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                        paddingVertical: 4,
                      }}
                    >
                      <Text
                        numberOfLines={1}
                        style={{
                          flex: 1,
                          fontFamily: nativeFontFaces.bodyMedium,
                          fontSize: 13,
                          color: colors.textPrimary,
                        }}
                      >
                        {ms.title}
                      </Text>
                      <Badge label={ms.targetDate ?? "Planned"} tone="neutral" />
                    </View>
                  ))}
                </Card>
              </>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
