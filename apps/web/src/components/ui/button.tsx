import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[12px] text-sm font-medium transition-all duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background hover:-translate-y-[1px] hover:shadow-md active:translate-y-0 active:scale-[0.95]",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-xs hover:bg-[#6352da] hover:shadow-primary/25 dark:hover:bg-[#7b6bf2]",
        gradient:
          "bg-primary text-primary-foreground shadow-sm hover:bg-[#6352da] hover:shadow-primary/25 dark:hover:bg-[#7b6bf2]",
        destructive:
          "bg-destructive text-white shadow-xs hover:bg-destructive/90 hover:shadow-destructive/25",
        outline:
          "border border-border bg-card text-foreground hover:bg-elevated hover:border-primary/40",
        secondary:
          "border border-border/80 bg-elevated text-foreground hover:bg-secondary-surface/60",
        ghost: "text-muted-foreground hover:bg-elevated hover:text-foreground hover:shadow-none",
        link: "text-primary underline-offset-4 hover:underline hover:translate-y-0 hover:shadow-none",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-[10px] px-3 text-xs",
        lg: "h-11 rounded-[12px] px-6 text-sm",
        icon: "h-10 w-10 rounded-[12px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export type ButtonProps = React.ComponentProps<"button"> & VariantProps<typeof buttonVariants>;

export function Button({ className, variant, size, type = "button", ...props }: ButtonProps) {
  return (
    <button
      data-slot="button"
      type={type}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export function PrimaryButton({
  className,
  size = "default",
  ...props
}: Omit<ButtonProps, "variant">) {
  return (
    <Button variant="default" size={size} className={cn("rounded-full", className)} {...props} />
  );
}

export function SecondaryButton({
  className,
  size = "default",
  ...props
}: Omit<ButtonProps, "variant">) {
  return (
    <Button variant="secondary" size={size} className={cn("rounded-full", className)} {...props} />
  );
}

export function IconButton({
  className,
  variant = "outline",
  ...props
}: Omit<ButtonProps, "size"> & { "aria-label": string }) {
  return <Button variant={variant} size="icon" className={cn("shrink-0", className)} {...props} />;
}

export { buttonVariants };
