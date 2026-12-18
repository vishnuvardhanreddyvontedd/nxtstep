"use client";

import type { Task } from "@nxtstep/shared";
import { Check, CheckSquare, Map, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  PendingLink,
  ProgressBar,
  buttonVariants,
} from "@/components/design-system";
import { toggleDashboardTaskAction } from "@/lib/actions/dashboard-tasks";
import { cn } from "@/lib/utils";

export function TodayTasksCard({ initialTasks }: { initialTasks: Task[] }) {
  const router = useRouter();
  const [localOverrides, setLocalOverrides] = React.useState<Record<string, Task>>({});
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const taskQueuesRef = React.useRef<Record<string, Promise<void>>>({});
  const pendingCountsRef = React.useRef<Record<string, number>>({});

  const tasks = initialTasks.map((serverTask) => {
    const override = localOverrides[serverTask.id];
    if (override && override.updatedAt >= serverTask.updatedAt) {
      return override;
    }
    return serverTask;
  });

  const completedCount = tasks.filter((t) => t.status === "completed").length;
  const progressPercent = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const handleToggle = (task: Task) => {
    const nextComplete = task.status !== "completed";
    const nowIso = new Date().toISOString();
    const optimisticTask: Task = {
      ...task,
      status: nextComplete ? "completed" : "todo",
      completedAt: nextComplete ? nowIso : null,
      updatedAt: nowIso,
    };

    setErrorMsg(null);
    setLocalOverrides((prev) => ({ ...prev, [task.id]: optimisticTask }));
    pendingCountsRef.current[task.id] = (pendingCountsRef.current[task.id] ?? 0) + 1;

    const prevChain = taskQueuesRef.current[task.id] ?? Promise.resolve();
    taskQueuesRef.current[task.id] = prevChain.then(async () => {
      try {
        const res = await toggleDashboardTaskAction(task.id, nextComplete);
        pendingCountsRef.current[task.id] = Math.max(
          0,
          (pendingCountsRef.current[task.id] ?? 1) - 1,
        );

        if (!res.ok) {
          if (pendingCountsRef.current[task.id] === 0) {
            setLocalOverrides((prev) => {
              const next = { ...prev };
              delete next[task.id];
              return next;
            });
          }
          setErrorMsg(res.error);
          return;
        }

        if (pendingCountsRef.current[task.id] === 0) {
          setLocalOverrides((prev) => ({ ...prev, [res.data.id]: res.data }));
          React.startTransition(() => {
            router.refresh();
          });
        }
      } catch {
        pendingCountsRef.current[task.id] = Math.max(
          0,
          (pendingCountsRef.current[task.id] ?? 1) - 1,
        );
      }
    });
  };

  return (
    <Card className="lg:col-span-2">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Today&apos;s Tasks</CardTitle>
            <CardDescription>Due today or pending action</CardDescription>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-muted-foreground tabular-nums">
              {completedCount}/{tasks.length} done ({progressPercent}%)
            </span>
            <PendingLink
              href="/tasks"
              className={buttonVariants({ variant: "outline", size: "sm", className: "rounded-full" })}
            >
              View All
            </PendingLink>
          </div>
        </div>
        <ProgressBar value={progressPercent} tone="mint" className="mt-2" />
      </CardHeader>

      <CardContent className="space-y-2.5">
        {errorMsg ? <ErrorState message={errorMsg} /> : null}

        {tasks.length === 0 ? (
          <EmptyState
            icon={<CheckSquare className="size-5" />}
            title="No tasks scheduled for today"
            description="Generate an AI roadmap for your goal or add your next focus task."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <PendingLink
                  href="/roadmap"
                  className={buttonVariants({
                    variant: "default",
                    size: "sm",
                    className: "rounded-full",
                  })}
                >
                  <Map className="size-3.5" />
                  Generate Roadmap
                </PendingLink>
                <PendingLink
                  href="/tasks"
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                    className: "rounded-full",
                  })}
                >
                  <Plus className="size-3.5" />
                  Add Task
                </PendingLink>
              </div>
            }
          />
        ) : (
          tasks.slice(0, 8).map((task) => {
            const isDone = task.status === "completed";
            return (
              <button
                key={task.id}
                type="button"
                onClick={() => handleToggle(task)}
                className={cn(
                  "flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-border px-3.5 py-3 text-left transition-colors duration-150 hover:border-primary/40",
                  isDone ? "bg-elevated/60" : "bg-background/60 hover:bg-elevated/40",
                )}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                      isDone
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-input bg-card",
                    )}
                  >
                    {isDone ? <Check className="size-3 stroke-[2.5]" /> : null}
                  </span>
                  <div>
                    <p
                      className={cn(
                        "text-sm",
                        isDone
                          ? "text-muted-foreground line-through"
                          : "font-medium text-foreground",
                      )}
                    >
                      {task.title}
                    </p>
                    {task.dueDate ? (
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        Due {task.dueDate}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Badge
                    variant={
                      task.priority === "urgent"
                        ? "error"
                        : task.priority === "high"
                          ? "warning"
                          : "neutral"
                    }
                  >
                    {task.priority}
                  </Badge>
                  <span className="text-xs font-medium text-muted-foreground tabular-nums">
                    +{task.xpReward} XP
                  </span>
                </div>
              </button>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
