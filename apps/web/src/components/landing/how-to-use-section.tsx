"use client";

import { animationDurations, animationEasings } from "@nxtstep/design-tokens";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Bot,
  CheckSquare,
  ChevronDown,
  Compass,
  Flag,
  Map,
  Smartphone,
  Target,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { cn } from "@/lib/utils";

interface RoadmapStepNode {
  number: string;
  phase: string;
  where: string;
  title: string;
  description: string;
  highlight: string;
  icon: React.ComponentType<{ className?: string }>;
}

const HOW_TO_USE_NODES: readonly RoadmapStepNode[] = [
  {
    number: "01",
    phase: "Start Here",
    where: "Sidebar → Goals",
    title: "Create a focused Goal",
    description:
      "Enter your target skill or role, select Beginner / Intermediate / Advanced, set your daily study minutes, and pick a target date.",
    highlight: "15–480 daily minutes",
    icon: Target,
  },
  {
    number: "02",
    phase: "Plan",
    where: "Sidebar → Roadmap",
    title: "Generate & curate your AI Roadmap",
    description:
      "Click Generate to get phased milestones, difficulty-weighted tasks, and bite-sized subtasks. Review phase pills and trim extras before clicking Save Roadmap.",
    highlight: "Review before saving",
    icon: Map,
  },
  {
    number: "03",
    phase: "Execute",
    where: "Tasks & Roadmap",
    title: "Tick Subtasks or complete Tasks for XP",
    description:
      "Check off subtasks one by one to advance milestone progress bars proportionally—or complete a full task in one tap to claim difficulty-based XP.",
    highlight: "Live progress + XP rewards",
    icon: CheckSquare,
  },
  {
    number: "04",
    phase: "Unblock",
    where: "Sidebar → AI Mentor",
    title: "Ask your context-aware AI Mentor",
    description:
      "Open AI Mentor whenever you get stuck. Your active goal, phase, and current tasks are already attached so answers fit what you are working on.",
    highlight: "Phase context attached",
    icon: Bot,
  },
  {
    number: "05",
    phase: "Stay Synced",
    where: "Web + Android App",
    title: "Continue seamlessly across Web & Mobile",
    description:
      "Use the same email on desktop web and the NxtStep Android app. Completed tasks, subtasks, streaks, and XP sync automatically in real time.",
    highlight: "Shared Supabase workspace",
    icon: Smartphone,
  },
] as const;

const transitionEase = animationEasings.standard;
const transitionDuration = animationDurations.normalMs / 1000;

