import Link from "next/link";
import type { ReactNode } from "react";
import { NxtStepBrand } from "@/components/nxtstep-logo";
import { ThemeToggle } from "@/components/theme-toggle";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background text-foreground">
      <div
        aria-hidden="true"
        className="nxt-stripe-mesh nxt-diagonal-clip pointer-events-none absolute inset-x-0 top-0 h-[320px] opacity-25 dark:opacity-40"
      />
      <div
        aria-hidden="true"
        className="nxt-grid-columns pointer-events-none absolute inset-0 mx-auto max-w-6xl opacity-45"
      />
      <header className="relative z-10 flex h-16 items-center justify-between border-b border-border/80 bg-card/75 px-4 backdrop-blur-md sm:px-6">
        <Link href="/">
          <NxtStepBrand size={30} />
        </Link>
        <ThemeToggle />
      </header>
      <main className="relative z-10 flex flex-1 items-center justify-center p-4 sm:p-8">
        {children}
      </main>
    </div>
  );
}
