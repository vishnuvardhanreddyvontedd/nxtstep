"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type {
  LearningStyle,
  SkillLevel,
  ThemePreference,
  UserPreferences,
  UserProfile,
} from "@nxtstep/shared";
import {
  profileUpdateSchema,
  resetPasswordSchema,
  type ProfileUpdateInput,
  type ResetPasswordInput,
} from "@nxtstep/validation";
import {
  Bell,
  Camera,
  Download,
  KeyRound,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  Save,
  Shield,
  Sun,
  Trash2,
  User,
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useForm } from "react-hook-form";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  Input,
  Modal,
  PageTransition,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
  SuccessBanner,
  Textarea,
} from "@/components/design-system";
import { useTheme } from "@/components/theme-provider";
import {
  exportUserDataAction,
  saveAvatarPathAction,
  updatePreferencesAction,
  updateProfileSettingsAction,
} from "@/lib/actions/settings";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const SKILL_OPTIONS: { value: SkillLevel; label: string }[] = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

const LEARNING_STYLE_OPTIONS: { value: LearningStyle; label: string }[] = [
  { value: "hands_on", label: "Hands-on Projects" },
  { value: "reading", label: "Reading & Docs" },
  { value: "video", label: "Video Lessons" },
  { value: "mixed", label: "Mixed Format" },
];

const THEME_OPTIONS: { value: ThemePreference; label: string; icon: React.ReactNode }[] = [
  { value: "light", label: "Light", icon: <Sun className="size-4" /> },
  { value: "dark", label: "Dark", icon: <Moon className="size-4" /> },
  { value: "system", label: "System", icon: <Monitor className="size-4" /> },
];

