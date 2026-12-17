import { BarChart3, Bot, CheckSquare, Map, Smartphone, Trophy } from "lucide-react";
import { SectionHeader } from "@/components/design-system";

export function FeaturesSection() {
  return (
    <section id="features" className="border-t border-border bg-elevated/35 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="Product System"
          title="Built for daily follow-through, not prompt hype."
          description="Every module in NxtStep replaces scattered notes and generic chatbots with structured planning."
        />

        {/* Asymmetric Bento Grid */}
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Large Feature 1 */}
          <div className="flex flex-col justify-between rounded-[22px] border border-border bg-card p-6 sm:p-7 md:col-span-2">
            <div className="flex items-center justify-between">
              <span className="flex size-10 items-center justify-center rounded-[12px] bg-elevated text-foreground">
                <Map className="size-5" />
              </span>
              <span className="rounded-full bg-progress-accent/55 px-3 py-1 text-xs font-medium text-[#134E4A]">
                Zod-Validated AI
              </span>
            </div>
            <div className="mt-8 space-y-2">
              <h3 className="font-heading text-xl font-semibold text-foreground sm:text-2xl">
                Phased AI Roadmaps you review before saving
              </h3>
              <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
                Inspect phases, milestones, and time-budgeted tasks one phase at a time—trimming
                anything unrealistic before committing it to PostgreSQL.
              </p>
            </div>
          </div>

          {/* Highlight Accent Card */}
          <div className="flex flex-col justify-between rounded-[22px] border border-highlight/80 bg-highlight/25 p-6 sm:p-7">
            <span className="flex size-10 items-center justify-center rounded-[12px] bg-card text-foreground">
              <CheckSquare className="size-5" />
            </span>
            <div className="mt-8 space-y-2">
              <h3 className="font-heading text-lg font-semibold text-foreground">
                Calm Task Execution
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Due dates, priority filters, completion history, and explicit unfinished-task
                rollover.
              </p>
            </div>
          </div>

          {/* Card 3 */}
          <div className="flex flex-col justify-between rounded-[22px] border border-border bg-card p-6 sm:p-7">
            <span className="flex size-10 items-center justify-center rounded-[12px] bg-elevated text-foreground">
              <Bot className="size-5 text-primary" />
            </span>
            <div className="mt-8 space-y-2">
              <h3 className="font-heading text-lg font-semibold text-foreground">
                Context-Aware AI Mentor
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Reads your active goal and current phase so every explanation fits where you are
                stuck.
              </p>
            </div>
          </div>

          {/* Card 4 */}
          <div className="flex flex-col justify-between rounded-[22px] border border-border bg-card p-6 sm:p-7">
            <span className="flex size-10 items-center justify-center rounded-[12px] bg-progress-accent/45 text-[#134E4A]">
              <BarChart3 className="size-5" />
            </span>
            <div className="mt-8 space-y-2">
              <h3 className="font-heading text-lg font-semibold text-foreground">
                Consistency &amp; Velocity
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Track weekly focus minutes, completion streaks, and XP growth without noisy charts.
              </p>
            </div>
          </div>

          {/* Card 5 */}
          <div className="flex flex-col justify-between rounded-[22px] border border-border bg-card p-6 sm:p-7">
            <div className="flex items-center justify-between">
              <span className="flex size-10 items-center justify-center rounded-[12px] bg-elevated text-foreground">
                <Smartphone className="size-5" />
              </span>
              <span className="flex size-10 items-center justify-center rounded-[12px] bg-elevated text-foreground">
                <Trophy className="size-5 text-warning" />
              </span>
            </div>
            <div className="mt-8 space-y-2">
              <h3 className="font-heading text-lg font-semibold text-foreground">
                Web + Native Mobile Sync
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                One shared Supabase backend, shared validation contracts, and unified tokens across
                platforms.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
