"use client";

import { Loader2 } from "lucide-react";
import Link, { useLinkStatus, type LinkProps } from "next/link";
import * as React from "react";
import { cn } from "@/lib/utils";

function PendingLinkInner({
  children,
  showSpinner,
  spinnerClassName,
}: {
  children: React.ReactNode;
  showSpinner: boolean;
  spinnerClassName?: string;
}) {
  const { pending } = useLinkStatus();

  return (
    <>
      {pending && showSpinner ? (
        <Loader2 className={cn("size-3.5 shrink-0 animate-spin", spinnerClassName)} />
      ) : null}
      {children}
    </>
  );
}

export type PendingLinkProps = LinkProps &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> & {
    showSpinner?: boolean;
    spinnerClassName?: string;
  };

/**
 * Link wrapper using Next.js useLinkStatus() so navigation buttons show an active
 * spinner until the destination route renders.
 */
export function PendingLink({
  children,
  className,
  showSpinner = true,
  spinnerClassName,
  ...props
}: PendingLinkProps) {
  return (
    <Link className={cn("transition-opacity", className)} {...props}>
      <PendingLinkInner showSpinner={showSpinner} spinnerClassName={spinnerClassName}>
        {children}
      </PendingLinkInner>
    </Link>
  );
}
