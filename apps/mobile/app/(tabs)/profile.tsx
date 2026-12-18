import { borderRadii, componentDimensions, nativeFontFaces } from "@nxtstep/design-tokens";
import {
  getLevelProgress,
  type LearningStyle,
  type SkillLevel,
  type UserPreferences,
} from "@nxtstep/shared";
import {
  preferencesUpdateSchema,
  profileUpdateSchema,
  resetPasswordSchema,
} from "@nxtstep/validation";
import { useFocusEffect, useRouter, type Href } from "expo-router";
import {
  BarChart3,
  Bell,
  CheckCircle2,
  Flame,
  KeyRound,
  LogOut,
  Moon,
  Sun,
  Target,
  TrendingUp,
  Trophy,
  UserCog,
} from "lucide-react-native";
import * as React from "react";
import { Pressable, RefreshControl, ScrollView, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  AchievementCard,
  Avatar,
  Badge,
  BottomSheet,
  Card,
  ErrorState,
  Input,
  LoadingState,
  MeshStrip,
  PrimaryButton,
  ProgressBar,
  SecondaryButton,
  SectionHeader,
  StatCard,
} from "@/components/design-system";
import { useMobileTheme, type MobileThemePreference } from "@/components/theme-provider";
import { useMobileAuth } from "@/lib/auth-context";
import {
  fetchMobileProgressBundle,
  fetchMobileUserPreferences,
  updateMobilePassword,
  updateMobileProfile,
  updateMobileUserPreferences,
  type MobileProgressBundle,
} from "@/lib/data";

