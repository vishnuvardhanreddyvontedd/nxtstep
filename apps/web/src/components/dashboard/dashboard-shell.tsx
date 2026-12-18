"use client";

import { getLevelProgress, type UserProfile } from "@nxtstep/shared";
import {
  BarChart3,
  Bot,
  CheckSquare,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Settings,
  Target,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";
import { Avatar, Button, Modal, NavigationItem, ProgressBar } from "@/components/design-system";
import { NxtStepBrand } from "@/components/nxtstep-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/roadmap", label: "Roadmap", icon: Map },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/mentor", label: "AI Mentor", icon: Bot },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

export function DashboardShell({
  profile,
  email,
  children,
}: {
  profile: UserProfile;
  email: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const [confirmSignOutOpen, setConfirmSignOutOpen] = React.useState(false);
  const lastSyncRef = React.useRef<number>(0);

  React.useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastSyncRef.current < 10_000) return;
      lastSyncRef.current = now;
      router.refresh();
    };

    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [router]);

  React.useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    let timer: ReturnType<typeof setTimeout> | null = null;

    const scheduleRefresh = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        React.startTransition(() => {
          router.refresh();
        });
      }, 650);
    };

    const channel = supabase
      .channel(`web-sync-${profile.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tasks",
          filter: `user_id=eq.${profile.id}`,
        },
        scheduleRefresh,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "milestones",
          filter: `user_id=eq.${profile.id}`,
        },
        scheduleRefresh,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "goals",
          filter: `user_id=eq.${profile.id}`,
        },
        scheduleRefresh,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "roadmap_phases",
          filter: `user_id=eq.${profile.id}`,
        },
        scheduleRefresh,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "daily_activity",
          filter: `user_id=eq.${profile.id}`,
        },
        scheduleRefresh,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "profiles",
          filter: `id=eq.${profile.id}`,
        },
        scheduleRefresh,
      )
      .subscribe();

    return () => {
      if (timer) clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [profile.id, router]);

  const levelInfo = getLevelProgress(profile.totalXp);
  const displayName = profile.fullName ?? email;

  const handleSignOut = async () => {
    setSigningOut(true);
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const renderNavLinks = (onNavigate?: () => void) =>
    NAV_ITEMS.map((item) => {
      const Icon = item.icon;
      const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
      return (
        <NavigationItem
          key={item.href}
          href={item.href}
          label={item.label}
          icon={<Icon className="size-4" />}
          active={isActive}
          onClick={onNavigate}
        />
      );
    });

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Fixed Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col justify-between border-r border-border bg-card px-4 py-5 lg:flex">
        <div>
          <Link href="/dashboard" className="block px-1.5">
            <NxtStepBrand size={30} />
          </Link>
          <nav className="mt-7 space-y-1" aria-label="Dashboard sidebar">
            {renderNavLinks()}
          </nav>
        </div>

        <div className="space-y-3">
          <div className="rounded-[14px] border border-border bg-background p-3.5">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="font-heading text-foreground">Level {levelInfo.level}</span>
              <span className="font-semibold text-primary tabular-nums">
                {levelInfo.totalXp} XP
              </span>
            </div>
            <ProgressBar value={levelInfo.progressPercent} tone="mint" className="mt-2 h-1.5" />
            <p className="mt-1.5 text-[11px] text-muted-foreground tabular-nums">
              Next level at {levelInfo.nextLevelXp} XP
            </p>
          </div>

          <Button
            variant="ghost"
            className="w-full justify-start"
            onClick={() => setConfirmSignOutOpen(true)}
            disabled={signingOut}
          >
            <LogOut className="size-4" />
            <span>{signingOut ? "Signing out..." : "Log out"}</span>
          </Button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close sidebar" : "Open sidebar"}
            >
              {mobileMenuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </Button>
            <div className="lg:hidden">
              <NxtStepBrand size={28} />
            </div>
            <div className="hidden items-center gap-2.5 lg:flex">
              <Avatar name={displayName} src={profile.avatarUrl} size="sm" />
              <span className="text-sm font-medium text-foreground">{displayName}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Button
              variant="outline"
              size="sm"
              className="lg:hidden"
              onClick={() => setConfirmSignOutOpen(true)}
              disabled={signingOut}
            >
              <LogOut className="size-3.5" />
              <span>Log out</span>
            </Button>
          </div>
        </header>

        {mobileMenuOpen ? (
          <div className="border-b border-border bg-card px-4 py-3 lg:hidden">
            <nav className="space-y-1" aria-label="Mobile dashboard navigation">
              {renderNavLinks(() => setMobileMenuOpen(false))}
            </nav>
          </div>
        ) : null}

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      <Modal
        open={confirmSignOutOpen}
        onClose={() => {
          if (!signingOut) setConfirmSignOutOpen(false);
        }}
        title="Log out of NxtStep?"
        description="You will need to sign back in to access your roadmap, daily tasks, and AI Mentor."
      >
        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={signingOut}
            onClick={() => setConfirmSignOutOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
          >
            <LogOut className="size-4" />
            <span>{signingOut ? "Signing out..." : "Confirm Log out"}</span>
          </Button>
        </div>
      </Modal>
    </div>
  );
}