const ALLOWED_AVATAR_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export function SettingsWorkspace({
  initialProfile,
  initialPreferences,
}: {
  initialProfile: UserProfile;
  initialPreferences: UserPreferences;
}) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const [avatarUrl, setAvatarUrl] = React.useState<string | null>(initialProfile.avatarUrl);
  const [avatarBusy, setAvatarBusy] = React.useState(false);

  const [prefs, setPrefs] = React.useState<UserPreferences>(initialPreferences);
  const [prefsBusy, setPrefsBusy] = React.useState(false);
  const [exportBusy, setExportBusy] = React.useState(false);
  const [signOutAllBusy, setSignOutAllBusy] = React.useState(false);
  const [confirmSignOutAllOpen, setConfirmSignOutAllOpen] = React.useState(false);

  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const profileForm = useForm<ProfileUpdateInput>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      fullName: initialProfile.fullName ?? "",
      primaryGoal: initialProfile.primaryGoal ?? "",
      skillLevel: initialProfile.skillLevel ?? "beginner",
      dailyMinutesAvailable: initialProfile.dailyMinutesAvailable ?? 60,
      targetCompletionDate: initialProfile.targetCompletionDate ?? null,
      learningStyle: initialProfile.learningStyle ?? "hands_on",
      currentExperience: initialProfile.currentExperience ?? "",
    },
  });

  const passwordForm = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const displayName = initialProfile.fullName ?? initialProfile.email;

  const clearFeedback = () => {
    setStatusMessage(null);
    setErrorMessage(null);
  };

  const handleSaveProfile = profileForm.handleSubmit(async (values) => {
    clearFeedback();
    const cleaned: ProfileUpdateInput = {
      ...values,
      targetCompletionDate: values.targetCompletionDate ? values.targetCompletionDate : null,
      currentExperience: values.currentExperience ? values.currentExperience : null,
    };
    const res = await updateProfileSettingsAction(cleaned);
    if (!res.ok) {
      setErrorMessage(res.error);
      return;
    }
    setStatusMessage("Profile settings saved.");
    router.refresh();
  });

  const handleAvatarSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    clearFeedback();

    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      setErrorMessage("Please upload a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setErrorMessage("Avatar image must be 2 MB or smaller.");
      return;
    }

    setAvatarBusy(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const extension =
        file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const storagePath = `${initialProfile.id}/avatar-${Date.now()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(storagePath, file, { contentType: file.type, upsert: true });

      if (uploadError) {
        setErrorMessage(uploadError.message);
        return;
      }

      const saveRes = await saveAvatarPathAction(storagePath);
      if (!saveRes.ok) {
        setErrorMessage(saveRes.error);
        return;
      }

      setAvatarUrl(saveRes.data.avatarUrl);
      setStatusMessage("Profile photo updated.");
      router.refresh();
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleRemoveAvatar = async () => {
    clearFeedback();
    setAvatarBusy(true);
    const res = await saveAvatarPathAction(null);
    setAvatarBusy(false);

    if (!res.ok) {
      setErrorMessage(res.error);
      return;
    }

    setAvatarUrl(null);
    setStatusMessage("Profile photo removed.");
    router.refresh();
  };

  const handleThemeSelect = async (
    nextTheme: ThemePreference,
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    clearFeedback();
    const rect = event.currentTarget.getBoundingClientRect();
    setTheme(nextTheme, {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });

    setPrefs((prev) => ({ ...prev, theme: nextTheme }));
    const res = await updatePreferencesAction({ theme: nextTheme });
    if (!res.ok) {
      setErrorMessage(res.error);
      return;
    }
    setStatusMessage(`Appearance set to ${nextTheme}.`);
  };

  const handleSaveNotifications = async (event: React.FormEvent) => {
    event.preventDefault();
    clearFeedback();
    setPrefsBusy(true);

    const res = await updatePreferencesAction({
      dailyReminderEnabled: prefs.dailyReminderEnabled,
      dailyReminderTime: prefs.dailyReminderTime ?? null,
      weeklySummaryEnabled: prefs.weeklySummaryEnabled,
      milestoneAlertsEnabled: prefs.milestoneAlertsEnabled,
    });

    setPrefsBusy(false);

    if (!res.ok) {
      setErrorMessage(res.error);
      return;
    }

    setPrefs(res.data);
    setStatusMessage("Notification preferences saved.");
  };

  const handlePasswordUpdate = passwordForm.handleSubmit(async (values) => {
    clearFeedback();
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.updateUser({
      password: values.password,
    });

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    passwordForm.reset();
    setStatusMessage("Password updated successfully.");
  });

  const handleExportData = async () => {
    clearFeedback();
    setExportBusy(true);
    const res = await exportUserDataAction();
    setExportBusy(false);

    if (!res.ok) {
      setErrorMessage(res.error);
      return;
    }

    const blob = new Blob([res.data.json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = res.data.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatusMessage(`Exported ${res.data.filename}.`);
  };

  const handleSignOutAllSessions = async () => {
    clearFeedback();
    setSignOutAllBusy(true);
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signOut({ scope: "global" });

    if (error) {
      setSignOutAllBusy(false);
      setErrorMessage(error.message);
      return;
    }

    router.push("/login");
    router.refresh();
  };

  return (
    <PageTransition className="mx-auto max-w-4xl space-y-6">
      <SectionHeader
        eyebrow="Workspace Preferences"
        title="Settings"
        description="Manage your profile, avatar, appearance theme, notification cadence, and account security."
      />

      {errorMessage ? <ErrorState message={errorMessage} /> : null}
      {statusMessage ? <SuccessBanner message={statusMessage} /> : null}

      {/* Profile Management */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <User className="size-4 text-primary" />
            <div>
              <CardTitle>Profile Management</CardTitle>
              <CardDescription>
                Personal details used across your goals, roadmaps, and AI Mentor context
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Avatar Upload */}
          <div className="flex flex-col gap-4 rounded-[14px] border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <Avatar name={displayName} src={avatarUrl} size="lg" />
              <div>
                <p className="font-heading text-sm font-semibold text-foreground">{displayName}</p>
                <p className="text-xs text-muted-foreground">{initialProfile.email}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  JPG, PNG, or WebP up to 2 MB (stored privately in Supabase Storage)
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleAvatarSelected}
              />
              <SecondaryButton
                type="button"
                size="sm"
                disabled={avatarBusy}
                onClick={() => fileInputRef.current?.click()}
              >
                {avatarBusy ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Camera className="size-3.5" />
                )}
                <span>{avatarUrl ? "Change Photo" : "Upload Photo"}</span>
              </SecondaryButton>
              {avatarUrl ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={avatarBusy}
                  onClick={handleRemoveAvatar}
                >
                  <Trash2 className="size-3.5" />
                  <span>Remove</span>
                </Button>
              ) : null}
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground" htmlFor="settings-full-name">
                  Full Name
                </label>
                <Input id="settings-full-name" {...profileForm.register("fullName")} />
                {profileForm.formState.errors.fullName ? (
                  <p className="text-xs text-destructive">
                    {profileForm.formState.errors.fullName.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <label
                  className="text-xs font-medium text-foreground"
                  htmlFor="settings-target-date"
                >
                  Target Completion Date
                </label>
                <Input
                  id="settings-target-date"
                  type="date"
                  {...profileForm.register("targetCompletionDate")}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                className="text-xs font-medium text-foreground"
                htmlFor="settings-primary-goal"
              >
                Primary Focus Goal
              </label>
              <Input id="settings-primary-goal" {...profileForm.register("primaryGoal")} />
              {profileForm.formState.errors.primaryGoal ? (
                <p className="text-xs text-destructive">
                  {profileForm.formState.errors.primaryGoal.message}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label
                  className="text-xs font-medium text-foreground"
                  htmlFor="settings-skill-level"
                >
                  Skill Level
                </label>
                <select
                  id="settings-skill-level"
                  className="flex h-10 w-full rounded-[12px] border border-input bg-background px-3 text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  {...profileForm.register("skillLevel")}
                >
                  {SKILL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  className="text-xs font-medium text-foreground"
                  htmlFor="settings-learning-style"
                >
                  Learning Style
                </label>
                <select
                  id="settings-learning-style"
                  className="flex h-10 w-full rounded-[12px] border border-input bg-background px-3 text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  {...profileForm.register("learningStyle")}
                >
                  {LEARNING_STYLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  className="text-xs font-medium text-foreground"
                  htmlFor="settings-daily-minutes"
                >
                  Daily Focus (minutes)
                </label>
                <Input
                  id="settings-daily-minutes"
                  type="number"
                  min={15}
                  max={720}
                  {...profileForm.register("dailyMinutesAvailable", { valueAsNumber: true })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground" htmlFor="settings-experience">
                Background & Experience
              </label>
              <Textarea
                id="settings-experience"
                rows={3}
                placeholder="Share your current stack, experience, or context..."
                {...profileForm.register("currentExperience")}
              />
            </div>

            <div className="flex justify-end">
              <PrimaryButton type="submit" disabled={profileForm.formState.isSubmitting}>
                {profileForm.formState.isSubmitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                <span>Save Profile</span>
              </PrimaryButton>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Theme Selection */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <Sun className="size-4 text-primary" />
            <div>
              <CardTitle>Theme Selection</CardTitle>
              <CardDescription>
                Choose Light, Dark, or match your operating system preference
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {THEME_OPTIONS.map((option) => {
              const active = theme === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={(event) => handleThemeSelect(option.value, event)}
                  aria-pressed={active}
                  className={cn(
                    "flex items-center justify-between rounded-[14px] border px-4 py-3 text-sm font-medium transition-colors",
                    active
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    {option.icon}
                    <span>{option.label}</span>
                  </span>
                  {active ? <Badge variant="default">Active</Badge> : null}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Notification Preferences */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <Bell className="size-4 text-primary" />
            <div>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>
                Control daily study reminders, milestone alerts, and weekly summary digests
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveNotifications} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-border bg-background p-4">
              <div>
                <p className="text-sm font-medium text-foreground">Daily focus reminder</p>
                <p className="text-xs text-muted-foreground">
                  Prompt yourself to check off scheduled roadmap tasks each day
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Input
                  type="time"
                  aria-label="Daily reminder time"
                  value={prefs.dailyReminderTime ?? "09:00"}
                  disabled={!prefs.dailyReminderEnabled}
                  onChange={(e) =>
                    setPrefs((prev) => ({ ...prev, dailyReminderTime: e.target.value }))
                  }
                  className="w-32"
                />
                <input
                  type="checkbox"
                  aria-label="Enable daily focus reminder"
                  checked={prefs.dailyReminderEnabled}
                  onChange={(e) =>
                    setPrefs((prev) => ({ ...prev, dailyReminderEnabled: e.target.checked }))
                  }
                  className="size-4 accent-primary"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-[12px] border border-border bg-background p-4">
              <div>
                <p className="text-sm font-medium text-foreground">Weekly progress summary</p>
                <p className="text-xs text-muted-foreground">
                  Recap completed tasks, streak consistency, and XP earned each week
                </p>
              </div>
              <input
                type="checkbox"
                aria-label="Enable weekly progress summary"
                checked={prefs.weeklySummaryEnabled}
                onChange={(e) =>
                  setPrefs((prev) => ({ ...prev, weeklySummaryEnabled: e.target.checked }))
                }
                className="size-4 accent-primary"
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-[12px] border border-border bg-background p-4">
              <div>
                <p className="text-sm font-medium text-foreground">Milestone & badge alerts</p>
                <p className="text-xs text-muted-foreground">
                  Highlight upcoming target dates and newly unlocked achievements
                </p>
              </div>
              <input
                type="checkbox"
                aria-label="Enable milestone and badge alerts"
                checked={prefs.milestoneAlertsEnabled}
                onChange={(e) =>
                  setPrefs((prev) => ({ ...prev, milestoneAlertsEnabled: e.target.checked }))
                }
                className="size-4 accent-primary"
              />
            </div>

            <div className="flex justify-end">
              <PrimaryButton type="submit" disabled={prefsBusy}>
                {prefsBusy ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                <span>Save Preferences</span>
              </PrimaryButton>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Password & Account Settings */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <KeyRound className="size-4 text-primary" />
              <div>
                <CardTitle>Password Management</CardTitle>
                <CardDescription>Update your account password securely</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordUpdate} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground" htmlFor="new-password">
                  New Password
                </label>
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
                  {...passwordForm.register("password")}
                />
                {passwordForm.formState.errors.password ? (
                  <p className="text-xs text-destructive">
                    {passwordForm.formState.errors.password.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground" htmlFor="confirm-password">
                  Confirm New Password
                </label>
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Re-enter new password"
                  {...passwordForm.register("confirmPassword")}
                />
                {passwordForm.formState.errors.confirmPassword ? (
                  <p className="text-xs text-destructive">
                    {passwordForm.formState.errors.confirmPassword.message}
                  </p>
                ) : null}
              </div>

              <PrimaryButton type="submit" disabled={passwordForm.formState.isSubmitting}>
                {passwordForm.formState.isSubmitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <KeyRound className="size-4" />
                )}
                <span>Update Password</span>
              </PrimaryButton>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <Shield className="size-4 text-primary" />
              <div>
                <CardTitle>Account Settings</CardTitle>
                <CardDescription>
                  Account metadata, data export, and session controls
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2 rounded-[12px] border border-border bg-background p-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Account Email</span>
                <span className="font-medium text-foreground">{initialProfile.email}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Member Since</span>
                <span className="font-medium text-foreground tabular-nums">
                  {initialProfile.createdAt.slice(0, 10)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Onboarding</span>
                <Badge variant={initialProfile.onboardingCompleted ? "progress" : "neutral"}>
                  {initialProfile.onboardingCompleted ? "Completed" : "Pending"}
                </Badge>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <SecondaryButton
                type="button"
                disabled={exportBusy}
                onClick={handleExportData}
                className="w-full justify-center"
              >
                {exportBusy ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Download className="size-4" />
                )}
                <span>Export Account Data (JSON)</span>
              </SecondaryButton>

              <Button
                type="button"
                variant="outline"
                disabled={signOutAllBusy}
                onClick={() => setConfirmSignOutAllOpen(true)}
                className="w-full justify-center border-destructive/40 text-destructive hover:bg-destructive/10"
              >
                {signOutAllBusy ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <LogOut className="size-4" />
                )}
                <span>Sign Out All Devices</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Modal
        open={confirmSignOutAllOpen}
        onClose={() => {
          if (!signOutAllBusy) setConfirmSignOutAllOpen(false);
        }}
        title="Sign out of all devices?"
        description="This will end your active NxtStep session in this browser and on any signed-in mobile devices."
      >
        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={signOutAllBusy}
            onClick={() => setConfirmSignOutAllOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={signOutAllBusy}
            onClick={() => void handleSignOutAllSessions()}
          >
            {signOutAllBusy ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <LogOut className="size-4" />
            )}
            <span>{signOutAllBusy ? "Signing out..." : "Sign Out All Devices"}</span>
          </Button>
        </div>
      </Modal>
    </PageTransition>
  );
}