const THEME_OPTIONS: { value: MobileThemePreference; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

const SKILL_OPTIONS: { value: SkillLevel; label: string }[] = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

const STYLE_OPTIONS: { value: LearningStyle; label: string }[] = [
  { value: "hands_on", label: "Hands-on" },
  { value: "reading", label: "Reading" },
  { value: "video", label: "Video" },
  { value: "mixed", label: "Mixed" },
];

export default function MobileProfileScreen() {
  const router = useRouter();
  const { colors, mode, preference, setPreference } = useMobileTheme();
  const { profile, session, refreshProfile, signOut } = useMobileAuth();

  const [progress, setProgress] = React.useState<MobileProgressBundle | null>(null);
  const [prefs, setPrefs] = React.useState<UserPreferences | null>(null);
  const [loadingProgress, setLoadingProgress] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [signingOut, setSigningOut] = React.useState(false);
  const [signOutSheetOpen, setSignOutSheetOpen] = React.useState(false);

  // Edit Profile Sheet State
  const [profileSheetOpen, setProfileSheetOpen] = React.useState(false);
  const [editFullName, setEditFullName] = React.useState("");
  const [editPrimaryGoal, setEditPrimaryGoal] = React.useState("");
  const [editDailyMins, setEditDailyMins] = React.useState("60");
  const [editSkill, setEditSkill] = React.useState<SkillLevel>("beginner");
  const [editStyle, setEditStyle] = React.useState<LearningStyle>("hands_on");
  const [savingProfile, setSavingProfile] = React.useState(false);

  // Notification Preferences Sheet State
  const [prefsSheetOpen, setPrefsSheetOpen] = React.useState(false);
  const [dailyReminder, setDailyReminder] = React.useState(true);
  const [reminderTime, setReminderTime] = React.useState("09:00");
  const [weeklySummary, setWeeklySummary] = React.useState(true);
  const [milestoneAlerts, setMilestoneAlerts] = React.useState(true);
  const [savingPrefs, setSavingPrefs] = React.useState(false);

  // Password Sheet State
  const [passwordSheetOpen, setPasswordSheetOpen] = React.useState(false);
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [savingPassword, setSavingPassword] = React.useState(false);

  const userId = session?.user.id;

  const loadData = React.useCallback(async () => {
    if (!userId) return;
    try {
      const [bundle, userPrefs] = await Promise.all([
        fetchMobileProgressBundle(userId, profile),
        fetchMobileUserPreferences(userId),
      ]);
      setProgress(bundle);
      setPrefs(userPrefs);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load progress data.");
    } finally {
      setLoadingProgress(false);
      setRefreshing(false);
    }
  }, [userId, profile]);

  useFocusEffect(
    React.useCallback(() => {
      void loadData();
      void refreshProfile();
    }, [loadData, refreshProfile]),
  );

  const handleSelectTheme = async (nextTheme: MobileThemePreference) => {
    setPreference(nextTheme);
    if (!userId) return;
    try {
      const updated = await updateMobileUserPreferences(userId, { theme: nextTheme });
      setPrefs(updated);
    } catch {
      // Theme still applies locally even if offline.
    }
  };

  const openProfileEditor = () => {
    setEditFullName(profile?.fullName ?? "");
    setEditPrimaryGoal(profile?.primaryGoal ?? "");
    setEditDailyMins(String(profile?.dailyMinutesAvailable ?? 60));
    setEditSkill(profile?.skillLevel ?? "beginner");
    setEditStyle(profile?.learningStyle ?? "hands_on");
    setProfileSheetOpen(true);
  };

  const handleSaveProfile = async () => {
    if (!userId) return;
    setErrorMsg(null);
    setStatusMsg(null);
    const parsed = profileUpdateSchema.safeParse({
      fullName: editFullName,
      primaryGoal: editPrimaryGoal,
      dailyMinutesAvailable: Number(editDailyMins) || 60,
      skillLevel: editSkill,
      learningStyle: editStyle,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Check your profile fields.");
      return;
    }

    setSavingProfile(true);
    try {
      await updateMobileProfile(userId, parsed.data);
      await refreshProfile();
      setProfileSheetOpen(false);
      setStatusMsg("Profile settings updated.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const openPrefsEditor = () => {
    setDailyReminder(prefs?.dailyReminderEnabled ?? true);
    setReminderTime(prefs?.dailyReminderTime ?? "09:00");
    setWeeklySummary(prefs?.weeklySummaryEnabled ?? true);
    setMilestoneAlerts(prefs?.milestoneAlertsEnabled ?? true);
    setPrefsSheetOpen(true);
  };

  const handleSavePrefs = async () => {
    if (!userId) return;
    setErrorMsg(null);
    setStatusMsg(null);
    const parsed = preferencesUpdateSchema.safeParse({
      dailyReminderEnabled: dailyReminder,
      dailyReminderTime: reminderTime.trim() || null,
      weeklySummaryEnabled: weeklySummary,
      milestoneAlertsEnabled: milestoneAlerts,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Reminder time must be HH:MM.");
      return;
    }

    setSavingPrefs(true);
    try {
      const saved = await updateMobileUserPreferences(userId, parsed.data);
      setPrefs(saved);
      setPrefsSheetOpen(false);
      setStatusMsg("Notification preferences saved.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update preferences.");
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleSavePassword = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    const parsed = resetPasswordSchema.safeParse({
      password: newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Check password requirements.");
      return;
    }

    setSavingPassword(true);
    try {
      await updateMobilePassword(parsed.data.password);
      setNewPassword("");
      setConfirmPassword("");
      setPasswordSheetOpen(false);
      setStatusMsg("Password updated successfully.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update password.");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      router.replace("/(auth)/login" as Href);
    } finally {
      setSigningOut(false);
    }
  };

  const displayName = profile?.fullName ?? session?.user.email ?? "Builder";
  const levelInfo = getLevelProgress(profile?.totalXp ?? 0);
  const weeklyBars = progress?.weeklyActivity ?? [];
  const maxWeeklyTasks = Math.max(1, ...weeklyBars.map((d) => d.tasksCompleted));
  const unlockedCount = progress?.achievements.filter((a) => a.unlocked).length ?? 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 18, gap: 16, paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void Promise.all([loadData(), refreshProfile()]);
            }}
            tintColor={colors.primary}
          />
        }
      >
        <SectionHeader eyebrow="Progress & Account" title="Profile & Preferences" />

        {errorMsg ? <ErrorState message={errorMsg} /> : null}
        {statusMsg ? (
          <Card padding={12} style={{ borderColor: colors.success, backgroundColor: colors.card }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <CheckCircle2 size={16} color={colors.success} />
              <Text
                style={{
                  fontFamily: nativeFontFaces.bodyMedium,
                  fontSize: 13,
                  color: colors.textPrimary,
                }}
              >
                {statusMsg}
              </Text>
            </View>
          </Card>
        ) : null}

        {/* Identity & Level Card */}
        <Card elevation="card" padding={0} style={{ overflow: "hidden", borderRadius: 20 }}>
          <MeshStrip height={4} />
          <View style={{ padding: 18, gap: 14 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <Avatar name={displayName} src={profile?.avatarUrl} size="lg" />
              <View style={{ flex: 1, gap: 2 }}>
                <Text
                  style={{
                    fontFamily: nativeFontFaces.headingSemiBold,
                    fontSize: 18,
                    color: colors.textPrimary,
                  }}
                >
                  {displayName}
                </Text>
                <Text
                  style={{
                    fontFamily: nativeFontFaces.bodyRegular,
                    fontSize: 13,
                    color: colors.mutedText,
                  }}
                >
                  {profile?.email ?? session?.user.email}
                </Text>
              </View>
            </View>

            <View style={{ gap: 6 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text
                  style={{
                    fontFamily: nativeFontFaces.headingSemiBold,
                    fontSize: 13,
                    color: colors.textPrimary,
                  }}
                >
                  Level {levelInfo.level}
                </Text>
                <Text
                  style={{
                    fontFamily: nativeFontFaces.bodyMedium,
                    fontSize: 12,
                    color: colors.primary,
                  }}
                >
                  {levelInfo.totalXp} / {levelInfo.nextLevelXp} XP
                </Text>
              </View>
              <ProgressBar value={levelInfo.progressPercent} tone="mint" />
            </View>
          </View>
        </Card>

        {/* Core Progress Stats */}
        <View style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ flex: 1 }}>
            <StatCard
              label="Current Streak"
              value={`${profile?.currentStreak ?? 0}d`}
              hint={`Longest: ${profile?.longestStreak ?? 0}d`}
              icon={<Flame size={16} color={colors.warning} />}
            />
          </View>
          <View style={{ flex: 1 }}>
            <StatCard
              label="30d Consistency"
              value={`${progress?.consistency30.consistencyRatePercent ?? 0}%`}
              hint={`${progress?.consistency30.activeDays ?? 0}/30 active days`}
              tone="progress"
              icon={<TrendingUp size={16} color={colors.success} />}
            />
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ flex: 1 }}>
            <StatCard
              label="Total XP"
              value={profile?.totalXp ?? 0}
              hint={`${profile?.dailyMinutesAvailable ?? 60}m/day target`}
              icon={<Trophy size={16} color={colors.primary} />}
            />
          </View>
          <View style={{ flex: 1 }}>
            <StatCard
              label="Tasks Completed"
              value={progress?.goalSummary.completedTasks ?? 0}
              hint={`${progress?.goalSummary.taskCompletionRatePercent ?? 0}% completion`}
              icon={<CheckCircle2 size={16} color={colors.primary} />}
            />
          </View>
        </View>

        {/* 7-Day Activity Bar Chart */}
        <Card padding={16} style={{ gap: 12 }}>
          <View
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <BarChart3 size={16} color={colors.primary} />
              <Text
                style={{
                  fontFamily: nativeFontFaces.headingSemiBold,
                  fontSize: 15,
                  color: colors.textPrimary,
                }}
              >
                7-Day Activity
              </Text>
            </View>
            <Badge
              label={`${weeklyBars.reduce((sum, item) => sum + item.tasksCompleted, 0)} tasks`}
              tone="default"
            />
          </View>

          {loadingProgress && weeklyBars.length === 0 ? (
            <LoadingState rows={1} />
          ) : (
            <View
              style={{
                flexDirection: "row",
                alignItems: "flex-end",
                justifyContent: "space-between",
                height: 112,
                paddingTop: 10,
                gap: 8,
              }}
            >
              {weeklyBars.map((day) => {
                const barHeight =
                  day.tasksCompleted > 0
                    ? Math.max(12, Math.round((day.tasksCompleted / maxWeeklyTasks) * 72))
                    : 4;
                return (
                  <View
                    key={day.date}
                    style={{ flex: 1, alignItems: "center", justifyContent: "flex-end", gap: 6 }}
                  >
                    <Text
                      style={{
                        fontFamily: nativeFontFaces.bodyMedium,
                        fontSize: 10,
                        color: day.tasksCompleted > 0 ? colors.primary : colors.mutedText,
                      }}
                    >
                      {day.tasksCompleted}
                    </Text>
                    <View
                      style={{
                        width: "100%",
                        maxWidth: 26,
                        height: barHeight,
                        borderRadius: 6,
                        backgroundColor: day.tasksCompleted > 0 ? colors.primary : colors.border,
                      }}
                    />
                    <Text
                      numberOfLines={1}
                      style={{
                        fontFamily: nativeFontFaces.bodyRegular,
                        fontSize: 10,
                        color: colors.mutedText,
                      }}
                    >
                      {day.label.split(" ")[1] ?? day.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
        </Card>

        {/* Achievements */}
        <View style={{ gap: 10 }}>
          <View
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
          >
            <Text
              style={{
                fontFamily: nativeFontFaces.headingSemiBold,
                fontSize: 16,
                color: colors.textPrimary,
              }}
            >
              Achievements
            </Text>
            <Badge
              label={`${unlockedCount}/${progress?.achievements.length ?? 0} unlocked`}
              tone="highlight"
            />
          </View>

          {loadingProgress && !progress ? (
            <LoadingState rows={2} />
          ) : (
            (progress?.achievements ?? []).map((item) => (
              <View key={item.achievement.id} style={{ gap: 6 }}>
                <AchievementCard
                  achievement={{
                    id: item.achievement.id,
                    title: item.achievement.title,
                    description: item.unlocked
                      ? item.achievement.description
                      : `${item.achievement.description} (${item.currentValue}/${item.targetValue})`,
                    xpReward: item.achievement.xpReward,
                    unlocked: item.unlocked,
                  }}
                />
              </View>
            ))
          )}
        </View>

        {/* Theme Switcher */}
        <Card padding={16} style={{ gap: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            {mode === "dark" ? (
              <Moon size={16} color={colors.primary} />
            ) : (
              <Sun size={16} color={colors.primary} />
            )}
            <Text
              style={{
                fontFamily: nativeFontFaces.headingSemiBold,
                fontSize: 15,
                color: colors.textPrimary,
              }}
            >
              Appearance
            </Text>
          </View>

          <View style={{ flexDirection: "row", gap: 8 }}>
            {THEME_OPTIONS.map((opt) => {
              const active = preference === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => handleSelectTheme(opt.value)}
                  style={{
                    flex: 1,
                    minHeight: componentDimensions.touchTargetMin,
                    borderRadius: borderRadii.button,
                    borderWidth: 1,
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: active ? colors.primary : colors.background,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text
                    style={{
                      fontFamily: nativeFontFaces.bodyMedium,
                      fontSize: 13,
                      color: active ? colors.primaryForeground : colors.textPrimary,
                    }}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        {/* Settings & Account Actions */}
        <View style={{ gap: 10 }}>
          <SecondaryButton
            label="Edit Profile & Study Target"
            size="lg"
            icon={<UserCog size={16} color={colors.textPrimary} />}
            onPress={openProfileEditor}
          />

          <SecondaryButton
            label="Notification Preferences"
            size="lg"
            icon={<Bell size={16} color={colors.textPrimary} />}
            onPress={openPrefsEditor}
          />

          <SecondaryButton
            label="Update Password"
            size="lg"
            icon={<KeyRound size={16} color={colors.textPrimary} />}
            onPress={() => setPasswordSheetOpen(true)}
          />

          <SecondaryButton
            label="Manage Goals"
            size="lg"
            icon={<Target size={16} color={colors.textPrimary} />}
            onPress={() => router.push("/goals" as Href)}
          />

          <SecondaryButton
            label={signingOut ? "Signing out..." : "Log out"}
            size="lg"
            loading={signingOut}
            icon={<LogOut size={16} color={colors.error} />}
            onPress={() => setSignOutSheetOpen(true)}
          />
        </View>
      </ScrollView>

      {/* Edit Profile Sheet */}
      <BottomSheet
        visible={profileSheetOpen}
        onClose={() => setProfileSheetOpen(false)}
        title="Edit Profile"
        description="Syncs with your web settings & AI Mentor context."
      >
        <View style={{ gap: 12, paddingBottom: 14 }}>
          <Input label="Full Name" value={editFullName} onChangeText={setEditFullName} />
          <Input label="Primary Goal" value={editPrimaryGoal} onChangeText={setEditPrimaryGoal} />
          <Input
            label="Daily Minutes Target"
            keyboardType="numeric"
            value={editDailyMins}
            onChangeText={setEditDailyMins}
          />
          <View style={{ gap: 6 }}>
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyMedium,
                fontSize: 13,
                color: colors.textPrimary,
              }}
            >
              Skill Level
            </Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {SKILL_OPTIONS.map((opt) => {
                const active = editSkill === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => setEditSkill(opt.value)}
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
                        color: active ? colors.primary : colors.textPrimary,
                      }}
                    >
                      {opt.label}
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
                fontSize: 13,
                color: colors.textPrimary,
              }}
            >
              Learning Style
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {STYLE_OPTIONS.map((opt) => {
                const active = editStyle === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => setEditStyle(opt.value)}
                    style={{
                      minHeight: componentDimensions.touchTargetMin,
                      paddingHorizontal: 14,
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
                        color: active ? colors.primary : colors.textPrimary,
                      }}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <PrimaryButton label="Save Profile" loading={savingProfile} onPress={handleSaveProfile} />
        </View>
      </BottomSheet>

      {/* Notification Preferences Sheet */}
      <BottomSheet
        visible={prefsSheetOpen}
        onClose={() => setPrefsSheetOpen(false)}
        title="Notification Preferences"
        description="Persisted across web and mobile."
      >
        <View style={{ gap: 14, paddingBottom: 14 }}>
          <View
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
          >
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyMedium,
                fontSize: 14,
                color: colors.textPrimary,
              }}
            >
              Daily focus reminder
            </Text>
            <Switch value={dailyReminder} onValueChange={setDailyReminder} />
          </View>
          {dailyReminder ? (
            <Input
              label="Reminder Time (HH:MM)"
              value={reminderTime}
              onChangeText={setReminderTime}
              placeholder="09:00"
            />
          ) : null}
          <View
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
          >
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyMedium,
                fontSize: 14,
                color: colors.textPrimary,
              }}
            >
              Weekly progress summary
            </Text>
            <Switch value={weeklySummary} onValueChange={setWeeklySummary} />
          </View>
          <View
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
          >
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyMedium,
                fontSize: 14,
                color: colors.textPrimary,
              }}
            >
              Milestone & badge alerts
            </Text>
            <Switch value={milestoneAlerts} onValueChange={setMilestoneAlerts} />
          </View>
          <PrimaryButton label="Save Preferences" loading={savingPrefs} onPress={handleSavePrefs} />
        </View>
      </BottomSheet>

      {/* Password Update Sheet */}
      <BottomSheet
        visible={passwordSheetOpen}
        onClose={() => setPasswordSheetOpen(false)}
        title="Update Password"
        description="Choose a strong password (minimum 8 characters)."
      >
        <View style={{ gap: 12, paddingBottom: 14 }}>
          <Input
            label="New Password"
            secureTextEntry
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="Minimum 8 characters"
          />
          <Input
            label="Confirm Password"
            secureTextEntry
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Re-enter password"
          />
          <PrimaryButton
            label="Update Password"
            loading={savingPassword}
            onPress={handleSavePassword}
          />
        </View>
      </BottomSheet>

      {/* Confirm Sign Out Sheet */}
      <BottomSheet
        visible={signOutSheetOpen}
        onClose={() => {
          if (!signingOut) setSignOutSheetOpen(false);
        }}
        title="Log out of NxtStep?"
        description="You will need to sign back in to access your roadmap, daily tasks, and AI Mentor."
      >
        <View style={{ gap: 10, paddingBottom: 14 }}>
          <PrimaryButton
            label={signingOut ? "Signing out..." : "Confirm Log out"}
            loading={signingOut}
            icon={<LogOut size={16} color={colors.primaryForeground} />}
            onPress={handleSignOut}
            style={{ backgroundColor: colors.error }}
          />
          <SecondaryButton
            label="Cancel"
            disabled={signingOut}
            onPress={() => setSignOutSheetOpen(false)}
          />
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}
