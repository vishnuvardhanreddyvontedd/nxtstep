import { APP_NAME, APP_TAGLINE } from "@nxtstep/shared";
import { NxtStepBrand } from "@/components/nxtstep-logo";
import { PendingLink } from "@/components/ui/pending-link";

export function LandingFooter() {
  return (
    <footer className="border-t border-border bg-card py-12">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="space-y-3 lg:col-span-2">
          <NxtStepBrand size={32} showTagline tagline={APP_TAGLINE} />
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            AI-powered goal architecture, calm daily execution, and context-aware mentorship synced
            across Next.js web and native Expo mobile.
          </p>
        </div>

        <div className="space-y-2.5 text-sm">
          <p className="font-heading text-xs font-semibold tracking-wider text-foreground uppercase">
            Product
          </p>
          <div className="flex flex-col gap-2 text-muted-foreground">
            <a href="#roadmap-demo" className="transition-colors hover:text-foreground">
              Interactive Roadmap
            </a>
            <a href="#preview" className="transition-colors hover:text-foreground">
              Web &amp; Mobile
            </a>
            <a href="#how-to-use" className="transition-colors hover:text-foreground">
              How to Use
            </a>
            <a href="#features" className="transition-colors hover:text-foreground">
              Features
            </a>
            <a href="#mentor" className="transition-colors hover:text-foreground">
              AI Mentor
            </a>
            <a href="#pricing" className="transition-colors hover:text-foreground">
              Pricing
            </a>
          </div>
        </div>

        <div className="space-y-2.5 text-sm">
          <p className="font-heading text-xs font-semibold tracking-wider text-foreground uppercase">
            Account
          </p>
          <div className="flex flex-col gap-2 text-muted-foreground">
            <PendingLink
              href="/register"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              Create account
            </PendingLink>
            <PendingLink
              href="/login"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              Log in
            </PendingLink>
            <PendingLink
              href="/dashboard"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              Dashboard
            </PendingLink>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-6xl flex-col items-start justify-between gap-2 border-t border-border px-4 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6">
        <p>
          &copy; {new Date().getFullYear()} {APP_NAME}. All rights reserved.
        </p>
        <p>Unified Design System · Web + Expo Mobile</p>
      </div>
    </footer>
  );
}
