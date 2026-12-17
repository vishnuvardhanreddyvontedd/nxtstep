"use client";

import {
  getPriorityBadgeTone,
  type AchievementCardModel,
  type GoalCardModel,
  type RoadmapCardModel,
  type StatCardModel,
  type TaskCardModel,
} from "@nxtstep/design-tokens";
import { motion } from "framer-motion";
import { Award, Calendar, Check, Clock, Layers, MapPin, Target } from "lucide-react";
import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ProgressBar, ProgressRing } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
  className,
}: StatCardModel & {
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("relative overflow-hidden", className)}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardDescription className="text-xs font-medium text-muted-foreground">
            {label}
          </CardDescription>
          {icon ? (
            <span
              className={cn(
                "flex size-8 items-center justify-center rounded-[10px] border border-border bg-elevated",
                tone === "progress" && "border-progress-accent/60 bg-progress-accent/30",
                tone === "highlight" && "border-highlight/60 bg-highlight/30",
              )}
            >
              {icon}
            </span>
          ) : null}
        </div>
        <CardTitle className="font-heading text-2xl font-semibold tracking-tight tabular-nums sm:text-[28px]">
          {value}
        </CardTitle>
      </CardHeader>
      {hint ? (
        <CardContent>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </CardContent>
      ) : null}
    </Card>
  );
}

export function GoalCard({
  goal,
  actions,
  onSelect,
  className,
}: {
  goal: GoalCardModel;
  actions?: React.ReactNode;
  onSelect?: () => void;
  className?: string;
}) {
  return (
    <Card
      interactive={Boolean(onSelect)}
      className={cn("flex flex-col justify-between", className)}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={goal.statusLabel === "Completed" ? "progress" : "default"}>
                {goal.statusLabel}
              </Badge>
              {goal.category ? <Badge variant="neutral">{goal.category}</Badge> : null}
            </div>
            <CardTitle className="truncate pt-1">{goal.title}</CardTitle>
          </div>
          <ProgressRing value={goal.progressPercent} size={52} strokeWidth={5} tone="mint" />
        </div>
        {goal.description ? (
          <CardDescription className="line-clamp-2">{goal.description}</CardDescription>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-3">
        <ProgressBar value={goal.progressPercent} tone="mint" />
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Target className="size-3.5 text-primary" />
            <span className="tabular-nums">{goal.progressPercent}% complete</span>
          </span>
          {goal.targetDate ? (
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Calendar className="size-3.5" />
              {goal.targetDate}
            </span>
          ) : null}
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
            {actions}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function RoadmapCard({
  roadmap,
  action,
  className,
}: {
  roadmap: RoadmapCardModel;
  action?: React.ReactNode;
  className?: string;
}) {
  const pct =
    roadmap.milestoneCount > 0
      ? Math.round((roadmap.completedMilestones / roadmap.milestoneCount) * 100)
      : 0;

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <ProgressRing value={pct} size={64} strokeWidth={6} tone="brand" />
            <div className="space-y-1">
              <CardTitle className="text-lg">{roadmap.title}</CardTitle>
              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Layers className="size-3.5 text-primary" />
                  {roadmap.phaseCount} phases
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5 text-cyan" />
                  {roadmap.completedMilestones}/{roadmap.milestoneCount} milestones
                </span>
                {roadmap.totalEstimatedDays ? (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3.5" />
                    {roadmap.totalEstimatedDays} days
                  </span>
                ) : null}
              </div>
            </div>
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      </CardHeader>
      <CardContent>
        <ProgressBar value={pct} tone="mint" />
      </CardContent>
    </Card>
  );
}

export function TaskCard({
  task,
  onToggle,
  onOpenDetail,
  disabled = false,
  className,
}: {
  task: TaskCardModel;
  onToggle?: () => void;
  onOpenDetail?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  const priorityTone = getPriorityBadgeTone(task.priority);

  return (
    <div
      className={cn(
        "group flex items-center justify-between gap-3 rounded-[14px] border border-border bg-card px-4 py-3 transition-colors duration-150 hover:border-primary/35",
        task.completed && "bg-elevated/60",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          disabled={disabled || !onToggle}
          onClick={onToggle}
          aria-label={
            task.completed ? `Mark "${task.title}" incomplete` : `Complete "${task.title}"`
          }
          className={cn(
            "flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all duration-150",
            task.completed
              ? "border-primary bg-primary text-primary-foreground"
              : "border-input bg-card hover:border-primary",
          )}
        >
          {task.completed ? (
            <motion.span
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.16 }}
            >
              <Check className="size-3.5 stroke-[2.5]" />
            </motion.span>
          ) : null}
        </button>

        <button
          type="button"
          onClick={onOpenDetail}
          disabled={!onOpenDetail}
          className={cn(
            "min-w-0 flex-1 text-left",
            onOpenDetail ? "cursor-pointer" : "cursor-default",
          )}
        >
          <p
            className={cn(
              "truncate text-sm font-medium transition-colors",
              task.completed ? "text-muted-foreground line-through" : "text-foreground",
            )}
          >
            {task.title}
          </p>
          {task.dueLabel ? (
            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">{task.dueLabel}</p>
          ) : null}
        </button>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {task.estimatedMinutes ? (
          <Badge variant="neutral" className="tabular-nums">
            {task.estimatedMinutes}m
          </Badge>
        ) : null}
        <Badge variant={priorityTone}>{task.priority}</Badge>
      </div>
    </div>
  );
}

export function AchievementCard({
  achievement,
  className,
}: {
  achievement: AchievementCardModel;
  className?: string;
}) {
  return (
    <motion.div
      whileHover={achievement.unlocked ? { y: -2 } : undefined}
      transition={{ duration: 0.18 }}
    >
      <Card
        className={cn(
          achievement.unlocked
            ? "border-highlight/80 bg-highlight/15 dark:bg-highlight/10"
            : "opacity-75",
          className,
        )}
      >
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "flex size-10 items-center justify-center rounded-[12px] border",
                  achievement.unlocked
                    ? "border-highlight bg-highlight/45 text-foreground"
                    : "border-border bg-elevated text-muted-foreground",
                )}
              >
                <Award className="size-5" />
              </div>
              <div>
                <CardTitle className="text-sm">{achievement.title}</CardTitle>
                <CardDescription className="text-xs">{achievement.description}</CardDescription>
              </div>
            </div>
            <Badge variant={achievement.unlocked ? "highlight" : "neutral"}>
              +{achievement.xpReward} XP
            </Badge>
          </div>
        </CardHeader>
      </Card>
    </motion.div>
  );
}
