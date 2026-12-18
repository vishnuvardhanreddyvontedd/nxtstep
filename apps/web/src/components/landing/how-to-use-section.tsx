"use client";

import { animationDurations, animationEasings } from "@nxtstep/design-tokens";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Bot,
  Check,
  CheckSquare,
  Lightbulb,
  Map,
  Smartphone,
  Sparkles,
  Target,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { SectionHeader } from "@/components/design-system";
import { cn } from "@/lib/utils";

type StepId = "goal" | "roadmap" | "tasks" | "mentor" | "sync";

interface GuideStep {
  id: StepId;
  number: string;
  title: string;
  shortDesc: string;
  where: string;
  headline: string;
  summary: string;
  actions: readonly string[];
  tip: string;
  icon: React.ComponentType<{ className?: string }>;
}

const GUIDE_STEPS: readonly GuideStep[] = [
  {
    id: "goal",
    number: "01",
    title: "Create a Goal",
    shortDesc: "Set your skill level, target date, and daily minutes.",
    where: "Sidebar → Goals",
    headline: "Define where you want to go and how much time you have.",
    summary:
      "Start by entering a clear learning or career goal. NxtStep uses your skill level and daily minute budget so the plan fits your real week.",
    actions: [
      "Open Goals and click New Goal (or pick one from Quick Start).",
      "Select Beginner, Intermediate, or Advanced plus a realistic daily time budget (15–480 min).",
      "Add a target date—narrower goals produce sharper, faster roadmaps.",
    ],
    tip: "One focused goal with 45 minutes/day beats three vague goals you never finish.",
    icon: Target,
  },
  {
    id: "roadmap",
    number: "02",
    title: "Generate AI Roadmap",
    shortDesc: "Review phases, milestones, XP, and subtasks before saving.",
    where: "Sidebar → Roadmap",
    headline: "Turn your goal into phases, milestones, and bite-sized subtasks.",
    summary:
      "Click Generate to create a structured curriculum. Switch through phase pills, trim any extra tasks, and save directly to your workspace.",
    actions: [
      "Choose your goal (or type one inline) and click Generate AI Roadmap.",
      "Switch between Phase pills to inspect milestones, task difficulty, XP rewards, and subtasks.",
      "Click Save Roadmap to lock your plan into your live synced workspace.",
    ],
    tip: "Each task is automatically assigned Easy, Medium, or Hard difficulty with matching XP.",
    icon: Map,
  },
  {
    id: "tasks",
    number: "03",
    title: "Tick Subtasks & Earn XP",
    shortDesc: "Check off subtasks individually or complete tasks in one tap.",
    where: "Sidebar → Tasks / Roadmap",
    headline: "Watch milestone progress bars move with every step you finish.",
    summary:
      "Break momentum friction by checking off individual subtasks as you study—or tap the task circle when everything is done.",
    actions: [
      "Check any subtask checkbox to advance the parent task and milestone progress bar immediately.",
      "Tap the outer task circle to complete all remaining subtasks together and claim full XP.",
      "Filter by priority or due date inside Tasks to see what deserves attention today.",
    ],
    tip: "Try clicking the subtasks in the preview on the right to see live progress and XP updates.",
    icon: CheckSquare,
  },
  {
    id: "mentor",
    number: "04",
    title: "Ask AI Mentor",
    shortDesc: "Get answers anchored to your active phase and tasks.",
    where: "Sidebar → AI Mentor",
    headline: "Unblock bugs and study decisions without re-explaining context.",
    summary:
      "NxtStep's AI Mentor already reads your active goal, current phase, and remaining tasks before answering.",
    actions: [
      "Open AI Mentor and click a quick starter prompt or type your own question.",
      "Paste an error message, ask for a concept breakdown, or ask what to tackle in 30 minutes.",
      "Follow the Suggested Next Actions chips to jump straight back into execution.",
    ],
    tip: "Your mentor threads stay saved per goal so you can revisit past explanations anytime.",
    icon: Bot,
  },
  {
    id: "sync",
    number: "05",
    title: "Use Web & Mobile Together",
    shortDesc: "Plan on desktop, check off daily tasks from Android.",
    where: "Web + Expo Mobile App",
    headline: "Two platforms, one shared Supabase workspace.",
    summary:
      "Sign in with the same email and password on both web and mobile. Progress, streaks, subtasks, and XP stay updated across devices.",
    actions: [
      "Generate and organize full roadmaps comfortably on your laptop or desktop browser.",
      "Open the NxtStep mobile app on your commute or study session to tick subtasks on the go.",
      "Track streaks, XP levels, and weekly output in Analytics or your mobile Dashboard.",
    ],
    tip: "Both web and mobile use the exact same account—no manual export or sync button needed.",
    icon: Smartphone,
  },
] as const;

