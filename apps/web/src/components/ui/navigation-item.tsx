import Link from "next/link";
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
      <span className="flex items-center gap-3">
        <span className="shrink-0">{icon}</span>
        <span>{label}</span>
      </span>
      {badge !== undefined ? (
        <span className="rounded-full bg-elevated px-2 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
          {badge}
        </span>
      ) : null}
    </Link>
  );
}
