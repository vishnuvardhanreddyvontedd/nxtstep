"use client";

import { getProgressRingGeometry } from "@nxtstep/design-tokens";
import { motion } from "framer-motion";
import * as React from "react";
import { cn } from "@/lib/utils";

export interface ProgressProps extends React.ComponentProps<"div"> {
  value: number;
  indicatorClassName?: string;
  tone?: "brand" | "mint";
}

export function ProgressBar({
  value,
  className,
  indicatorClassName,
  tone = "brand",
  ...props
}: ProgressProps) {
  const safeValue = Math.max(0, Math.min(100, value));

  return (
    <div
      data-slot="progress"
      role="progressbar"
      aria-valuenow={safeValue}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-elevated", className)}
      {...props}
    >
      <motion.div
        initial={false}
        animate={{ width: `${safeValue}%` }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "h-full rounded-full",
          tone === "mint" ? "bg-progress-accent" : "bg-primary",
          indicatorClassName,
        )}
      />
    </div>
  );
}

export const Progress = ProgressBar;

export interface ProgressRingProps {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  tone?: "brand" | "mint";
  className?: string;
}

export function ProgressRing({
  value,
  size = 64,
  strokeWidth = 6,
  label,
  tone = "brand",
  className,
}: ProgressRingProps) {
  const { clampedPercent, radius, circumference, strokeDashoffset } = getProgressRingGeometry(
    value,
    size,
    strokeWidth,
  );
  const center = size / 2;

  return (
    <div
      className={cn("relative inline-flex items-center justify-center", className)}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={clampedPercent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? `${clampedPercent}% progress`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="var(--elevated)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={tone === "mint" ? "var(--progress-accent)" : "var(--primary)"}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={false}
          animate={{ strokeDashoffset }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <span className="absolute font-heading text-xs font-semibold tabular-nums text-foreground">
        {clampedPercent}%
      </span>
    </div>
  );
}
