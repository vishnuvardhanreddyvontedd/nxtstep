"use client";

import { animationDurations, animationEasings } from "@nxtstep/design-tokens";
import { motion } from "framer-motion";
import {
  Activity,
  Bot,
  Briefcase,
  Check,
  Flame,
  Gauge,
  Plus,
  Sparkles,
  Target,
  ThumbsUp,
  TrendingUp,
} from "lucide-react";
import * as React from "react";
import { SectionHeader } from "@/components/design-system";
import { cn } from "@/lib/utils";

const springTransition = {
  type: "spring" as const,
  stiffness: 340,
  damping: 26,
};

const cardRevealEase = animationEasings.standard;
const cardRevealDuration = animationDurations.normalMs / 1000;

const BENCHMARK_STATES = [
  {
    label: "Weekly",
    rate: "84%",
    youWidth: 88,
    bestWidth: 68,
    note: "You're outpacing 83% of your target study cadence!",
  },
  {
    label: "Monthly",
    rate: "91%",
    youWidth: 92,
    bestWidth: 74,
    note: "27 active days logged across your 30-day goal cycle.",
  },
  {
    label: "Quarter",
    rate: "79%",
    youWidth: 80,
    bestWidth: 64,
    note: "Consistent 45m/day velocity keeps every milestone on time.",
  },
] as const;

const GOAL_MILESTONES = [
  { phase: "Phase 1 · Foundations", current: "320 XP", target: "500 XP", pct: 64, date: "Day 18" },
  { phase: "Phase 2 · State & APIs", current: "410 XP", target: "500 XP", pct: 82, date: "Day 46" },
  {
    phase: "Phase 3 · Ship & Polish",
    current: "495 XP",
    target: "500 XP",
    pct: 96,
    date: "Day 84",
  },
] as const;

const DASHBOARD_SERIES = {
  Week: {
    xp: "495 XP",
    sub: "Weekly earned momentum",
    ticksLit: 18,
    rating: "1,228",
    max: "/1,500",
    path: "M0 44 C35 42, 55 24, 90 28 C125 32, 150 12, 185 18 C215 24, 238 14, 260 10",
    markerX: "68%",
  },
  Month: {
    xp: "1,840 XP",
    sub: "Monthly cumulative velocity",
    ticksLit: 22,
    rating: "1,640",
    max: "/1,928",
    path: "M0 46 C40 38, 70 40, 105 22 C140 8, 175 26, 210 14 C235 8, 250 10, 260 6",
    markerX: "54%",
  },
  All: {
    xp: "3,420 XP",
    sub: "All-time workspace XP",
    ticksLit: 25,
    rating: "1,890",
    max: "/1,928",
    path: "M0 48 C45 40, 80 34, 120 26 C160 18, 190 14, 225 10 C245 8, 255 6, 260 4",
    markerX: "82%",
  },
} as const;

type DashTab = keyof typeof DASHBOARD_SERIES;

const TRIAL_BARS = [
  [36, 52, 84, 62, 44],
  [48, 78, 58, 92, 66],
  [60, 44, 72, 68, 94],
] as const;

