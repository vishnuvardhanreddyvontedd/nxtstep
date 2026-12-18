"use client";

import { APP_TAGLINE } from "@nxtstep/shared";
import { motion } from "framer-motion";
import {
  Bot,
  Check,
  ChevronRight,
  Layers,
  Map,
  Search,
  Smartphone,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { PendingLink } from "@/components/ui/pending-link";

const MOBILE_SUBTASKS = [
  { id: "m1", title: "Wire custom hook cleanup", done: true },
  { id: "m2", title: "Add Zod form schema tests", done: true },
  { id: "m3", title: "Verify mobile tab sync", done: false },
] as const;

const ARCHITECTURE_PILLARS = [
  {
    code: "01",
    label: "Phased Roadmaps",
    detail: "Difficulty-weighted milestones you review before saving",
    icon: Map,
  },
  {
    code: "02",
    label: "Subtasks & XP",
    detail: "Granular step tracking with dynamic progress bars",
    icon: Sparkles,
  },
  {
    code: "03",
    label: "Goal-Aware Mentor",
    detail: "AI guidance anchored to your active phase & budget",
    icon: Bot,
  },
  {
    code: "04",
    label: "Web + Mobile Sync",
    detail: "One live Supabase workspace across desktop & Android",
    icon: Smartphone,
  },
] as const;

export function HeroSection() {
  return (
    <section className="relative -mt-[76px] overflow-hidden pt-[112px] pb-16 sm:pt-[132px] sm:pb-24">
      {/* Subtle vertical architectural grid guides */}
      <div
        aria-hidden="true"
        className="nxt-grid-columns pointer-events-none absolute inset-0 mx-auto max-w-6xl opacity-70"
      />

      {/* Signature Stripe-inspired diagonal mesh gradient ribbon */}
      <div
        aria-hidden="true"
        className="nxt-stripe-mesh nxt-diagonal-clip pointer-events-none absolute inset-x-0 top-0 h-[540px] sm:h-[600px]"
      />
      {/* Left-side soft readability scrim so hero ink stays razor-sharp in light & dark mode */}
      <div
        aria-hidden="true"
        className="nxt-diagonal-clip pointer-events-none absolute inset-x-0 top-0 h-[540px] bg-gradient-to-r from-background/80 via-background/45 to-transparent sm:h-[600px]"
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left: High-contrast architectural typography */}
          <div className="space-y-6 lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/85 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-xs backdrop-blur-md"
            >
              <span className="size-2 rounded-full bg-primary" />
              <span>{APP_TAGLINE}</span>
              <span className="text-muted-foreground">·</span>
              <span className="text-muted-foreground">Web + Expo Mobile</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="font-heading text-4xl font-bold tracking-[-0.045em] text-foreground sm:text-6xl sm:leading-[1.01]"
            >
              Career roadmaps engineered for daily progress.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-lg text-base leading-relaxed text-foreground/80 sm:text-lg"
            >
              NxtStep turns any career or learning goal into structured phases, subtasks with
              proportional progress bars, and goal-aware AI mentorship—synced seamlessly across
              desktop and mobile.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <PendingLink
                href="/register"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-foreground px-6 text-sm font-semibold text-background shadow-[0_6px_18px_rgba(23,23,23,0.18)] transition-all hover:-translate-y-0.5 hover:opacity-90"
              >
                Start building free
                <ChevronRight className="size-4" />
              </PendingLink>
              <a
                href="#roadmap-demo"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-border/90 bg-card/90 px-5 text-sm font-medium text-foreground shadow-xs backdrop-blur-md transition-all hover:-translate-y-0.5 hover:bg-card"
              >
                Explore live curriculum
                <ChevronRight className="size-4 text-muted-foreground" />
              </a>
            </motion.div>
          </div>

          {/* Right: Stripe-style Overlapping Desktop Dashboard + Mobile App Frame */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="relative lg:col-span-6 lg:pl-4"
          >
            <div className="relative mx-auto max-w-[540px] pt-2 pb-8 sm:pb-4">
              {/* Back-Right Desktop Workspace Window */}
              <div className="ml-auto w-full rounded-[20px] border border-border/90 bg-card/95 p-5 shadow-[0_30px_60px_-12px_rgba(23,23,23,0.18),0_18px_36px_-18px_rgba(23,23,23,0.22)] backdrop-blur-md sm:w-[84%]">
                <div className="flex items-center justify-between gap-3 border-b border-border pb-3.5">
                  <div className="flex items-center gap-2">
                    <span className="flex size-6 items-center justify-center rounded-[7px] bg-primary/15 text-primary">
                      <Layers className="size-3.5" />
                    </span>
                    <span className="font-heading text-xs font-semibold text-foreground">
                      NxtStep Workspace
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] text-muted-foreground">
                    <Search className="size-3" />
                    <span>Search milestones</span>
                  </div>
                </div>

                {/* Desktop KPI + SVG Growth Sparkline */}
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-[14px] border border-border bg-background p-3.5">
                    <p className="text-[11px] font-medium text-muted-foreground">Weekly XP</p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-heading text-xl font-bold text-foreground tabular-nums">
                        495 XP
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-success">
                        <TrendingUp className="size-3" />
                        +24%
                      </span>
                    </div>
                  </div>
                  <div className="rounded-[14px] border border-border bg-background p-3.5">
                    <p className="text-[11px] font-medium text-muted-foreground">Active Streak</p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-heading text-xl font-bold text-foreground tabular-nums">
                        12 days
                      </span>
                      <span className="text-[11px] font-medium text-primary">Level 4</span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 rounded-[14px] border border-border bg-background p-3.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-foreground">Consistency velocity</span>
                    <span className="text-muted-foreground tabular-nums">Last 14 days</span>
                  </div>
                  <svg
                    viewBox="0 0 260 62"
                    className="mt-2 h-14 w-full overflow-visible"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="heroXpFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#7565E8" stopOpacity="0.24" />
                        <stop offset="100%" stopColor="#7565E8" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0 50 L36 44 L72 47 L108 30 L144 34 L182 18 L220 22 L260 7 L260 62 L0 62 Z"
                      fill="url(#heroXpFill)"
                    />
                    <path
                      d="M0 50 L36 44 L72 47 L108 30 L144 34 L182 18 L220 22 L260 7"
                      fill="none"
                      stroke="#7565E8"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="260" cy="7" r="4" fill="#7565E8" />
                  </svg>
                </div>
              </div>

              {/* Foreground Overlapping Mobile App Frame */}
              <div className="relative z-10 -mt-14 w-[86%] rounded-[26px] border border-border bg-card p-4 shadow-[0_30px_60px_-12px_rgba(23,23,23,0.24),0_18px_36px_-18px_rgba(23,23,23,0.28)] sm:mt-0 sm:w-[270px] lg:absolute lg:-bottom-4 lg:left-0">
                <div className="overflow-hidden rounded-[16px] border border-border/70 bg-background p-3">
                  <div className="nxt-mesh-strip h-1.5 w-full rounded-full" />
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-semibold tracking-wider text-primary uppercase">
                        React Engineer
                      </p>
                      <p className="font-heading text-sm font-semibold text-foreground">
                        Phase 2 · State &amp; APIs
                      </p>
                    </div>
                    <span className="rounded-full bg-progress-accent/65 px-2 py-0.5 text-[10px] font-semibold text-[#134E4A] tabular-nums">
                      +57 XP
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-center rounded-full bg-foreground py-2 text-xs font-semibold text-background">
                    Complete Today&apos;s Step
                    <ChevronRight className="ml-1 size-3.5" />
                  </div>

                  <div className="mt-3 space-y-1.5">
                    {MOBILE_SUBTASKS.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-2 rounded-[10px] border border-border bg-card px-2.5 py-2 text-[11px]"
                      >
                        <span
                          className={
                            item.done
                              ? "flex size-4 shrink-0 items-center justify-center rounded bg-primary text-primary-foreground"
                              : "size-4 shrink-0 rounded border border-border bg-background"
                          }
                        >
                          {item.done ? <Check className="size-2.5 stroke-[2.5]" /> : null}
                        </span>
                        <span
                          className={
                            item.done
                              ? "truncate text-muted-foreground line-through"
                              : "truncate font-medium text-foreground"
                          }
                        >
                          {item.title}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[10px] text-muted-foreground tabular-nums">
                    <span>2/3 subtasks</span>
                    <span className="font-semibold text-foreground">67% synced</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Bottom Architectural 4-Column Pillar Grid (Stripe logo-grid cadence) */}
        <div className="mt-14 grid grid-cols-1 divide-y divide-border rounded-[20px] border border-border bg-card/90 shadow-[0_2px_6px_rgba(23,23,23,0.03),0_12px_32px_rgba(23,23,23,0.05)] sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
          {ARCHITECTURE_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div key={pillar.code} className="flex items-start gap-3 p-5">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-primary/10 text-primary">
                  <Icon className="size-4" />
                </span>
                <div>
                  <p className="font-heading text-sm font-semibold text-foreground">
                    {pillar.label}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {pillar.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
