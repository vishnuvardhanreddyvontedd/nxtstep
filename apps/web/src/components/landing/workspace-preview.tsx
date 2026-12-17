"use client";

import { Check, Flame, Map, Sparkles, Target, Trophy } from "lucide-react";
import * as React from "react";
import { ProgressBar, ProgressRing, SectionHeader } from "@/components/design-system";
import { NxtStepBrand } from "@/components/nxtstep-logo";
import { cn } from "@/lib/utils";

interface SyncTask {
  id: string;
  title: string;
  minutes: number;
  done: boolean;
}

const INITIAL_SYNC_TASKS: SyncTask[] = [
  { id: "s1", title: "Validate roadmap payload with Zod schema", minutes: 25, done: true },
  { id: "s2", title: "Complete Phase 2 state management exercise", minutes: 35, done: false },
  { id: "s3", title: "Log today's focus session on mobile", minutes: 15, done: false },
];

export function WorkspacePreview() {
  const [tasks, setTasks] = React.useState<SyncTask[]>(INITIAL_SYNC_TASKS);

  const toggle = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const doneCount = tasks.filter((t) => t.done).length;
  const pct = Math.round((doneCount / tasks.length) * 100);

  return (
    <section id="preview" className="border-t border-border py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="Two Versions, One Product"
          title="Web depth meets mobile immediacy."
          description="Check any task on either screen below—both desktop web and native Expo mobile share the exact same tokens, typography, and Supabase state."
        />

        {/* Side-by-side Desktop + Mobile Bento */}
        <div className="mt-10 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* Web Workspace Card */}
          <div className="flex flex-col justify-between rounded-[24px] border border-border bg-card p-5 shadow-[0_2px_16px_rgba(23,23,23,0.04)] sm:p-6 lg:col-span-8">
            <div>
              <div className="flex items-center justify-between border-b border-border pb-4">
                <NxtStepBrand size={24} />
                <span className="rounded-full bg-progress-accent/55 px-3 py-1 text-[11px] font-semibold text-[#134E4A]">
                  Web Workspace
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-[16px] bg-elevated/70 p-4">
                  <p className="text-[11px] font-medium text-muted-foreground uppercase">
                    Daily Progress
                  </p>
                  <p className="mt-1.5 font-heading text-2xl font-bold text-foreground tabular-nums">
                    {pct}%
                  </p>
                </div>
                <div className="rounded-[16px] bg-highlight/30 p-4">
                  <p className="flex items-center justify-between text-[11px] font-medium text-muted-foreground uppercase">
                    Streak <Flame className="size-3.5 text-warning" />
                  </p>
                  <p className="mt-1.5 font-heading text-2xl font-bold text-foreground tabular-nums">
                    12 days
                  </p>
                </div>
                <div className="rounded-[16px] bg-progress-accent/35 p-4">
                  <p className="flex items-center justify-between text-[11px] font-medium text-muted-foreground uppercase">
                    Level 4 <Trophy className="size-3.5 text-primary" />
                  </p>
                  <p className="mt-1.5 font-heading text-2xl font-bold text-foreground tabular-nums">
                    1,240 XP
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-2">
                {tasks.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => toggle(task.id)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-border bg-background px-4 py-3 text-left transition-colors hover:border-foreground/30"
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className={cn(
                          "flex size-5 shrink-0 items-center justify-center rounded-full border",
                          task.done
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-input bg-card",
                        )}
                      >
                        {task.done ? <Check className="size-3 stroke-[2.5]" /> : null}
                      </span>
                      <span
                        className={cn(
                          "text-sm font-medium",
                          task.done ? "text-muted-foreground line-through" : "text-foreground",
                        )}
                      >
                        {task.title}
                      </span>
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {task.minutes}m
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-4 border-t border-border pt-4 text-xs text-muted-foreground">
              <span>Live sync simulation across surfaces</span>
              <ProgressBar value={pct} tone="mint" className="max-w-36" />
            </div>
          </div>

          {/* Native Mobile Frame */}
          <div className="flex flex-col justify-between rounded-[28px] border border-border bg-background p-5 shadow-[0_8px_28px_rgba(23,23,23,0.06)] lg:col-span-4">
            <div>
              <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-secondary-surface" />
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                    Expo Mobile
                  </span>
                  <h3 className="font-heading text-lg font-semibold text-foreground">
                    Today&apos;s Focus
                  </h3>
                </div>
                <ProgressRing value={pct} size={50} strokeWidth={5} tone="mint" />
              </div>

              <div className="mt-4 space-y-2">
                {tasks.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => toggle(task.id)}
                    className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-2.5 rounded-[14px] border border-border bg-card px-3.5 py-2.5 text-left"
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          "flex size-5 shrink-0 items-center justify-center rounded-full border",
                          task.done
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-input",
                        )}
                      >
                        {task.done ? <Check className="size-3 stroke-[2.5]" /> : null}
                      </span>
                      <span
                        className={cn(
                          "text-xs font-medium",
                          task.done ? "text-muted-foreground line-through" : "text-foreground",
                        )}
                      >
                        {task.title}
                      </span>
                    </span>
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {task.minutes}m
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-4 gap-1 border-t border-border pt-3 text-center text-[10px] font-medium text-muted-foreground">
              <span className="text-foreground">
                <Target className="mx-auto mb-0.5 size-4 text-primary" />
                Home
              </span>
              <span>
                <Map className="mx-auto mb-0.5 size-4" />
                Roadmap
              </span>
              <span>
                <Check className="mx-auto mb-0.5 size-4" />
                Tasks
              </span>
              <span>
                <Sparkles className="mx-auto mb-0.5 size-4" />
                Mentor
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
