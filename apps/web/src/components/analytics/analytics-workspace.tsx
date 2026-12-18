"use client";

import type { UserProfile, XpSource } from "@nxtstep/shared";
import {
  Activity,
  Award,
  CheckCircle2,
  Flame,
  Footprints,
  Gauge,
  Lock,
  Map as MapIcon,
  Plus,
  Sparkles,
  Target,
  ThumbsUp,
  TrendingUp,
  Trophy,
} from "lucide-react";
import * as React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  PageTransition,
  PendingLink,
  ProgressBar,
  SectionHeader,
  buttonVariants,
} from "@/components/design-system";
import type { AnalyticsPageData } from "@/lib/data/analytics";
import { cn } from "@/lib/utils";

type ActivityGranularity = "daily" | "weekly" | "monthly";
type ActivityMetric = "tasksCompleted" | "minutesLogged";

const XP_SOURCE_LABELS: Record<XpSource, string> = {
  task_completed: "Tasks",
  milestone_completed: "Milestones",
  goal_completed: "Goals",
  achievement_unlocked: "Achievements",
  streak_bonus: "Streaks",
};

function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem > 0 ? `${hours}h ${rem}m` : `${hours}h`;
}

function renderAchievementIcon(iconName: string, unlocked: boolean) {
  const className = cn("size-5", unlocked ? "text-foreground" : "text-muted-foreground");
  switch (iconName) {
    case "Footprints":
      return <Footprints className={className} />;
    case "Map":
      return <MapIcon className={className} />;
    case "Flame":
      return <Flame className={className} />;
    case "CheckCircle2":
      return <CheckCircle2 className={className} />;
    case "Trophy":
      return <Trophy className={className} />;
    case "Target":
      return <Target className={className} />;
    default:
      return <Award className={className} />;
  }
}

