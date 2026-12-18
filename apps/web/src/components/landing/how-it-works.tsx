"use client";

import { ArrowRight, Bot, CheckCircle2, Sparkles } from "lucide-react";
import { PendingLink } from "@/components/ui/pending-link";
import * as React from "react";
import { SectionHeader } from "@/components/design-system";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    step: "01",
    title: "Scope your goal & capacity",
    description:
      "Enter your target skill, current level, target date, and realistic daily study minutes.",
  },
  {
    step: "02",
    title: "Inspect & trim your roadmap",
    description:
      "Review one phase at a time, remove extra tasks, and save validated milestones to Supabase.",
  },
  {
    step: "03",
    title: "Execute & unblock daily",
    description:
      "Check off daily steps on web or Expo mobile and lean on your context-aware AI Mentor.",
  },
] as const;

const MENTOR_PROMPTS = [
  {
    id: "hooks",
    label: "Explain React cleanup",
    question: "Why does my useEffect fetch sometimes update state after switching tabs?",
    context: "React Engineer · Phase 2 / Week 4",
    answer:
      "Your previous request finished after the component unmounted or route params changed. Pass an AbortController signal into fetch and call controller.abort() in the effect cleanup function.",
    nextAction: "Refactor today's useAsync task (20 min)",
  },
  {
    id: "zod",
    label: "Debug validation",
    question: "Where should Zod run so both web and mobile reject bad API payloads?",
    context: "Full-Stack TypeScript · Phase 2 / Week 5",
    answer:
      "Keep schemas inside @nxtstep/validation and call safeParse at the Next.js Route Handler boundary before returning JSON. Both clients share the same typed error shape.",
    nextAction: "Review shared schema tests (15 min)",
  },
  {
    id: "pace",
    label: "Plan 45 minutes today",
    question: "I only have 45 minutes tonight—which milestone task moves me forward most?",
    context: "Expo Mobile Builder · Phase 2 / Week 3",
    answer:
      "Focus on wiring SecureStore token persistence first (25 min) and test login reload once (15 min). Defer UI polish to tomorrow's milestone block.",
    nextAction: "Complete SecureStore task (40 min)",
  },
] as const;

export function HowItWorksSection() {
  const [selectedPromptId, setSelectedPromptId] = React.useState<string>("hooks");
  const activePrompt =
    MENTOR_PROMPTS.find((item) => item.id === selectedPromptId) ?? MENTOR_PROMPTS[0]!;

  return (
    <>
      <section id="how-it-works" className="border-t border-border py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeader
            eyebrow="Workflow"
            title="Three steps from broad ambition to daily clarity."
          />

          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
            {STEPS.map((item) => (
              <div key={item.step} className="rounded-[20px] border border-border bg-card p-6">
                <span className="inline-flex rounded-full bg-elevated px-2.5 py-1 font-heading text-xs font-semibold text-foreground tabular-nums">
                  {item.step}
                </span>
                <h3 className="mt-5 font-heading text-lg font-semibold text-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="mentor" className="border-t border-border py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-progress-accent/55 px-3 py-1 text-xs font-semibold text-[#134E4A]">
                <Bot className="size-3.5" />
                Context-Aware AI Mentor
              </span>
              <h2 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                Answers anchored to your active phase.
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                Pick a question below to preview how NxtStep&apos;s AI Mentor uses your roadmap
                phase and daily time budget to give concrete next steps.
              </p>

              <div className="flex flex-wrap gap-2">
                {MENTOR_PROMPTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedPromptId(item.id)}
                    className={cn(
                      "cursor-pointer rounded-full border px-3.5 py-2 text-xs font-medium transition-colors",
                      item.id === activePrompt.id
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="pt-1">
                <PendingLink
                  href="/register"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-foreground transition-colors hover:text-primary"
                >
                  Start with your own mentor
                  <ArrowRight className="size-4" />
                </PendingLink>
              </div>
            </div>

            <div className="rounded-[24px] border border-border bg-card p-5 shadow-[0_2px_16px_rgba(23,23,23,0.04)] sm:p-7 lg:col-span-7">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <div>
                  <p className="font-heading text-sm font-semibold text-foreground">
                    NxtStep AI Mentor
                  </p>
                  <p className="text-xs text-muted-foreground">{activePrompt.context}</p>
                </div>
                <span className="rounded-full bg-elevated px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                  Server-side Gemini
                </span>
              </div>

              <div className="mt-5 space-y-4">
                <div className="ml-auto max-w-[85%] rounded-[18px] bg-foreground px-4 py-3 text-sm text-background">
                  {activePrompt.question}
                </div>

                <div className="rounded-[18px] border border-border bg-background p-4 sm:p-5">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                    <Sparkles className="size-3.5" />
                    Mentor Guidance
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-foreground">
                    {activePrompt.answer}
                  </p>
                  <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-progress-accent/45 px-3 py-1 text-xs font-medium text-[#134E4A]">
                    <CheckCircle2 className="size-3.5" />
                    {activePrompt.nextAction}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
