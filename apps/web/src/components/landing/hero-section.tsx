"use client";

import { APP_TAGLINE } from "@nxtstep/shared";
import { motion } from "framer-motion";
import { ArrowRight, Check, Clock, Layers, Sparkles } from "lucide-react";
import Link from "next/link";

const HERO_MILESTONES = [
  { week: "Weeks 1–3", title: "Core Foundations & TypeScript", minutes: "45m/day", done: true },
  { week: "Weeks 4–7", title: "State, APIs & Validation", minutes: "60m/day", done: true },
  { week: "Weeks 8–12", title: "Testing & Portfolio Ship", minutes: "60m/day", done: false },
] as const;

export function HeroSection() {
  return (
    <section className="pt-10 pb-16 sm:pt-16 sm:pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Zero-style editorial typography */}
          <div className="space-y-7 lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-foreground"
            >
              <span className="size-2 rounded-full bg-highlight" />
              <span>{APP_TAGLINE}</span>
              <span className="text-muted-foreground">·</span>
              <span className="text-muted-foreground">Web + Expo Mobile</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="font-heading text-4xl font-bold tracking-[-0.04em] text-foreground sm:text-6xl sm:leading-[1.02]"
            >
              Turn big ambitions into calm daily progress.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              NxtStep translates any career or learning goal into structured phases, weekly
              milestones, realistic daily tasks, and goal-aware AI mentorship—built cleanly for both
              web and mobile.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <Link
                href="/register"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-foreground px-7 text-sm font-medium text-background transition-all hover:opacity-90"
              >
                Build your roadmap free
                <ArrowRight className="size-4" />
              </Link>
              <a
                href="#roadmap-demo"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-border bg-card px-6 text-sm font-medium text-foreground transition-colors hover:bg-elevated"
              >
                Explore live curriculum
              </a>
            </motion.div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-progress-accent" />
                Review &amp; edit AI plans before saving
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-primary" />
                Synced via Supabase Auth + RLS
              </span>
            </div>
          </div>

          {/* Right: Tactile Neue-Academy-style Roadmap Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5"
          >
            <div className="rounded-[24px] border border-border bg-card p-5 shadow-[0_4px_24px_rgba(23,23,23,0.05)] sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-highlight/45 px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
                    <Sparkles className="size-3 text-primary" />
                    AI Curriculum Blueprint
                  </span>
                  <h2 className="pt-1 font-heading text-lg font-semibold text-foreground">
                    Job-Ready React Developer
                  </h2>
                </div>
                <span className="rounded-full bg-elevated px-2.5 py-1 text-xs font-medium text-foreground tabular-nums">
                  90 days
                </span>
              </div>

              {/* Warm secondary surface summary pill */}
              <div className="mt-4 flex items-center justify-between rounded-[14px] bg-elevated px-3.5 py-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <Layers className="size-3.5 text-primary" />3 sequential phases
                </span>
                <span className="inline-flex items-center gap-1 text-muted-foreground tabular-nums">
                  <Clock className="size-3.5" />
                  60 min/day pace
                </span>
              </div>

              {/* Milestone List */}
              <div className="mt-4 space-y-2.5">
                {HERO_MILESTONES.map((item) => (
                  <div
                    key={item.week}
                    className="flex items-center justify-between gap-3 rounded-[14px] border border-border bg-background px-3.5 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={
                          item.done
                            ? "flex size-6 shrink-0 items-center justify-center rounded-full bg-progress-accent text-[#134E4A]"
                            : "flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-card text-muted-foreground"
                        }
                      >
                        {item.done ? (
                          <Check className="size-3.5 stroke-[2.5]" />
                        ) : (
                          <span className="size-1.5 rounded-full bg-primary" />
                        )}
                      </span>
                      <div>
                        <p className="text-[11px] font-medium text-muted-foreground">{item.week}</p>
                        <p className="text-xs font-semibold text-foreground sm:text-sm">
                          {item.title}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] font-medium text-muted-foreground tabular-nums">
                      {item.minutes}
                    </span>
                  </div>
                ))}
              </div>

              {/* Progress Footer */}
              <div className="mt-4 flex items-center justify-between border-t border-border pt-3.5 text-xs">
                <span className="text-muted-foreground">Validated by Zod before saving</span>
                <span className="font-heading font-semibold text-foreground tabular-nums">
                  67% complete
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
