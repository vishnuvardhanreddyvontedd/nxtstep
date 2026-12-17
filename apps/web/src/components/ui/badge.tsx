import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors duration-150",
  {
    variants: {
      variant: {
        default: "border-primary/25 bg-primary/12 text-primary",
        secondary: "border-border bg-elevated text-muted-foreground",
        neutral: "border-border bg-elevated text-muted-foreground",
        progress:
          "border-progress-accent/70 bg-progress-accent/45 text-[#134E4A] dark:text-[#B8E0D2] dark:bg-progress-accent/15",
        highlight:
          "border-highlight/80 bg-highlight/50 text-[#7C2D12] dark:text-[#F0C9A8] dark:bg-highlight/15",
        cyan: "border-progress-accent/70 bg-progress-accent/40 text-foreground dark:text-[#B8E0D2] dark:bg-progress-accent/15",
        success: "border-success/30 bg-success/12 text-[#15803D] dark:text-success",
        warning: "border-warning/35 bg-warning/15 text-[#B45309] dark:text-warning",
        destructive: "border-destructive/30 bg-destructive/12 text-destructive",
        error: "border-destructive/30 bg-destructive/12 text-destructive",
        outline: "border-border bg-transparent text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export type BadgeProps = React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>;

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { badgeVariants };
