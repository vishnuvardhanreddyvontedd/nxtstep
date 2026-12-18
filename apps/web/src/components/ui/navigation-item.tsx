"use client";

import { Loader2 } from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import * as React from "react";
import { cn } from "@/lib/utils";

export interface NavigationItemProps {
  href: string;
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  badge?: string | number;
  onClick?: () => void;
  className?: string;
}

function NavigationItemContent({
  label,
  icon,
  active,
  badge,
}: {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  badge?: string | number;
}) {
  const { pending } = useLinkStatus();

  return (
    <>
      <span className="flex items-center gap-3">
        <span className={cn("shrink-0", pending && "text-primary")}>{icon}</span>
        <span className={cn(pending && !active && "font-medium text-foreground")}>{label}</span>
      </span>
      {pending ? (
        <Loader2 className="size-3.5 shrink-0 animate-spin text-primary" aria-hidden="true" />
      ) : badge !== undefined ? (
        <span className="rounded-full bg-elevated px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
          {badge}
        </span>
      ) : null}
    </>
  );
}

export function NavigationItem({
  href,
  label,
  icon,
  active = false,
  badge,
  onClick,
  className,
}: NavigationItemProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-10 items-center justify-between gap-3 rounded-[12px] px-3 py-2 text-sm transition-colors duration-150",
        active
          ? "bg-primary/12 font-medium text-primary"
          : "text-muted-foreground hover:bg-elevated hover:text-foreground",
        className,
      )}
    >
      <NavigationItemContent label={label} icon={icon} active={active} badge={badge} />
    </Link>
  );
}
