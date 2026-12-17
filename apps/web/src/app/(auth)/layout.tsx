import Link from "next/link";
import type { ReactNode } from "react";
import { NxtStepBrand } from "@/components/nxtstep-logo";
import { ThemeToggle } from "@/components/theme-toggle";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex h-16 items-center justify-between border-b border-border bg-card/60 px-4 backdrop-blur-sm sm:px-6">
        <Link href="/">
          <NxtStepBrand size={30} />
        </Link>
        <ThemeToggle />
      </header>
      <main className="flex flex-1 items-center justify-center p-4 sm:p-8">{children}</main>
    </div>
  );
}