export function FeaturesSection() {
  const [selectedCard, setSelectedCard] = React.useState<string>("dashboards");
  const [benchIdx, setBenchIdx] = React.useState(0);
  const [goalIdx, setGoalIdx] = React.useState(1);
  const [insightIdx, setInsightIdx] = React.useState(0);
  const [dashTab, setDashTab] = React.useState<DashTab>("Month");
  const [feedShift, setFeedShift] = React.useState(false);
  const [forecastExpanded, setForecastExpanded] = React.useState(false);

  const activeBench = BENCHMARK_STATES[benchIdx]!;
  const activeGoal = GOAL_MILESTONES[goalIdx]!;
  const activeDash = DASHBOARD_SERIES[dashTab];
  const activeBars = TRIAL_BARS[insightIdx]!;

  return (
    <section id="features" className="border-t border-border bg-elevated/35 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="Interactive Bento System"
          title="Every metric, milestone, and insight moves with you."
          description="Click any card below to preview how NxtStep brings goals, benchmarks, daily velocity, and forecasts together."
        />

        {/* 6-Card Bento Grid inspired by tactile analytics architecture */}
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {/* Card 1: Pace Benchmark */}
          <motion.div
            role="button"
            tabIndex={0}
            aria-label="Interactive Benchmark Card"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            whileHover={{ y: -5 }}
            whileTap={{ scale: 0.985 }}
            animate={{ y: selectedCard === "benchmark" ? -4 : 0 }}
            transition={{ duration: cardRevealDuration, ease: cardRevealEase }}
            onClick={() => {
              setSelectedCard("benchmark");
              setBenchIdx((prev) => (prev + 1) % BENCHMARK_STATES.length);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedCard("benchmark");
                setBenchIdx((prev) => (prev + 1) % BENCHMARK_STATES.length);
              }
            }}
            className={cn(
              "flex cursor-pointer flex-col justify-between rounded-[24px] border bg-card p-6 transition-shadow select-none",
              selectedCard === "benchmark"
                ? "border-primary/45 shadow-[0_14px_36px_rgba(117,101,232,0.14)]"
                : "border-border shadow-[0_2px_10px_rgba(23,23,23,0.04),0_12px_30px_rgba(23,23,23,0.05)]",
            )}
          >
            <div className="space-y-3">
              {/* Top floating capsule */}
              <div className="flex items-center justify-between rounded-[14px] border border-border bg-background px-4 py-3 shadow-xs">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-foreground">Consistency</span>
                  <span className="rounded-full bg-elevated px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                    {activeBench.label}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 font-heading text-sm font-bold text-foreground tabular-nums">
                  <span className="text-success">▲</span>
                  {activeBench.rate}
                </span>
              </div>

              {/* Striped horizontal comparison panel */}
              <div className="space-y-2.5 rounded-[16px] border border-border bg-background/85 p-3.5">
                <div className="flex items-center gap-2">
                  <div className="h-5 flex-1 rounded-full bg-elevated/80 p-0.5">
                    <div className="h-full w-1/3 rounded-full bg-secondary-surface/65" />
                  </div>
                  <span className="size-2 rounded-full bg-[#F97316]" />
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative h-6 flex-1 overflow-hidden rounded-full bg-elevated">
                    <motion.div
                      animate={{ width: `${activeBench.youWidth}%` }}
                      transition={springTransition}
                      className="flex h-full items-center justify-between rounded-full bg-primary px-2.5 text-[10px] font-semibold text-primary-foreground"
                    >
                      <span>You</span>
                      <span className="size-2.5 rounded-full border-2 border-white bg-primary" />
                    </motion.div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative h-6 flex-1 overflow-hidden rounded-full bg-elevated">
                    <motion.div
                      animate={{ width: `${activeBench.bestWidth}%` }}
                      transition={springTransition}
                      className="flex h-full items-center justify-between rounded-full bg-[#F97316] px-2.5 text-[10px] font-semibold text-white"
                    >
                      <span>Target</span>
                      <span className="size-2.5 rounded-full border-2 border-white bg-[#F97316]" />
                    </motion.div>
                  </div>
                </div>
              </div>

              {/* Bottom floating insight pill */}
              <motion.div
                key={activeBench.note}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="flex items-center gap-2.5 rounded-[14px] border border-border bg-card px-3.5 py-2.5 shadow-sm"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
                  <ThumbsUp className="size-3.5" />
                </span>
                <p className="text-[11px] leading-snug text-muted-foreground">{activeBench.note}</p>
              </motion.div>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-base font-semibold text-foreground">Benchmark</h3>
                <span className="text-[11px] font-medium text-primary">Click to switch</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Compare daily focus, active days, and streak records against your personal target.
              </p>
            </div>
          </motion.div>

          {/* Card 2: Goals Capsule */}
          <motion.div
            role="button"
            tabIndex={0}
            aria-label="Interactive Goals Card"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            whileHover={{ y: -5 }}
            whileTap={{ scale: 0.985 }}
            animate={{ y: selectedCard === "goals" ? -4 : 0 }}
            transition={{ duration: cardRevealDuration, ease: cardRevealEase }}
            onClick={() => {
              setSelectedCard("goals");
              setGoalIdx((prev) => (prev + 1) % GOAL_MILESTONES.length);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedCard("goals");
                setGoalIdx((prev) => (prev + 1) % GOAL_MILESTONES.length);
              }
            }}
            className={cn(
              "flex cursor-pointer flex-col justify-between rounded-[24px] border bg-card p-6 transition-shadow select-none",
              selectedCard === "goals"
                ? "border-primary/45 shadow-[0_14px_36px_rgba(117,101,232,0.14)]"
                : "border-border shadow-[0_2px_10px_rgba(23,23,23,0.04),0_12px_30px_rgba(23,23,23,0.05)]",
            )}
          >
            <div className="rounded-[18px] border border-border bg-background p-4 shadow-xs">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-muted-foreground">{activeGoal.phase}</span>
                <span className="font-heading text-sm font-bold text-foreground tabular-nums">
                  {activeGoal.target}
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
                <span className="font-semibold text-foreground">{activeGoal.current}</span>
                <span>{activeGoal.date}</span>
              </div>

              {/* Dotted track + animated indigo pill */}
              <div className="relative mt-2 flex h-5 items-center rounded-full bg-elevated px-1.5">
                <div className="flex w-full items-center justify-between px-2">
                  {[0, 1, 2, 3, 4, 5, 6].map((dot) => (
                    <span key={dot} className="size-1 rounded-full bg-border" />
                  ))}
                </div>
                <motion.div
                  animate={{ width: `${activeGoal.pct}%` }}
                  transition={springTransition}
                  className="absolute left-0.5 flex h-4 items-center justify-end rounded-full bg-primary pr-1 shadow-xs"
                >
                  <span className="size-2.5 rounded-full border-2 border-white bg-[#F97316]" />
                </motion.div>
              </div>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-base font-semibold text-foreground">Goals</h3>
                <span className="text-[11px] font-medium text-primary">Click to advance</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Track progress across phased milestones and watch completion climb in real time.
              </p>
            </div>
          </motion.div>

          {/* Card 3: Focus Insights */}
          <motion.div
            role="button"
            tabIndex={0}
            aria-label="Interactive Focus Insights Card"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            whileHover={{ y: -5 }}
            whileTap={{ scale: 0.985 }}
            animate={{ y: selectedCard === "insights" ? -4 : 0 }}
            transition={{ duration: cardRevealDuration, ease: cardRevealEase }}
            onClick={() => {
              setSelectedCard("insights");
              setInsightIdx((prev) => (prev + 1) % TRIAL_BARS.length);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedCard("insights");
                setInsightIdx((prev) => (prev + 1) % TRIAL_BARS.length);
              }
            }}
            className={cn(
              "flex cursor-pointer flex-col justify-between rounded-[24px] border bg-card p-6 transition-shadow select-none",
              selectedCard === "insights"
                ? "border-primary/45 shadow-[0_14px_36px_rgba(117,101,232,0.14)]"
                : "border-border shadow-[0_2px_10px_rgba(23,23,23,0.04),0_12px_30px_rgba(23,23,23,0.05)]",
            )}
          >
            <div className="space-y-4">
              {/* 3 floating micro stat tiles */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-[14px] border border-border bg-background p-2.5 shadow-xs">
                  <Activity className="size-3.5 text-primary" />
                  <p className="mt-1.5 font-heading text-sm font-bold text-foreground tabular-nums">
                    {insightIdx === 0 ? "84%" : insightIdx === 1 ? "91%" : "88%"}
                  </p>
                  <p className="text-[10px] text-muted-foreground">Focus rate</p>
                </div>
                <div className="rounded-[14px] border border-border bg-background p-2.5 shadow-xs">
                  <Flame className="size-3.5 text-[#F97316]" />
                  <p className="mt-1.5 font-heading text-sm font-bold text-foreground tabular-nums">
                    {insightIdx === 0 ? "12d" : insightIdx === 1 ? "18d" : "21d"}
                  </p>
                  <p className="text-[10px] text-muted-foreground">Streak</p>
                </div>
                <div className="rounded-[14px] border border-border bg-background p-2.5 shadow-xs">
                  <Target className="size-3.5 text-primary" />
                  <p className="mt-1.5 font-heading text-sm font-bold text-foreground tabular-nums">
                    {insightIdx === 0 ? "48" : insightIdx === 1 ? "64" : "79"}
                  </p>
                  <p className="text-[10px] text-muted-foreground">Tasks done</p>
                </div>
              </div>

              {/* Center circular emblem */}
              <div className="flex justify-center py-1">
                <motion.div
                  animate={{ scale: selectedCard === "insights" ? [1, 1.08, 1] : 1 }}
                  transition={{ duration: 0.35 }}
                  className="flex size-12 items-center justify-center rounded-full border border-primary/25 bg-card shadow-[0_8px_24px_rgba(117,101,232,0.18)]"
                >
                  <Sparkles className="size-5 text-primary" />
                </motion.div>
              </div>

              {/* Bottom floating completion bar mini-card */}
              <div className="flex items-center justify-between gap-3 rounded-[14px] border border-border bg-background px-3.5 py-2.5 shadow-xs">
                <div>
                  <p className="text-xs font-medium text-foreground">Subtask completion</p>
                  <span className="mt-0.5 inline-block rounded-full bg-primary/12 px-2 py-0.5 text-[10px] font-semibold text-primary tabular-nums">
                    {insightIdx === 0 ? "68%" : insightIdx === 1 ? "82%" : "94%"}
                  </span>
                </div>
                <div className="flex h-9 items-end gap-1.5">
                  {activeBars.map((val, idx) => (
                    <motion.span
                      key={idx}
                      animate={{ height: `${val}%` }}
                      transition={springTransition}
                      className={cn(
                        "w-2.5 rounded-t-[4px]",
                        idx === 2 ? "bg-[#F97316]" : "bg-elevated",
                      )}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-base font-semibold text-foreground">
                  Focus Insights
                </h3>
                <span className="text-[11px] font-medium text-primary">Click to refresh</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Spot peak study days, completion cadence, and focus balance at a glance.
              </p>
            </div>
          </motion.div>

          {/* Card 4: Control Centre (Live Activity Feed) */}
          <motion.div
            role="button"
            tabIndex={0}
            aria-label="Interactive Live Activity Card"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            whileHover={{ y: -5 }}
            whileTap={{ scale: 0.985 }}
            animate={{ y: selectedCard === "control" ? -4 : 0 }}
            transition={{ duration: cardRevealDuration, ease: cardRevealEase }}
            onClick={() => {
              setSelectedCard("control");
              setFeedShift((prev) => !prev);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedCard("control");
                setFeedShift((prev) => !prev);
              }
            }}
            className={cn(
              "flex cursor-pointer flex-col justify-between rounded-[24px] border bg-card p-6 transition-shadow select-none",
              selectedCard === "control"
                ? "border-primary/45 shadow-[0_14px_36px_rgba(117,101,232,0.14)]"
                : "border-border shadow-[0_2px_10px_rgba(23,23,23,0.04),0_12px_30px_rgba(23,23,23,0.05)]",
            )}
          >
            <div className="space-y-2.5">
              <motion.div
                animate={{ x: feedShift ? 8 : 0 }}
                transition={springTransition}
                className="flex items-center gap-2.5 rounded-[14px] border border-border bg-background px-3.5 py-2.5 shadow-xs"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <Check className="size-3.5 stroke-[2.5]" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-foreground">Subtask verified</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    Milestone progress updated (+57 XP)
                  </p>
                </div>
              </motion.div>

              <motion.div
                animate={{ x: feedShift ? -4 : 6 }}
                transition={springTransition}
                className="flex items-center gap-2.5 rounded-[14px] border border-border bg-background px-3.5 py-2.5 shadow-xs"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#F97316]/15 text-[#F97316]">
                  <Bot className="size-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-foreground">AI Mentor synced</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    Phase 2 context attached automatically
                  </p>
                </div>
              </motion.div>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-base font-semibold text-foreground">
                  Control Centre
                </h3>
                <span className="text-[11px] font-medium text-primary">Click to animate</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Live completions, XP rewards, and cross-device events in one calm stream.
              </p>
            </div>
          </motion.div>

          {/* Card 5: Dashboards / Segmented Meter + Sparkline */}
          <motion.div
            role="button"
            tabIndex={0}
            aria-label="Interactive Dashboards Card"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            whileHover={{ y: -5 }}
            whileTap={{ scale: 0.985 }}
            animate={{ y: selectedCard === "dashboards" ? -4 : 0 }}
            transition={{ duration: cardRevealDuration, ease: cardRevealEase }}
            onClick={() => {
              setSelectedCard("dashboards");
              setDashTab((prev) => (prev === "Week" ? "Month" : prev === "Month" ? "All" : "Week"));
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedCard("dashboards");
                setDashTab((prev) =>
                  prev === "Week" ? "Month" : prev === "Month" ? "All" : "Week",
                );
              }
            }}
            className={cn(
              "flex cursor-pointer flex-col justify-between rounded-[24px] border bg-card p-6 transition-shadow select-none",
              selectedCard === "dashboards"
                ? "border-primary/45 shadow-[0_14px_36px_rgba(117,101,232,0.14)]"
                : "border-border shadow-[0_2px_10px_rgba(23,23,23,0.04),0_12px_30px_rgba(23,23,23,0.05)]",
            )}
          >
            <div className="rounded-[18px] border border-border bg-background p-4 shadow-xs">
              <div className="text-center">
                <p className="font-heading text-2xl font-bold text-foreground tabular-nums">
                  {activeDash.xp}
                </p>
                <p className="text-[11px] text-muted-foreground">{activeDash.sub}</p>
              </div>

              <div className="mt-3 flex justify-center gap-1.5">
                {(["Week", "Month", "All"] as DashTab[]).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCard("dashboards");
                      setDashTab(tab);
                    }}
                    className={cn(
                      "cursor-pointer rounded-full px-3 py-1 text-[11px] font-medium transition-colors",
                      dashTab === tab
                        ? "bg-card text-primary shadow-xs ring-1 ring-border"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {/* Segmented tick bar */}
              <div className="mt-3.5">
                <div className="flex items-baseline justify-between text-xs tabular-nums">
                  <span className="font-heading font-bold text-foreground">
                    {activeDash.rating}{" "}
                    <span className="font-normal text-muted-foreground">{activeDash.max}</span>
                  </span>
                  <span className="text-[10px] font-medium text-primary">Velocity score</span>
                </div>
                <div className="mt-1.5 flex gap-[3px]">
                  {Array.from({ length: 26 }).map((_, idx) => (
                    <span
                      key={idx}
                      className={cn(
                        "h-3.5 flex-1 rounded-[2px] transition-colors",
                        idx < activeDash.ticksLit ? "bg-[#F97316]" : "bg-[#F97316]/20",
                      )}
                    />
                  ))}
                </div>
              </div>

              {/* Smooth curve + sliding active marker pill */}
              <div className="relative mt-3 h-12 w-full">
                <svg viewBox="0 0 260 54" className="h-full w-full overflow-visible">
                  <motion.path
                    d={activeDash.path}
                    fill="none"
                    stroke="#7565E8"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
                <motion.div
                  animate={{ left: activeDash.markerX }}
                  transition={springTransition}
                  className="absolute top-1.5 bottom-0 w-2 -translate-x-1/2 rounded-full bg-gradient-to-b from-primary to-primary/25 shadow-sm"
                />
              </div>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-base font-semibold text-foreground">Dashboards</h3>
                <span className="text-[11px] font-medium text-primary">Click tabs above</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Inspect segmented XP progress, active study streaks, and velocity trends cleanly.
              </p>
            </div>
          </motion.div>

          {/* Card 6: Forecast Hub */}
          <motion.div
            role="button"
            tabIndex={0}
            aria-label="Interactive Forecast Card"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            whileHover={{ y: -5 }}
            whileTap={{ scale: 0.985 }}
            animate={{ y: selectedCard === "forecast" ? -4 : 0 }}
            transition={{ duration: cardRevealDuration, ease: cardRevealEase }}
            onClick={() => {
              setSelectedCard("forecast");
              setForecastExpanded((prev) => !prev);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedCard("forecast");
                setForecastExpanded((prev) => !prev);
              }
            }}
            className={cn(
              "flex cursor-pointer flex-col justify-between rounded-[24px] border bg-card p-6 transition-shadow select-none",
              selectedCard === "forecast"
                ? "border-primary/45 shadow-[0_14px_36px_rgba(117,101,232,0.14)]"
                : "border-border shadow-[0_2px_10px_rgba(23,23,23,0.04),0_12px_30px_rgba(23,23,23,0.05)]",
            )}
          >
            <div className="relative flex h-44 items-center justify-center rounded-[18px] border border-border bg-background/85">
              {/* Concentric subtle rings */}
              <span className="absolute size-32 rounded-full border border-border/60" />
              <span className="absolute size-20 rounded-full border border-border/80" />

              {/* Center Level Hub */}
              <motion.div
                animate={{ scale: forecastExpanded ? 1.1 : 1 }}
                transition={springTransition}
                className="relative z-10 flex size-12 items-center justify-center rounded-full border border-border bg-card shadow-sm"
              >
                <Gauge className="size-5 text-[#F97316]" />
                <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-primary text-white">
                  <Plus className="size-3" />
                </span>
              </motion.div>

              {/* Floating satellite chips that move cleanly on click */}
              <motion.div
                animate={{
                  x: forecastExpanded ? -70 : -58,
                  y: forecastExpanded ? -24 : -14,
                  rotate: forecastExpanded ? -6 : -2,
                }}
                transition={springTransition}
                className="absolute flex items-center gap-1.5 rounded-[10px] border border-border bg-card px-2.5 py-1.5 text-[11px] font-medium text-foreground shadow-sm"
              >
                <TrendingUp className="size-3 text-primary" />
                Next Level
              </motion.div>

              <motion.div
                animate={{
                  x: forecastExpanded ? 70 : 58,
                  y: forecastExpanded ? -26 : -16,
                  rotate: forecastExpanded ? 6 : 2,
                }}
                transition={springTransition}
                className="absolute flex items-center gap-1.5 rounded-[10px] border border-border bg-card px-2.5 py-1.5 text-[11px] font-medium text-foreground shadow-sm"
              >
                <Briefcase className="size-3 text-primary" />
                Job Ready
              </motion.div>

              <motion.div
                animate={{
                  x: forecastExpanded ? 54 : 44,
                  y: forecastExpanded ? 38 : 30,
                  rotate: forecastExpanded ? -4 : 0,
                }}
                transition={springTransition}
                className="absolute flex items-center gap-1.5 rounded-[10px] border border-border bg-card px-2.5 py-1.5 text-[11px] font-medium text-foreground shadow-sm"
              >
                <Sparkles className="size-3 text-[#F97316]" />
                90d Horizon
              </motion.div>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-base font-semibold text-foreground">Forecast</h3>
                <span className="text-[11px] font-medium text-primary">Click to expand</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Project target completion dates and XP milestones from your daily minute budget.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
