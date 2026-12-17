"use client";

import type { UserProfile, XpSource } from "@nxtstep/shared";
import { motion } from "framer-motion";
import {
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Footprints,
  Lock,
  Map as MapIcon,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
} from "lucide-react";
import Link from "next/link";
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
  ProgressBar,
  ProgressRing,
  SectionHeader,
  StatCard,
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

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6">
      <SectionHeader
        eyebrow="Growth Telemetry"
        title="Analytics & Gamification"
        description="Track daily momentum, weekly consistency, monthly output, XP progression, and milestone achievements."
        action={
          <Link href="/tasks" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Log Today&apos;s Tasks
          </Link>
        }
      />

      {/* Level & Gamification Progression Banner */}
      <Card className="border-highlight/75 bg-card">
        <CardContent className="flex flex-col gap-5 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25 }}
            >
              <ProgressRing
                value={data.levelProgress.progressPercent}
                size={76}
                strokeWidth={7}
                tone="brand"
              />
            </motion.div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default">Level {data.levelProgress.level}</Badge>
                <Badge variant="highlight" className="gap-1">
                  <Sparkles className="size-3" />
                  {data.unlockedAchievementsCount}/{data.achievements.length} Badges
                </Badge>
              </div>
              <h2 className="font-heading text-xl font-semibold text-foreground tabular-nums">
                {data.levelProgress.totalXp.toLocaleString()} Total XP
              </h2>
              <p className="text-xs text-muted-foreground tabular-nums">
                {Math.max(0, data.levelProgress.nextLevelXp - data.levelProgress.totalXp)} XP to
                reach Level {data.levelProgress.level + 1} ({data.levelProgress.nextLevelXp} XP)
              </p>
            </div>
          </div>

          <div className="w-full max-w-xs space-y-2">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-muted-foreground">Level {data.levelProgress.level}</span>
              <span className="text-foreground tabular-nums">
                {data.levelProgress.progressPercent}%
              </span>
            </div>
            <ProgressBar value={data.levelProgress.progressPercent} tone="mint" />
            <p className="text-[11px] text-muted-foreground tabular-nums">
              {data.levelProgress.currentLevelXp} XP — {data.levelProgress.nextLevelXp} XP tier
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 4 Core Analytics KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="30-Day Consistency"
          value={`${data.consistency30.consistencyRatePercent}%`}
          hint={`${data.consistency30.activeDays} active days out of 30`}
          tone="progress"
          icon={<TrendingUp className="size-4 text-success" />}
        />
        <StatCard
          label="Tasks Completed"
          value={data.goalSummary.completedTasks}
          hint={`${data.goalSummary.taskCompletionRatePercent}% of ${data.goalSummary.totalTasks} scheduled`}
          icon={<CheckCircle2 className="size-4 text-primary" />}
        />
        <StatCard
          label="Focus Logged"
          value={formatDuration(data.totalFocusMinutes)}
          hint={`Avg ${data.consistency30.avgTasksPerActiveDay} tasks / active day`}
          icon={<Clock className="size-4 text-primary" />}
        />
        <StatCard
          label="Current Streak"
          value={`${profile.currentStreak} days`}
          hint={`Best streak: ${profile.longestStreak} days`}
          tone="highlight"
          icon={<Flame className="size-4 text-warning" />}
        />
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
                  <Link
                    href="/goals"
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    Create Goal
                  </Link>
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