export function AnalyticsWorkspace({
  profile,
  data,
}: {
  profile: UserProfile;
  data: AnalyticsPageData;
}) {
  const [granularity, setGranularity] = React.useState<ActivityGranularity>("daily");
  const [metric, setMetric] = React.useState<ActivityMetric>("tasksCompleted");

  const rawSeries =
    granularity === "daily"
      ? data.dailyActivity30
      : granularity === "weekly"
        ? data.weeklyTrends6
        : data.monthlyProgress6;

  const activeSeries = rawSeries.map((item) => ({
    label: item.label,
    tasksCompleted: item.tasksCompleted,
    minutesLogged: item.minutesLogged,
  }));

  const hasAnyActivity = data.dailyActivity30.some(
    (point) => point.tasksCompleted > 0 || point.minutesLogged > 0 || point.xpEarned > 0,
  );
  const hasXpHistory = data.recentXpTransactions.length > 0;
  const xpSources = (Object.keys(XP_SOURCE_LABELS) as XpSource[]).filter(
    (source) => data.xpBySource[source] > 0,
  );
  const recent6Days = data.dailyActivity30.slice(-6);
  const peakRecentTasks = Math.max(1, ...recent6Days.map((d) => d.tasksCompleted));
  const bestStreakPct = Math.min(
    100,
    Math.max(14, Math.round((Math.max(1, profile.longestStreak) / 30) * 100)),
  );
  const currentStreakPct = Math.min(
    100,
    Math.max(12, Math.round((Math.max(1, profile.currentStreak) / 30) * 100)),
  );
  const consistencyPct = Math.min(100, Math.max(10, data.consistency30.consistencyRatePercent));
  const levelTicksLit = Math.round((data.levelProgress.progressPercent / 100) * 24);
  const xpToNextLevel = Math.max(0, data.levelProgress.nextLevelXp - data.levelProgress.totalXp);

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6">
      <SectionHeader
        eyebrow="Growth Telemetry"
        title="Analytics & Gamification"
        description="Track daily momentum, weekly consistency, monthly output, XP progression, and milestone achievements."
        action={
          <PendingLink
            href="/tasks"
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "rounded-full",
            })}
          >
            Log Today&apos;s Tasks
          </PendingLink>
        }
      />

      {/* 6-Card Bento Analytics Grid matching Mobile & Landing Bento UI */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {/* 1. Pace Benchmark Card */}
        <Card className="flex flex-col justify-between rounded-[24px] p-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-[14px] border border-border bg-background px-4 py-3 shadow-xs">
              <span className="text-xs font-medium text-foreground">30d Consistency</span>
              <span className="inline-flex items-center gap-1 font-heading text-sm font-bold text-foreground tabular-nums">
                <span className="text-success">▲</span>
                {data.consistency30.consistencyRatePercent}%
              </span>
            </div>

            <div className="space-y-2.5 rounded-[16px] border border-border bg-background/85 p-3.5">
              <div className="flex items-center gap-2">
                <div className="h-5 flex-1 overflow-hidden rounded-full bg-elevated p-0.5">
                  <div
                    className="h-full rounded-full bg-secondary-surface/70"
                    style={{ width: `${consistencyPct}%` }}
                  />
                </div>
                <span className="w-12 text-right text-[10px] font-medium text-muted-foreground tabular-nums">
                  {data.consistency30.activeDays}d
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative h-6 flex-1 overflow-hidden rounded-full bg-elevated">
                  <div
                    className="flex h-full items-center justify-between rounded-full bg-primary px-2.5 text-[10px] font-semibold text-primary-foreground transition-all"
                    style={{ width: `${currentStreakPct}%` }}
                  >
                    <span>Now</span>
                    <span className="size-2.5 rounded-full border-2 border-white bg-primary" />
                  </div>
                </div>
                <span className="w-12 text-right text-[10px] font-semibold text-foreground tabular-nums">
                  {profile.currentStreak}d
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative h-6 flex-1 overflow-hidden rounded-full bg-elevated">
                  <div
                    className="flex h-full items-center justify-between rounded-full bg-[#F97316] px-2.5 text-[10px] font-semibold text-white transition-all"
                    style={{ width: `${bestStreakPct}%` }}
                  >
                    <span>Best</span>
                    <span className="size-2.5 rounded-full border-2 border-white bg-[#F97316]" />
                  </div>
                </div>
                <span className="w-12 text-right text-[10px] font-semibold text-foreground tabular-nums">
                  {profile.longestStreak}d
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 rounded-[14px] border border-border bg-background px-3.5 py-2.5 shadow-xs">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
                <ThumbsUp className="size-3.5" />
              </span>
              <p className="text-[11px] leading-snug text-muted-foreground">
                {data.consistency30.activeDays > 0
                  ? `${data.consistency30.activeDays} active days with avg ${data.consistency30.avgTasksPerActiveDay} tasks/day.`
                  : "Complete a task today to start your 30-day consistency baseline."}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <h3 className="font-heading text-base font-semibold text-foreground">Benchmark</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Compare current streak and active days against your best record.
            </p>
          </div>
        </Card>

        {/* 2. Goals Progress Capsule */}
        <Card className="flex flex-col justify-between rounded-[24px] p-6">
          <div className="rounded-[18px] border border-border bg-background p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-muted-foreground">Goal Completion</span>
              <span className="font-heading text-sm font-bold text-foreground tabular-nums">
                {data.goalSummary.averageProgressPercent}%
              </span>
            </div>

            <div className="mt-4 flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
              <span className="font-semibold text-foreground">
                {data.goalSummary.completedTasks} / {data.goalSummary.totalTasks} tasks
              </span>
              <span>{data.goalSummary.activeCount} active</span>
            </div>

            <div className="relative mt-2 flex h-5 items-center rounded-full bg-elevated px-1.5">
              <div className="flex w-full items-center justify-between px-2">
                {[0, 1, 2, 3, 4, 5, 6].map((dot) => (
                  <span key={dot} className="size-1 rounded-full bg-border" />
                ))}
              </div>
              <div
                className="absolute left-0.5 flex h-4 items-center justify-end rounded-full bg-primary pr-1 shadow-xs transition-all"
                style={{
                  width: `${Math.max(10, data.goalSummary.averageProgressPercent)}%`,
                }}
              >
                <span className="size-2.5 rounded-full border-2 border-white bg-[#F97316]" />
              </div>
            </div>
          </div>

          <div className="mt-5">
            <h3 className="font-heading text-base font-semibold text-foreground">Goals</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {data.goalSummary.activeCount} active · {data.goalSummary.completedCount} completed ·{" "}
              {data.goalSummary.pausedCount} paused across your workspace.
            </p>
          </div>
        </Card>

        {/* 3. Focus Insights Card */}
        <Card className="flex flex-col justify-between rounded-[24px] p-6">
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-[14px] border border-border bg-background p-2.5 shadow-xs">
                <Activity className="size-3.5 text-primary" />
                <p className="mt-1.5 font-heading text-sm font-bold text-foreground tabular-nums">
                  {data.goalSummary.taskCompletionRatePercent}%
                </p>
                <p className="text-[10px] text-muted-foreground">Task rate</p>
              </div>
              <div className="rounded-[14px] border border-border bg-background p-2.5 shadow-xs">
                <Flame className="size-3.5 text-[#F97316]" />
                <p className="mt-1.5 font-heading text-sm font-bold text-foreground tabular-nums">
                  {profile.longestStreak}d
                </p>
                <p className="text-[10px] text-muted-foreground">Best streak</p>
              </div>
              <div className="rounded-[14px] border border-border bg-background p-2.5 shadow-xs">
                <Trophy className="size-3.5 text-primary" />
                <p className="mt-1.5 font-heading text-sm font-bold text-foreground tabular-nums">
                  {formatDuration(data.totalFocusMinutes)}
                </p>
                <p className="text-[10px] text-muted-foreground">Focus</p>
              </div>
            </div>

            <div className="flex justify-center py-0.5">
              <div className="flex size-11 items-center justify-center rounded-full border border-primary/25 bg-background shadow-[0_6px_20px_rgba(117,101,232,0.16)]">
                <Sparkles className="size-5 text-primary" />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-[14px] border border-border bg-background px-3.5 py-2.5 shadow-xs">
              <div>
                <p className="text-xs font-medium text-foreground">Recent 6-day pulse</p>
                <span className="mt-0.5 inline-block rounded-full bg-primary/12 px-2 py-0.5 text-[10px] font-semibold text-primary tabular-nums">
                  {recent6Days.reduce((s, d) => s + d.tasksCompleted, 0)} tasks
                </span>
              </div>
              <div className="flex h-9 items-end gap-1.5">
                {recent6Days.map((day) => {
                  const h =
                    day.tasksCompleted > 0
                      ? Math.max(22, Math.round((day.tasksCompleted / peakRecentTasks) * 100))
                      : 16;
                  const isPeak = day.tasksCompleted > 0 && day.tasksCompleted === peakRecentTasks;
                  return (
                    <span
                      key={day.date}
                      title={`${day.label}: ${day.tasksCompleted} tasks`}
                      style={{ height: `${h}%` }}
                      className={cn(
                        "w-2.5 rounded-t-[4px]",
                        isPeak ? "bg-[#F97316]" : "bg-elevated",
                      )}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-5">
            <h3 className="font-heading text-base font-semibold text-foreground">Focus Insights</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Completion rate, focus minutes logged, and 6-day study rhythm.
            </p>
          </div>
        </Card>

        {/* 4. Control Centre (Recent XP & Activity Stream) */}
        <Card className="flex flex-col justify-between rounded-[24px] p-6">
          <div className="space-y-2.5">
            {data.recentXpTransactions.length === 0 ? (
              <div className="rounded-[14px] border border-dashed border-border bg-background p-4 text-center text-xs text-muted-foreground">
                Complete a task or save a roadmap to see live XP events here.
              </div>
            ) : (
              data.recentXpTransactions.slice(0, 3).map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-2.5 rounded-[14px] border border-border bg-background px-3.5 py-2.5 shadow-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-foreground">
                      {tx.description}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {XP_SOURCE_LABELS[tx.source]} · {tx.createdAt.slice(0, 10)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-primary/12 px-2 py-0.5 font-heading text-[11px] font-semibold text-primary tabular-nums">
                    +{tx.amount}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="mt-5">
            <h3 className="font-heading text-base font-semibold text-foreground">Control Centre</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Latest XP rewards and milestone events across web and mobile.
            </p>
          </div>
        </Card>

        {/* 5. Dashboards (Hero XP + Segmented Level Meter) */}
        <Card className="flex flex-col justify-between rounded-[24px] p-6">
          <div className="rounded-[18px] border border-border bg-background p-4 shadow-xs">
            <div className="text-center">
              <p className="font-heading text-2xl font-bold text-foreground tabular-nums">
                {data.levelProgress.totalXp.toLocaleString()} XP
              </p>
              <p className="text-[11px] text-muted-foreground">
                Level {data.levelProgress.level} workspace total
              </p>
            </div>

            <div className="mt-4">
              <div className="flex items-baseline justify-between text-xs tabular-nums">
                <span className="font-heading font-bold text-foreground">
                  {data.levelProgress.progressPercent}%{" "}
                  <span className="font-normal text-muted-foreground">
                    to Lvl {data.levelProgress.level + 1}
                  </span>
                </span>
                <span className="text-[10px] font-medium text-primary">
                  {data.levelProgress.nextLevelXp} XP goal
                </span>
              </div>
              <div className="mt-2 flex gap-[3px]">
                {Array.from({ length: 24 }).map((_, idx) => (
                  <span
                    key={idx}
                    className={cn(
                      "h-3.5 flex-1 rounded-[2px]",
                      idx < levelTicksLit ? "bg-[#F97316]" : "bg-[#F97316]/20",
                    )}
                  />
                ))}
              </div>
            </div>

            <div className="mt-3.5 flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
              <span>{data.levelProgress.currentLevelXp} XP tier start</span>
              <span>{xpToNextLevel} XP remaining</span>
            </div>
          </div>

          <div className="mt-5">
            <h3 className="font-heading text-base font-semibold text-foreground">XP Velocity</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Segmented progression bar toward your next workspace level.
            </p>
          </div>
        </Card>

        {/* 6. Forecast & Achievements Hub */}
        <Card className="flex flex-col justify-between rounded-[24px] p-6">
          <div className="relative flex h-44 items-center justify-center rounded-[18px] border border-border bg-background/85">
            <span className="absolute size-32 rounded-full border border-border/60" />
            <span className="absolute size-20 rounded-full border border-border/80" />

            <div className="relative z-10 flex size-12 items-center justify-center rounded-full border border-border bg-card shadow-sm">
              <Gauge className="size-5 text-[#F97316]" />
              <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-primary text-white">
                <Plus className="size-3" />
              </span>
            </div>

            <div className="absolute top-4 left-4 flex items-center gap-1.5 rounded-[10px] border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground shadow-xs tabular-nums">
              <TrendingUp className="size-3 text-primary" />
              {xpToNextLevel} XP left
            </div>

            <div className="absolute top-5 right-4 flex items-center gap-1.5 rounded-[10px] border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground shadow-xs tabular-nums">
              <Award className="size-3 text-primary" />
              {data.unlockedAchievementsCount}/{data.achievements.length} Badges
            </div>

            <div className="absolute right-6 bottom-4 flex items-center gap-1.5 rounded-[10px] border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground shadow-xs tabular-nums">
              <Sparkles className="size-3 text-[#F97316]" />
              Level {data.levelProgress.level}
            </div>
          </div>

          <div className="mt-5">
            <h3 className="font-heading text-base font-semibold text-foreground">Forecast</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Remaining XP to level up and unlocked achievement milestones.
            </p>
          </div>
        </Card>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Daily / Weekly / Monthly Activity Chart */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Activity Trends</CardTitle>
                <CardDescription>
                  {granularity === "daily"
                    ? "Last 30 days"
                    : granularity === "weekly"
                      ? "Last 6 weeks"
                      : "Last 6 months"}
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(["daily", "weekly", "monthly"] as ActivityGranularity[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setGranularity(mode)}
                    className={cn(
                      "rounded-[8px] px-2.5 py-1 text-xs font-medium capitalize transition-colors",
                      granularity === mode
                        ? "bg-primary text-primary-foreground"
                        : "border border-border bg-background text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMetric("tasksCompleted")}
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                  metric === "tasksCompleted"
                    ? "bg-elevated text-foreground ring-1 ring-border"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Tasks Completed
              </button>
              <button
                type="button"
                onClick={() => setMetric("minutesLogged")}
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                  metric === "minutesLogged"
                    ? "bg-elevated text-foreground ring-1 ring-border"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Focus Minutes
              </button>
            </div>
          </CardHeader>
          <CardContent>
            {!hasAnyActivity ? (
              <EmptyState
                icon={<TrendingUp className="size-4" />}
                title="No activity logged yet"
                description="Complete your first task to populate daily, weekly, and monthly productivity trends."
              />
            ) : (
              <div className="h-64 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activeSeries} margin={{ top: 6, right: 6, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      stroke="var(--muted-foreground)"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      interval={granularity === "daily" ? 4 : 0}
                    />
                    <YAxis
                      allowDecimals={false}
                      stroke="var(--muted-foreground)"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: "var(--elevated)", opacity: 0.45 }}
                      contentStyle={{
                        backgroundColor: "var(--card)",
                        borderColor: "var(--border)",
                        borderRadius: "10px",
                        color: "var(--foreground)",
                        fontSize: "12px",
                      }}
                    />
                    <Bar
                      dataKey={metric}
                      name={metric === "tasksCompleted" ? "Tasks Completed" : "Minutes Logged"}
                      fill={
                        metric === "tasksCompleted" ? "var(--primary)" : "var(--progress-accent)"
                      }
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Cumulative XP History Chart */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle>XP Progression</CardTitle>
                <CardDescription>Cumulative XP across the last 30 days</CardDescription>
              </div>
              <Badge variant="default" className="tabular-nums">
                {profile.totalXp} XP
              </Badge>
            </div>
            {xpSources.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {xpSources.map((source) => (
                  <Badge key={source} variant="neutral" className="text-[11px] tabular-nums">
                    {XP_SOURCE_LABELS[source]}: +{data.xpBySource[source]}
                  </Badge>
                ))}
              </div>
            ) : null}
          </CardHeader>
          <CardContent>
            {!hasXpHistory ? (
              <EmptyState
                icon={<Trophy className="size-4" />}
                title="No XP earned yet"
                description="Complete tasks, unlock roadmaps, or reach milestones to start building XP history."
              />
            ) : (
              <div className="h-64 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data.xpHistory30}
                    margin={{ top: 6, right: 6, left: -12, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="xpAreaGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="var(--primary)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      stroke="var(--muted-foreground)"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      interval={4}
                    />
                    <YAxis
                      allowDecimals={false}
                      stroke="var(--muted-foreground)"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--card)",
                        borderColor: "var(--border)",
                        borderRadius: "10px",
                        color: "var(--foreground)",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="cumulativeXp"
                      name="Cumulative XP"
                      stroke="var(--primary)"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#xpAreaGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 30-Day Consistency Strip + Goal Completion Breakdown */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle>30-Day Consistency</CardTitle>
            <CardDescription>Daily completion cadence over the past month</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-10 gap-1.5" role="list" aria-label="30-day heatmap">
              {data.dailyActivity30.map((day) => {
                const level =
                  day.tasksCompleted >= 4
                    ? "bg-primary border-primary"
                    : day.tasksCompleted >= 2
                      ? "bg-primary/65 border-primary/70"
                      : day.tasksCompleted >= 1 || day.minutesLogged > 0
                        ? "bg-progress-accent border-progress-accent"
                        : "bg-elevated border-border";
                return (
                  <div
                    key={day.date}
                    role="listitem"
                    title={`${day.date}: ${day.tasksCompleted} tasks · ${day.minutesLogged}m · +${day.xpEarned} XP`}
                    className={cn("aspect-square rounded-[5px] border transition-colors", level)}
                  />
                );
              })}
            </div>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>30 days ago</span>
              <div className="flex items-center gap-1.5">
                <span>Less</span>
                <span className="size-2.5 rounded-[3px] border border-border bg-elevated" />
                <span className="size-2.5 rounded-[3px] bg-progress-accent" />
                <span className="size-2.5 rounded-[3px] bg-primary/65" />
                <span className="size-2.5 rounded-[3px] bg-primary" />
                <span>More</span>
              </div>
              <span>Today</span>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>Goal Completion Breakdown</CardTitle>
                <CardDescription>
                  {data.goalSummary.activeCount} active · {data.goalSummary.completedCount}{" "}
                  completed · {data.goalSummary.pausedCount} paused
                </CardDescription>
              </div>
              <Badge variant="progress" className="tabular-nums">
                Avg {data.goalSummary.averageProgressPercent}%
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.goalSummary.goals.length === 0 ? (
              <EmptyState
                icon={<Target className="size-4" />}
                title="No goals tracked yet"
                description="Create a goal to monitor milestone completion and task progress."
                action={
                  <PendingLink
                    href="/goals"
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                      className: "rounded-full",
                    })}
                  >
                    Create Goal
                  </PendingLink>
                }
              />
            ) : (
              data.goalSummary.goals.slice(0, 6).map((goal) => (
                <div
                  key={goal.goalId}
                  className="space-y-2 rounded-[12px] border border-border bg-background p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium text-foreground">
                      {goal.title}
                    </span>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {goal.completedTasks}/{goal.totalTasks} tasks
                      </span>
                      <Badge
                        variant={
                          goal.status === "completed"
                            ? "progress"
                            : goal.status === "paused"
                              ? "neutral"
                              : "default"
                        }
                      >
                        {goal.progressPercent}%
                      </Badge>
                    </div>
                  </div>
                  <ProgressBar
                    value={goal.progressPercent}
                    tone={goal.status === "completed" ? "mint" : "brand"}
                  />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Achievements Showcase */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Achievements & Milestones</CardTitle>
              <CardDescription>
                Unlock badges through streaks, completed tasks, saved roadmaps, and finished goals
              </CardDescription>
            </div>
            <Badge variant="highlight" className="tabular-nums">
              {data.unlockedAchievementsCount} of {data.achievements.length} unlocked
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {data.achievements.length === 0 ? (
            <EmptyState
              icon={<Award className="size-4" />}
              title="Achievement catalog unavailable"
              description="Achievements will appear here once database seed data is available."
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {data.achievements.map((item) => (
                <div
                  key={item.achievement.id}
                  className={cn(
                    "flex flex-col justify-between gap-3 rounded-[14px] border p-4 transition-colors",
                    item.unlocked
                      ? "border-highlight/80 bg-highlight/15 dark:bg-highlight/10"
                      : "border-border bg-background/60",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          "flex size-10 shrink-0 items-center justify-center rounded-[12px] border",
                          item.unlocked
                            ? "border-highlight bg-highlight/45"
                            : "border-border bg-elevated",
                        )}
                      >
                        {item.unlocked ? (
                          renderAchievementIcon(item.achievement.iconName, true)
                        ) : (
                          <Lock className="size-4 text-muted-foreground" />
                        )}
                      </div>
                      <div>
                        <p className="font-heading text-sm font-semibold text-foreground">
                          {item.achievement.title}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {item.achievement.description}
                        </p>
                      </div>
                    </div>
                    <Badge variant={item.unlocked ? "highlight" : "neutral"} className="shrink-0">
                      +{item.achievement.xpReward} XP
                    </Badge>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
                      <span>
                        {item.unlocked && item.unlockedAt
                          ? `Unlocked ${item.unlockedAt.slice(0, 10)}`
                          : `Progress: ${item.currentValue}/${item.targetValue}`}
                      </span>
                      <span>{item.progressPercent}%</span>
                    </div>
                    <ProgressBar
                      value={item.progressPercent}
                      tone={item.unlocked ? "mint" : "brand"}
                      className="h-1.5"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* XP Ledger */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle>XP History</CardTitle>
          <CardDescription>
            Most recent XP rewards across tasks, milestones, and goals
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.recentXpTransactions.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="size-4" />}
              title="No XP events yet"
              description="Every completed task, milestone, or unlocked achievement is recorded here."
            />
          ) : (
            <div className="divide-y divide-border rounded-[12px] border border-border bg-background">
              {data.recentXpTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="truncate font-medium text-foreground">{tx.description}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Badge variant="neutral" className="text-[10px]">
                        {XP_SOURCE_LABELS[tx.source]}
                      </Badge>
                      <span className="tabular-nums">{tx.createdAt.slice(0, 10)}</span>
                    </div>
                  </div>
                  <span className="font-heading text-sm font-semibold text-primary tabular-nums">
                    +{tx.amount} XP
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </PageTransition>
  );
}
