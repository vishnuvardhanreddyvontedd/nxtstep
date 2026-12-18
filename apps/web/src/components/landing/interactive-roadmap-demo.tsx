"use client";

import { ArrowRight, Check, Clock } from "lucide-react";
import { PendingLink } from "@/components/ui/pending-link";
import * as React from "react";
import { ProgressBar, ProgressRing } from "@/components/design-system";
import { cn } from "@/lib/utils";

interface DemoTask {
  id: string;
  title: string;
  minutes: number;
  done: boolean;
}

interface DemoPhase {
  id: string;
  label: string;
  title: string;
  days: number;
  tasks: DemoTask[];
}

interface DemoTrack {
  id: string;
  label: string;
  cadence: string;
  phases: DemoPhase[];
}

const INITIAL_TRACKS: DemoTrack[] = [
  {
    id: "react",
    label: "React Engineer",
    cadence: "90 days · 60m/day",
    phases: [
      {
        id: "r-p1",
        label: "Phase 01",
        title: "Modern JS & TypeScript Foundations",
        days: 25,
        tasks: [
          {
            id: "r1",
            title: "Master discriminated unions & strict generics",
            minutes: 35,
            done: true,
          },
          {
            id: "r2",
            title: "Build async data utilities without external libs",
            minutes: 25,
            done: true,
          },
          {
            id: "r3",
            title: "Write pure Vitest unit tests for domain utils",
            minutes: 30,
            done: false,
          },
        ],
      },
      {
        id: "r-p2",
        label: "Phase 02",
        title: "React Architecture, Forms & Validation",
        days: 35,
        tasks: [
          {
            id: "r4",
            title: "Build custom hooks with predictable cleanup",
            minutes: 30,
            done: true,
          },
          {
            id: "r5",
            title: "Wire React Hook Form + Zod schema contracts",
            minutes: 25,
            done: false,
          },
          {
            id: "r6",
            title: "Optimize App Router server/client boundaries",
            minutes: 35,
            done: false,
          },
        ],
      },
      {
        id: "r-p3",
        label: "Phase 03",
        title: "Production Polish & Portfolio Ship",
        days: 30,
        tasks: [
          {
            id: "r7",
            title: "Add accessible keyboard & reduced-motion support",
            minutes: 25,
            done: false,
          },
          { id: "r8", title: "Benchmark bundle size & deploy preview", minutes: 30, done: false },
        ],
      },
    ],
  },
  {
    id: "fullstack",
    label: "Full-Stack TypeScript",
    cadence: "60 days · 45m/day",
    phases: [
      {
        id: "f-p1",
        label: "Phase 01",
        title: "PostgreSQL Modeling & Row-Level Security",
        days: 20,
        tasks: [
          { id: "f1", title: "Normalize goals, milestones & task tables", minutes: 30, done: true },
          {
            id: "f2",
            title: "Enforce per-user RLS policies with auth.uid()",
            minutes: 25,
            done: true,
          },
        ],
      },
      {
        id: "f-p2",
        label: "Phase 02",
        title: "Server APIs & Structured AI Output",
        days: 25,
        tasks: [
          { id: "f3", title: "Keep LLM secrets strictly server-side", minutes: 20, done: true },
          {
            id: "f4",
            title: "Validate structured JSON responses with Zod",
            minutes: 25,
            done: false,
          },
        ],
      },
      {
        id: "f-p3",
        label: "Phase 03",
        title: "Cross-Platform Contracts & Monitoring",
        days: 15,
        tasks: [
          {
            id: "f5",
            title: "Share validation & API types across workspaces",
            minutes: 25,
            done: false,
          },
          { id: "f6", title: "Add rate limiting and timeout handling", minutes: 20, done: false },
        ],
      },
    ],
  },
  {
    id: "mobile",
    label: "Expo Mobile Builder",
    cadence: "45 days · 45m/day",
    phases: [
      {
        id: "m-p1",
        label: "Phase 01",
        title: "Expo Router & Unified Tokens",
        days: 15,
        tasks: [
          {
            id: "m1",
            title: "Configure bottom tabs with safe-area padding",
            minutes: 25,
            done: true,
          },
          {
            id: "m2",
            title: "Share color & typography tokens from monorepo",
            minutes: 20,
            done: false,
          },
        ],
      },
      {
        id: "m-p2",
        label: "Phase 02",
        title: "Secure Auth & Native Interactions",
        days: 15,
        tasks: [
          {
            id: "m3",
            title: "Persist Supabase tokens in Expo SecureStore",
            minutes: 25,
            done: false,
          },
          {
            id: "m4",
            title: "Build native bottom sheets for task details",
            minutes: 30,
            done: false,
          },
        ],
      },
      {
        id: "m-p3",
        label: "Phase 03",
        title: "Real-Time Web + Mobile Sync",
        days: 15,
        tasks: [
          {
            id: "m5",
            title: "Verify task completion updates web dashboard",
            minutes: 25,
            done: false,
          },
        ],
      },
    ],
  },
];