const DEMO_SUBTASKS = [
  { id: "s1", label: "Read layout widget fundamentals (15m)" },
  { id: "s2", label: "Build responsive Flex + Grid card (20m)" },
  { id: "s3", label: "Test dark & light surface contrast (10m)" },
] as const;

const transitionEase = animationEasings.standard;
const transitionDuration = animationDurations.normalMs / 1000;

export function HowToUseSection() {
  const [activeId, setActiveId] = React.useState<StepId>("goal");
  const [checkedSubtasks, setCheckedSubtasks] = React.useState<Record<string, boolean>>({
    s1: true,
    s2: false,
    s3: false,
  });

  const activeStep = GUIDE_STEPS.find((step) => step.id === activeId) ?? GUIDE_STEPS[0]!;
  const ActiveIcon = activeStep.icon;

  const doneCount = DEMO_SUBTASKS.filter((item) => checkedSubtasks[item.id]).length;
  const pct = Math.round((doneCount / DEMO_SUBTASKS.length) * 100);
  const allDone = doneCount === DEMO_SUBTASKS.length;

  function toggleDemoSubtask(id: string) {
    setCheckedSubtasks((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <section id="how-to-use" className="border-t border-border py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeader
            eyebrow="How to Use NxtStep"
            title="Start in five clear steps—no setup maze."
            description="Select any step below to see where to go inside the app and what happens at each stage."
          />
          <Link
            href="/register"
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-elevated sm:self-end"
          >
            Create free account
            <ArrowRight className="size-3.5" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left: Step selector list */}
          <div className="space-y-2.5 lg:col-span-5" role="tablist" aria-label="How to use steps">
            {GUIDE_STEPS.map((step) => {
              const Icon = step.icon;
              const isActive = step.id === activeStep.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveId(step.id)}
                  className={cn(
                    "group flex w-full cursor-pointer items-start gap-3.5 rounded-[18px] border p-4 text-left transition-all duration-150",
                    isActive
                      ? "border-primary/60 bg-card shadow-[0_4px_20px_rgba(117,101,232,0.08)]"
                      : "border-border bg-card/60 hover:border-primary/30 hover:bg-card",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-[12px] transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "bg-elevated text-muted-foreground group-hover:text-foreground",
                    )}
                  >
                    <Icon className="size-4" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-heading text-sm font-semibold text-foreground">
                        <span className="mr-1.5 text-xs text-primary tabular-nums">
                          {step.number}
                        </span>
                        {step.title}
                      </span>
                      <span className="hidden rounded-full bg-elevated px-2 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-flex">
                        {step.where}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {step.shortDesc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Active step walkthrough + live preview */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStep.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: transitionDuration, ease: transitionEase }}
                className="rounded-[24px] border border-border bg-card p-5 shadow-[0_2px_16px_rgba(23,23,23,0.04)] sm:p-7"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 items-center justify-center rounded-[10px] bg-primary/12 text-primary">
                      <ActiveIcon className="size-4" />
                    </span>
                    <div>
                      <p className="text-[11px] font-semibold tracking-wider text-primary uppercase">
                        Step {activeStep.number} · {activeStep.where}
                      </p>
                      <h3 className="font-heading text-lg font-semibold text-foreground sm:text-xl">
                        {activeStep.headline}
                      </h3>
                    </div>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  {activeStep.summary}
                </p>

                {/* Step-by-step instructions */}
                <ol className="mt-5 space-y-2.5">
                  {activeStep.actions.map((action, index) => (
                    <li
                      key={action}
                      className="flex items-start gap-3 rounded-[14px] border border-border/80 bg-background/70 px-3.5 py-2.5 text-sm text-foreground"
                    >
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-elevated font-heading text-[11px] font-semibold text-primary tabular-nums">
                        {index + 1}
                      </span>
                      <span className="leading-relaxed">{action}</span>
                    </li>
                  ))}
                </ol>

                {/* Interactive / Contextual Screen Preview */}
                <div className="mt-5 rounded-[18px] border border-border bg-background p-4">
                  <div className="mb-3 flex items-center justify-between text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                    <span>Inside {activeStep.where}</span>
                    <span className="text-primary">
                      {activeStep.id === "tasks" ? "Interactive preview" : "Live screen view"}
                    </span>
                  </div>

                  {activeStep.id === "goal" ? (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <div className="rounded-[12px] border border-border bg-card p-3 sm:col-span-2">
                        <p className="text-[11px] text-muted-foreground">Goal Title</p>
                        <p className="mt-0.5 font-heading text-sm font-semibold text-foreground">
                          Master Flutter UI &amp; State Management
                        </p>
                      </div>
                      <div className="rounded-[12px] border border-border bg-card p-3">
                        <p className="text-[11px] text-muted-foreground">Daily Budget</p>
                        <p className="mt-0.5 font-heading text-sm font-semibold text-primary tabular-nums">
                          45 min / day
                        </p>
                      </div>
                    </div>
                  ) : null}

                  {activeStep.id === "roadmap" ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-1.5">
                        <span className="rounded-[10px] bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground">
                          Phase 1 · Foundations
                        </span>
                        <span className="rounded-[10px] border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground">
                          Phase 2 · State &amp; APIs
                        </span>
                        <span className="rounded-[10px] border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground">
                          Phase 3 · Testing &amp; Ship
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-border bg-card px-3.5 py-2.5 text-xs">
                        <span className="font-medium text-foreground">
                          Deep Dive into Responsive Layouts
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-full bg-primary/12 px-2 py-0.5 font-medium text-primary">
                            medium
                          </span>
                          <span className="rounded-full bg-highlight/35 px-2 py-0.5 font-medium text-foreground tabular-nums">
                            +57 XP
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {activeStep.id === "tasks" ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-heading text-sm font-semibold text-foreground">
                            Responsive UI Layouts
                          </p>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {doneCount}/{DEMO_SUBTASKS.length} subtasks complete · {pct}%
                          </p>
                        </div>
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-1 text-xs font-medium tabular-nums transition-colors",
                            allDone
                              ? "bg-progress-accent text-[#134E4A]"
                              : "bg-elevated text-muted-foreground",
                          )}
                        >
                          {allDone ? "+57 XP earned" : "+57 XP"}
                        </span>
                      </div>

                      <div className="h-2 w-full overflow-hidden rounded-full bg-elevated">
                        <div
                          className="h-full rounded-full bg-progress-accent transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="space-y-1.5">
                        {DEMO_SUBTASKS.map((sub) => {
                          const checked = Boolean(checkedSubtasks[sub.id]);
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => toggleDemoSubtask(sub.id)}
                              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] border border-border bg-card px-3 py-2 text-left text-xs transition-colors hover:border-primary/40"
                            >
                              <span
                                className={cn(
                                  "flex size-4 shrink-0 items-center justify-center rounded border transition-colors",
                                  checked
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border bg-background",
                                )}
                              >
                                {checked ? <Check className="size-3" /> : null}
                              </span>
                              <span
                                className={cn(
                                  "transition-colors",
                                  checked
                                    ? "text-muted-foreground line-through"
                                    : "text-foreground",
                                )}
                              >
                                {sub.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  {activeStep.id === "mentor" ? (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/12 px-2.5 py-1 font-medium text-primary">
                          <Sparkles className="size-3" />
                          Attached: Phase 1 · Responsive Layouts
                        </span>
                        <span className="text-muted-foreground">Context auto-loaded</span>
                      </div>
                      <div className="rounded-[12px] border border-border bg-card p-3 text-xs leading-relaxed text-foreground">
                        &ldquo;Start with Flex containers for your card row, then test breakpoints
                        at 375px and 1024px before adding animations.&rdquo;
                      </div>
                    </div>
                  ) : null}

                  {activeStep.id === "sync" ? (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div className="rounded-[12px] border border-border bg-card p-3">
                        <p className="text-[11px] font-medium text-muted-foreground">
                          Web App (Desktop)
                        </p>
                        <p className="mt-1 font-heading text-sm font-semibold text-foreground">
                          Level 4 · 495 XP
                        </p>
                        <p className="mt-0.5 text-[11px] text-success">Synced via Supabase</p>
                      </div>
                      <div className="rounded-[12px] border border-border bg-card p-3">
                        <p className="text-[11px] font-medium text-muted-foreground">
                          Expo Mobile (Android)
                        </p>
                        <p className="mt-1 font-heading text-sm font-semibold text-foreground">
                          Level 4 · 495 XP
                        </p>
                        <p className="mt-0.5 text-[11px] text-success">Synced via Supabase</p>
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* Tip + Bottom link */}
                <div className="mt-5 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                    <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-warning" />
                    <span>{activeStep.tip}</span>
                  </p>
                  <Link
                    href="/register"
                    className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-primary transition-opacity hover:opacity-80"
                  >
                    Try it free
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
