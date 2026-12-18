import { ArrowRight, Check } from "lucide-react";
import { PendingLink, SectionHeader } from "@/components/design-system";
import { cn } from "@/lib/utils";

const PLANS = [
  {
    name: "Explorer",
    price: "$0",
    cadence: "free forever",
    badge: "Current Tier",
    description: "Everything required to create your first structured roadmap and execute daily.",
    features: [
      "AI roadmap generation with review-before-save",
      "Daily task workspace, XP levels & streaks",
      "Web + Expo native mobile sync via Supabase",
      "Standard AI Mentor guidance",
    ],
    ctaLabel: "Start Free",
    href: "/register",
    featured: false,
  },
  {
    name: "Builder Pro",
    price: "$12",
    cadence: "/month",
    badge: "Early Access",
    description: "Built for multi-track learners running parallel goals and deep mentor reviews.",
    features: [
      "Unlimited parallel goals & roadmap revisions",
      "Full searchable AI Mentor conversation history",
      "Extended weekly & monthly analytics trends",
      "Higher daily AI generation throughput",
    ],
    ctaLabel: "Get Started Free",
    href: "/register",
    featured: true,
  },
] as const;

export function PricingAndCtaSection() {
  return (
    <>
      <section id="pricing" className="border-t border-border bg-elevated/35 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeader
            align="center"
            eyebrow="Pricing"
            title="Start building momentum for free."
            description="No credit card required to generate roadmaps and sync web + mobile."
          />

          <div className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-5 md:grid-cols-2">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={cn(
                  "relative flex flex-col justify-between overflow-hidden rounded-[22px] border p-6 sm:p-7",
                  plan.featured
                    ? "border-primary/35 bg-card shadow-[0_8px_30px_rgba(23,23,23,0.08)]"
                    : "border-border bg-card shadow-[0_2px_12px_rgba(23,23,23,0.04)]",
                )}
              >
                {plan.featured ? (
                  <div aria-hidden="true" className="nxt-mesh-strip absolute inset-x-0 top-0 h-1" />
                ) : null}
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading text-xl font-semibold text-foreground">
                      {plan.name}
                    </h3>
                    <span
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-medium",
                        plan.featured
                          ? "bg-highlight/45 text-foreground"
                          : "bg-progress-accent/55 text-[#134E4A]",
                      )}
                    >
                      {plan.badge}
                    </span>
                  </div>

                  <div className="mt-4 flex items-baseline gap-1.5">
                    <span className="font-heading text-4xl font-bold text-foreground tabular-nums">
                      {plan.price}
                    </span>
                    <span className="text-sm text-muted-foreground">{plan.cadence}</span>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{plan.description}</p>

                  <ul className="mt-6 space-y-2.5 border-t border-border pt-5 text-sm text-muted-foreground">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 size-4 shrink-0 text-foreground" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <PendingLink
                  href={plan.href}
                  className={cn(
                    "mt-7 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-medium transition-all",
                    plan.featured
                      ? "bg-foreground text-background hover:opacity-90"
                      : "border border-border bg-background text-foreground hover:bg-elevated",
                  )}
                >
                  {plan.ctaLabel}
                  <ArrowRight className="size-4" />
                </PendingLink>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* High-contrast Zero-style Final CTA */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-[28px] bg-[#171717] px-6 py-14 text-center text-[#F7F6F2] shadow-[0_24px_60px_rgba(23,23,23,0.2)] dark:border dark:border-border dark:bg-[#1B1B27] sm:px-12 sm:py-20">
            <div aria-hidden="true" className="nxt-mesh-strip absolute inset-x-0 top-0 h-1.5" />
            <p className="text-xs font-semibold tracking-[0.16em] text-[#B8E0D2] uppercase">
              Search. Plan. Progress.
            </p>
            <h2 className="mx-auto mt-3 max-w-2xl font-heading text-3xl font-semibold tracking-tight text-[#F7F6F2] sm:text-5xl sm:leading-[1.08]">
              Ready to see your next 90 days clearly?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#D9D5CC] sm:text-base">
              Generate your first AI roadmap, review every milestone before saving, and stay
              consistent across desktop and mobile.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <PendingLink
                href="/register"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#F7F6F2] px-7 text-sm font-semibold text-[#171717] transition-opacity hover:opacity-90"
              >
                Create free workspace
                <ArrowRight className="size-4" />
              </PendingLink>
              <PendingLink
                href="/login"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/25 px-6 text-sm font-medium text-[#F7F6F2] transition-colors hover:bg-white/10"
              >
                Sign in
              </PendingLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
