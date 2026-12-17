import { getAvatarInitials } from "@nxtstep/design-tokens";
import Image from "next/image";
import * as React from "react";
import { cn } from "@/lib/utils";

const AVATAR_SIZES = {
  sm: { px: 32, cls: "size-8 text-xs" },
  md: { px: 40, cls: "size-10 text-sm" },
  lg: { px: 52, cls: "size-13 text-base" },
} as const;

export interface AvatarProps {
  name?: string | null;
  src?: string | null;
  size?: keyof typeof AVATAR_SIZES;
  className?: string;
}

export function Avatar({ name, src, size = "md", className }: AvatarProps) {
  const cfg = AVATAR_SIZES[size];
  const initials = getAvatarInitials(name);

  if (src) {
    return (
      <div
        className={cn(
          "relative shrink-0 overflow-hidden rounded-full border border-border bg-elevated",
          cfg.cls,
          className,
        )}
      >
        <Image
          src={src}
          alt={name ?? "User avatar"}
          width={cfg.px}
          height={cfg.px}
          unoptimized
          className="size-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      aria-label={name ?? "User avatar"}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border border-primary/25 bg-primary/12 font-heading font-semibold text-primary",
        cfg.cls,
        className,
      )}
    >
      {initials}
    </div>
  );
}
