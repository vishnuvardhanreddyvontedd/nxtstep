"use client";

import { ChevronRight, Menu, X } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { NxtStepBrand } from "@/components/nxtstep-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { PendingLink } from "@/components/ui/pending-link";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "#roadmap-demo", label: "Curriculum" },
  { href: "#preview", label: "Product" },
  { href: "#how-to-use", label: "How to Use" },
  { href: "#features", label: "System" },
  { href: "#mentor", label: "Mentor" },
  { href: "#pricing", label: "Pricing" },
] as const;

export function LandingNavbar() {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 px-4 pt-3 sm:px-6 sm:pt-4">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between rounded-full border border-border/80 bg-card/85 px-3.5 shadow-[0_4px_18px_rgba(23,23,23,0.06)] backdrop-blur-lg sm:px-5">
        <Link href="/" className="focus-visible:outline-none">
          <NxtStepBrand size={28} />
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-[13px] font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />
          <PendingLink
            href="/login"
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground"
          >
            Log in
          </PendingLink>
          <PendingLink
            href="/register"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-4 text-[13px] font-medium text-background transition-opacity hover:opacity-90"
          >
            <span>Start Free</span>
            <ChevronRight className="size-3.5" />
          </PendingLink>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-border bg-background text-foreground"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="mx-auto mt-2 max-w-6xl rounded-[20px] border border-border bg-card p-4 shadow-lg md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "rounded-[12px] px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground",
                )}
              >
                {link.label}
              </a>
            ))}
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3">
              <PendingLink
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-border text-sm font-medium text-foreground"
              >
                Log in
              </PendingLink>
              <PendingLink
                href="/register"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-foreground text-sm font-medium text-background"
              >
                Start Free
              </PendingLink>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