export function HowToUseSection() {
  const [open, setOpen] = React.useState(false);

  return (
    <section id="how-to-use" className="border-t border-border py-14 sm:py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        {/* Centered clickable "How to use" trigger */}
        <div className="flex flex-col items-center text-center">
          <span className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
            Quick Guide
          </span>
          <h2 className="mt-2 font-heading text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
            See the complete NxtStep journey.
          </h2>

          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            aria-controls="how-to-use-roadmap"
            className={cn(
              "group mt-6 inline-flex cursor-pointer items-center gap-3.5 rounded-full border px-5 py-3 text-left transition-all duration-200",
              "hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]",
              open
                ? "border-primary bg-primary text-primary-foreground shadow-[0_10px_28px_rgba(117,101,232,0.28)]"
                : "border-primary/45 bg-card text-foreground shadow-[0_6px_22px_rgba(117,101,232,0.12)] hover:border-primary hover:shadow-[0_10px_30px_rgba(117,101,232,0.22)]",
            )}
          >
            <span
              className={cn(
                "relative flex size-9 shrink-0 items-center justify-center rounded-full transition-colors",
                open
                  ? "bg-white/20 text-white"
                  : "bg-primary/12 text-primary group-hover:bg-primary group-hover:text-primary-foreground",
              )}
            >
              <Compass className="size-4" />
              {!open ? (
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 -right-0.5 flex size-2.5 items-center justify-center"
                >
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
                  <span className="relative inline-flex size-2 rounded-full bg-primary" />
                </span>
              ) : null}
            </span>

            <div className="pr-1">
              <span className="block font-heading text-sm font-semibold sm:text-base">
                How to use
              </span>
              <span
                className={cn(
                  "block text-[11px]",
                  open ? "text-primary-foreground/85" : "text-muted-foreground",
                )}
              >
                {open ? "Click again to close roadmap" : "Click to open 5-step roadmap"}
              </span>
            </div>

            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors",
                open ? "bg-white/15 text-white" : "bg-elevated text-primary",
              )}
            >
              <span>{open ? "Close" : "Open"}</span>
              <ChevronDown
                className={cn("size-3.5 transition-transform duration-200", open && "rotate-180")}
              />
            </span>
          </button>
        </div>

        {/* Expandable Visual Roadmap */}
        <AnimatePresence initial={false}>
          {open ? (
            <motion.div
              id="how-to-use-roadmap"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: transitionDuration, ease: transitionEase }}
              className="overflow-hidden"
            >
              <div className="pt-10 pb-2">
                <div className="relative mx-auto max-w-4xl">
                  {/* Vertical connecting spine */}
                  <div
                    aria-hidden="true"
                    className="absolute top-6 bottom-12 left-5 w-0.5 rounded-full bg-gradient-to-b from-primary via-primary/45 to-progress-accent md:left-1/2 md:-translate-x-1/2"
                  />

                  <ol className="space-y-6 md:space-y-8">
                    {HOW_TO_USE_NODES.map((node, index) => {
                      const Icon = node.icon;
                      const isRightOnDesktop = index % 2 === 1;

                      return (
                        <motion.li
                          key={node.number}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: transitionDuration,
                            delay: index * 0.05,
                            ease: transitionEase,
                          }}
                          className="relative pl-14 md:grid md:grid-cols-2 md:items-center md:gap-10 md:pl-0"
                        >
                          {/* Center / Left Node Marker */}
                          <div
                            aria-hidden="true"
                            className="absolute top-5 left-0.5 flex size-9 items-center justify-center rounded-full border-2 border-primary bg-card font-heading text-xs font-bold text-primary shadow-sm md:top-1/2 md:left-1/2 md:size-10 md:-translate-x-1/2 md:-translate-y-1/2"
                          >
                            {node.number}
                          </div>

                          {/* Spacer on left for odd items on desktop */}
                          {isRightOnDesktop ? <div className="hidden md:block" /> : null}

                          {/* Milestone Card */}
                          <div
                            className={cn(
                              "rounded-[20px] border border-border bg-card p-5 shadow-[0_2px_14px_rgba(23,23,23,0.04)] transition-colors hover:border-primary/40",
                              !isRightOnDesktop && "md:mr-3",
                              isRightOnDesktop && "md:ml-3",
                            )}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="flex size-8 items-center justify-center rounded-[10px] bg-primary/12 text-primary">
                                  <Icon className="size-4" />
                                </span>
                                <span className="text-[11px] font-semibold tracking-wider text-primary uppercase">
                                  {node.phase}
                                </span>
                              </div>
                              <span className="rounded-full bg-elevated px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                                {node.where}
                              </span>
                            </div>

                            <h3 className="mt-3 font-heading text-base font-semibold text-foreground sm:text-lg">
                              {node.title}
                            </h3>
                            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                              {node.description}
                            </p>

                            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-progress-accent/45 px-2.5 py-1 text-[11px] font-medium text-[#134E4A]">
                              <span className="size-1.5 rounded-full bg-[#134E4A]" />
                              {node.highlight}
                            </div>
                          </div>

                          {/* Spacer on right for even items on desktop */}
                          {!isRightOnDesktop ? <div className="hidden md:block" /> : null}
                        </motion.li>
                      );
                    })}
                  </ol>

                  {/* End-of-roadmap Finish Checkpoint */}
                  <div className="relative mt-8 flex flex-col items-start gap-3 pl-14 md:items-center md:pl-0">
                    <div
                      aria-hidden="true"
                      className="absolute top-1 left-0.5 flex size-9 items-center justify-center rounded-full border-2 border-progress-accent bg-progress-accent text-[#134E4A] shadow-sm md:static md:size-10"
                    >
                      <Flag className="size-4" />
                    </div>

                    <div className="flex flex-wrap items-center gap-3 rounded-[18px] border border-border bg-card px-5 py-3.5 shadow-xs">
                      <span className="font-heading text-sm font-semibold text-foreground">
                        Ready to build your roadmap?
                      </span>
                      <Link
                        href="/register"
                        className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                      >
                        Start Free
                        <ArrowRight className="size-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setOpen(false)}
                        className="cursor-pointer rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                      >
                        Hide roadmap
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </section>
  );
}