export function InteractiveRoadmapDemo() {
  const [tracks, setTracks] = React.useState<DemoTrack[]>(INITIAL_TRACKS);
  const [trackId, setTrackId] = React.useState<string>("react");
  const [phaseIdx, setPhaseIdx] = React.useState<number>(0);

  const track = tracks.find((t) => t.id === trackId) ?? tracks[0]!;
  const safePhaseIdx = Math.min(phaseIdx, track.phases.length - 1);
  const activePhase = track.phases[safePhaseIdx]!;

  const allTasks = track.phases.flatMap((p) => p.tasks);
  const totalDone = allTasks.filter((t) => t.done).length;
  const totalPct = Math.round((totalDone / allTasks.length) * 100);

  const toggleTask = (taskId: string) => {
    setTracks((prev) =>
      prev.map((tr) =>
        tr.id !== track.id
          ? tr
          : {
              ...tr,
              phases: tr.phases.map((ph) => ({
                ...ph,
                tasks: ph.tasks.map((tk) => (tk.id === taskId ? { ...tk, done: !tk.done } : tk)),
              })),
            },
      ),
    );
  };

  return (
    <section id="roadmap-demo" className="border-t border-border bg-elevated/45 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl space-y-2">
            <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Interactive Curriculum
            </p>
            <h2 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Focus on one clean phase at a time.
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {tracks.map((tr) => {
              const selected = tr.id === track.id;
              return (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => {
                    setTrackId(tr.id);
                    setPhaseIdx(0);
                  }}
                  className={cn(
                    "cursor-pointer rounded-full border px-4 py-2 text-xs font-medium transition-all",
                    selected
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tr.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left column: Phase Selector */}
          <div className="space-y-2.5 lg:col-span-4">
            {track.phases.map((phase, idx) => {
              const active = idx === safePhaseIdx;
              const pDone = phase.tasks.filter((t) => t.done).length;
              return (
                <button
                  key={phase.id}
                  type="button"
                  onClick={() => setPhaseIdx(idx)}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between gap-3 rounded-[16px] border p-4 text-left transition-all",
                    active
                      ? "border-foreground/30 bg-card shadow-[0_2px_12px_rgba(23,23,23,0.05)]"
                      : "border-border bg-card/50 hover:bg-card",
                  )}
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      {phase.label} · {phase.days} days
                    </p>
                    <p className="mt-1 truncate font-heading text-sm font-semibold text-foreground">
                      {phase.title}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2.5 py-1 text-xs font-medium tabular-nums",
                      active
                        ? "bg-progress-accent/65 text-[#134E4A]"
                        : "bg-elevated text-muted-foreground",
                    )}
                  >
                    {pDone}/{phase.tasks.length}
                  </span>
                </button>
              );
            })}

            <div className="flex items-center justify-between rounded-[16px] border border-border bg-card p-4">
              <div>
                <p className="text-xs text-muted-foreground">Track completion</p>
                <p className="mt-0.5 font-heading text-sm font-semibold text-foreground">
                  {track.cadence}
                </p>
              </div>
              <ProgressRing value={totalPct} size={52} strokeWidth={5} tone="mint" />
            </div>
          </div>

          {/* Right column: Active Phase Tasks */}
          <div className="rounded-[20px] border border-border bg-card p-5 shadow-[0_2px_16px_rgba(23,23,23,0.04)] sm:p-7 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div>
                <span className="text-xs font-medium text-muted-foreground">
                  {activePhase.label}
                </span>
                <h3 className="mt-0.5 font-heading text-xl font-semibold text-foreground">
                  {activePhase.title}
                </h3>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-elevated px-3 py-1 text-xs font-medium text-foreground tabular-nums">
                <Clock className="size-3.5 text-muted-foreground" />
                {activePhase.days} days planned
              </span>
            </div>

            <div className="mt-5 space-y-2.5">
              {activePhase.tasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => toggleTask(task.id)}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border px-4 py-3.5 text-left transition-all",
                    task.done
                      ? "border-border bg-elevated/65"
                      : "border-border bg-background hover:border-foreground/30",
                  )}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                        task.done
                          ? "border-progress-accent bg-progress-accent text-[#134E4A]"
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
                  <span className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
                    {task.minutes}m
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
              <div className="flex flex-1 items-center gap-3">
                <ProgressBar value={totalPct} tone="mint" className="max-w-xs" />
                <span className="text-xs text-muted-foreground tabular-nums">
                  {totalDone}/{allTasks.length} steps
                </span>
              </div>
              <PendingLink
                href="/register"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground transition-colors hover:text-primary"
              >
                Create your custom roadmap
                <ArrowRight className="size-3.5" />
              </PendingLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
