import { APP_NAME } from "@nxtstep/shared";
import * as React from "react";
import { cn } from "@/lib/utils";

type NxtStepLogoProps = {
  size?: number;
  variant?: "mark" | "appIcon";
  className?: string;
};

export function NxtStepLogo({ size = 36, variant = "mark", className }: NxtStepLogoProps) {
  const maskId = React.useId();
  const isAppIcon = variant === "appIcon";

  return (
    <svg
      width={size}
      height={size}
      viewBox={isAppIcon ? "0 0 100 100" : "18 16 66 64"}
      fill="none"
      role="img"
      aria-label={`${APP_NAME} logo`}
      className={cn(isAppIcon ? "rounded-[10px]" : "text-foreground", className)}
    >
      <defs>
        <mask id={maskId}>
          <rect x="0" y="0" width="100" height="100" fill="white" />
          <circle cx="30" cy="71" r="2.1" fill="black" />
          <circle cx="70" cy="29.8" r="4.2" fill="black" />
        </mask>
      </defs>
      {isAppIcon ? <rect width="100" height="100" rx="22" fill="#08080A" /> : null}
      <g mask={`url(#${maskId})`}>
        <path
          d="M 30 71 L 30 30.5 L 70 71"
          stroke={isAppIcon ? "#FFFFFF" : "currentColor"}
          strokeWidth="9.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M 70 71 L 70 30" stroke="#5B4EE8" strokeWidth="9.6" strokeLinecap="round" />
        <circle cx="70" cy="29.8" r="9.8" fill="#5B4EE8" />
      </g>
    </svg>
  );
}

export function NxtStepBrand({
  size = 32,
  showTagline = false,
  tagline,
}: {
  size?: number;
  showTagline?: boolean;
  tagline?: string;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <NxtStepLogo size={size} variant="mark" className="shrink-0" />
      <div className="flex flex-col leading-none">
        <span className="font-heading text-[18px] font-bold tracking-tight">
          <span className="text-foreground">Nxt</span>
          <span className="text-[#5B4EE8]">Step</span>
        </span>
        {showTagline && tagline ? (
          <span className="mt-1 text-[11px] font-medium text-muted-foreground">{tagline}</span>
        ) : null}
      </div>
    </div>
  );
}
