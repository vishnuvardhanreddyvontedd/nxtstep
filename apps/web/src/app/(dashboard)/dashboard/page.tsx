import { getLevelProgress } from "@nxtstep/shared";
import {
  ArrowRight,
  Bot,
  CalendarClock,
  CheckCircle2,
  Flame,
  Flag,
  Map,
  Target,
  Trophy,
} from "lucide-react";
import { redirect } from "next/navigation";
import { TodayTasksCard } from "@/components/dashboard/today-tasks-card";
import { WeeklyActivityChart } from "@/components/dashboard/weekly-activity-chart";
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
  StatCard,
  buttonVariants,
} from "@/components/design-system";
import { getAuthenticatedProfile } from "@/lib/auth/profile";
import { getDashboardData } from "@/lib/data/dashboard";

export default async function DashboardPage() {
  const auth = await getAuthenticatedProfile();
  if (!auth?.profile) {
    redirect("/login");
  }

  const { profile } = auth;
  const data = await getDashboardData(auth.userId);
  const firstName = profile.fullName?.split(" ")[0] ?? "Builder";
  const levelInfo = getLevelProgress(profile.totalXp);
  const primaryGoal = data.activeGoals[0] ?? data.goals[0] ?? null;

  const dailyProgressPercent =
    data.todayTasks.length > 0
      ? Math.round((data.completedTodayCount / data.todayTasks.length) * 100)
      : 0;

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6">
      {/* Greeting & Active Goal Header */}
      <div className="relative flex flex-col gap-4 overflow-hidden rounded-[20px] border border-border bg-card p-5 shadow-[0_2px_6px_rgba(23,23,23,0.04),0_12px_32px_rgba(23,23,23,0.06)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_10px_28px_rgba(0,0,0,0.34)] sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div aria-hidden="true" className="nxt-mesh-strip absolute inset-x-0 top-0 h-1" />
        <div className="space-y-1.5">
          <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
            Welcome back, {firstName}
          </p>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {primaryGoal ? primaryGoal.title : "Set your next growth milestone"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {primaryGoal
              ? `Target date: ${primaryGoal.targetDate ?? "Flexible"} · ${primaryGoal.progressPercent}% complete`
              : (profile.primaryGoal ?? "Create a goal and generate an AI roadmap to get started.")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <PendingLink
            href="/roadmap"
            className={buttonVariants({
              variant: "default",
              size: "sm",
              className: "rounded-full",
            })}
          >
            <Map className="size-4" />
            AI Roadmap
          </PendingLink>
          <PendingLink
            href="/goals"
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "rounded-full",
            })}
          >
            <Target className="size-4" />
            Manage Goals
          </PendingLink>
        </div>
      </div>

      {/* 4 Key KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active Goals"
          value={data.activeGoals.length}
          hint={`${data.goals.length} total tracked`}
          icon={<Target className="size-4 text-primary" />}
        />

        <StatCard
          label="Daily Progress"
          value={`${data.completedTodayCount}/${data.todayTasks.length}`}
          hint={`${dailyProgressPercent}% of today's focus`}
          tone="progress"
          icon={<CheckCircle2 className="size-4 text-success" />}
        />

        <StatCard
          label="Current Streak"
          value={`${profile.currentStreak} days`}
          hint={`Best streak: ${profile.longestStreak} days`}
          tone="highlight"
          icon={<Flame className="size-4 text-warning" />}
        />

        <StatCard
          label={`Total XP · Level ${levelInfo.level}`}
          value={`${profile.totalXp} XP`}
          hint={`${levelInfo.progressPercent}% toward Level ${levelInfo.level + 1}`}
          icon={<Trophy className="size-4 text-primary" />}
        />
      </div>

      {/* Main Grid: Today's Tasks + Weekly Activity Chart */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <TodayTasksCard initialTasks={data.todayTasks} />
        <div className="space-y-4">
          <WeeklyActivityChart data={data.weeklyActivity} />

          {/* AI Mentor Recommendation Panel */}
          <Card className="border-highlight/80 bg-highlight/15 dark:bg-highlight/10">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5 font-semibold text-foreground">
                <Bot className="size-4 text-primary" />
                AI Mentor Panel
              </CardDescription>
              <CardTitle className="text-sm">Ready for your next step</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs leading-relaxed text-muted-foreground">
                {primaryGoal
                  ? `Focused on "${primaryGoal.title}". Ask your AI Mentor for technical explanations, debugging help, or next actions tailored to your roadmap.`
                  : "Create a goal or generate a roadmap to unlock goal-aware AI Mentor recommendations."}
              </p>
              <PendingLink
                href="/mentor"
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className: "rounded-full",
                })}
              >
                Open AI Mentor
                <ArrowRight className="size-3.5" />
              </PendingLink>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Bottom Row: Active Goals, Upcoming Milestones & Recent Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle>Active Goals</CardTitle>
              <PendingLink
                href="/goals"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                View all
              </PendingLink>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.activeGoals.length === 0 ? (
              <EmptyState
                icon={<Target className="size-4" />}
                title="No active goals"
                description="Create or resume a goal to track progress here."
              />
            ) : (
              data.activeGoals.slice(0, 4).map((goal) => (
                <div
                  key={goal.id}
                  className="space-y-1.5 rounded-[14px] border border-border bg-background/60 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium text-foreground">{goal.title}</p>
                    <span className="shrink-0 text-xs font-semibold text-foreground tabular-nums">
                      {goal.progressPercent}%
                    </span>
                  </div>
                  <ProgressBar value={goal.progressPercent} tone="mint" className="h-1.5" />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle>Upcoming Milestones</CardTitle>
              <PendingLink
                href="/roadmap"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                Roadmap
              </PendingLink>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.upcomingMilestones.length === 0 ? (
              <EmptyState
                icon={<Flag className="size-4" />}
                title="No upcoming milestones"
                description="Generate an AI roadmap to populate weekly milestones."
              />
            ) : (
              data.upcomingMilestones.map((milestone) => (
                <div
                  key={milestone.id}
                  className="flex items-start justify-between gap-2 rounded-[14px] border border-border bg-background/60 p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-foreground">{milestone.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                      {milestone.targetDate ? `Target ${milestone.targetDate}` : "In roadmap"}
                    </p>
                  </div>
                  <Badge variant="neutral">Pending</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle>Recent Activity</CardTitle>
              <PendingLink
                href="/analytics"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                Analytics
              </PendingLink>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.recentXpTransactions.length === 0 ? (
              <EmptyState
                icon={<CalendarClock className="size-4" />}
                title="No recent activity yet"
                description="Complete a task to earn XP and start your activity log."
              />
            ) : (
              data.recentXpTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-2 rounded-[14px] border border-border bg-background/60 p-3"
                >
                  <p className="truncate text-xs font-medium text-foreground">{tx.description}</p>
                  <Badge variant="progress" className="shrink-0 tabular-nums">
                    +{tx.amount} XP
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}
