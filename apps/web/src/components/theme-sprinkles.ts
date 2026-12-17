export interface ThemeSprinkleOptions {
  x: number;
  y: number;
  maxRadius: number;
  targetTheme: "light" | "dark";
}

type SprinkleShape = "sparkle" | "dot" | "glint";

interface SprinkleSpec {
  shape: SprinkleShape;
  size: number;
  color: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  delay: number;
  duration: number;
  rotationStart: number;
  rotationEnd: number;
  peakOpacity: number;
}

const DARK_PALETTE = ["#8B7CFF", "#B8E0D2", "#F7F6F2", "#F0C9A8"] as const;
const LIGHT_PALETTE = ["#7565E8", "#F0C9A8", "#B8E0D2", "#E6B88A"] as const;

const STAR_SVG_NS = "http://www.w3.org/2000/svg";

function createSprinkleNode(spec: SprinkleSpec): HTMLElement | SVGSVGElement {
  if (spec.shape === "sparkle") {
    const svg = document.createElementNS(STAR_SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(spec.size));
    svg.setAttribute("height", String(spec.size));
    svg.style.position = "absolute";
    svg.style.left = "0";
    svg.style.top = "0";
    svg.style.marginLeft = `${(-spec.size / 2).toFixed(1)}px`;
    svg.style.marginTop = `${(-spec.size / 2).toFixed(1)}px`;
    svg.style.pointerEvents = "none";
    svg.style.willChange = "transform, opacity";

    const path = document.createElementNS(STAR_SVG_NS, "path");
    path.setAttribute("d", "M12 1.5L14.4 9.6L22.5 12L14.4 14.4L12 22.5L9.6 14.4L1.5 12L9.6 9.6Z");
    path.setAttribute("fill", spec.color);
    svg.appendChild(path);
    return svg;
  }

  const el = document.createElement("span");
  el.style.position = "absolute";
  el.style.left = "0";
  el.style.top = "0";
  el.style.pointerEvents = "none";
  el.style.willChange = "transform, opacity";
  el.style.backgroundColor = spec.color;

  if (spec.shape === "glint") {
    const width = Math.max(2.5, spec.size * 0.34);
    const height = spec.size * 1.15;
    el.style.width = `${width.toFixed(1)}px`;
    el.style.height = `${height.toFixed(1)}px`;
    el.style.marginLeft = `${(-width / 2).toFixed(1)}px`;
    el.style.marginTop = `${(-height / 2).toFixed(1)}px`;
    el.style.borderRadius = "9999px";
  } else {
    el.style.width = `${spec.size.toFixed(1)}px`;
    el.style.height = `${spec.size.toFixed(1)}px`;
    el.style.marginLeft = `${(-spec.size / 2).toFixed(1)}px`;
    el.style.marginTop = `${(-spec.size / 2).toFixed(1)}px`;
    el.style.borderRadius = "9999px";
    el.style.boxShadow = `0 0 8px ${spec.color}55`;
  }

  return el;
}

function buildSprinkleSpecs(options: ThemeSprinkleOptions): SprinkleSpec[] {
  const { x, y, maxRadius, targetTheme } = options;
  const palette = targetTheme === "dark" ? DARK_PALETTE : LIGHT_PALETTE;
  const shapes: SprinkleShape[] = ["sparkle", "dot", "glint", "sparkle", "dot"];
  const specs: SprinkleSpec[] = [];

  // Inner burst around the toggle control
  const innerCount = 10;
  for (let i = 0; i < innerCount; i++) {
    const baseAngle = (i / innerCount) * Math.PI * 2 + (i % 2 === 0 ? 0.14 : -0.11);
    const startDist = 10 + (i % 3) * 6;
    const endDist = 78 + (i % 4) * 24;
    const angleDeg = (baseAngle * 180) / Math.PI;
    const shape = shapes[i % shapes.length] ?? "sparkle";

    specs.push({
      shape,
      size: shape === "sparkle" ? 11 + (i % 3) * 2 : shape === "glint" ? 9 : 4.5 + (i % 2) * 1.5,
      color: palette[i % palette.length] ?? "#8B7CFF",
      startX: x + Math.cos(baseAngle) * startDist,
      startY: y + Math.sin(baseAngle) * startDist,
      endX: x + Math.cos(baseAngle + 0.18) * endDist,
      endY: y + Math.sin(baseAngle + 0.18) * endDist,
      delay: (i % 4) * 32,
      duration: 680 + (i % 3) * 85,
      rotationStart: shape === "glint" ? angleDeg + 90 : -18,
      rotationEnd: shape === "glint" ? angleDeg + 106 : 28,
      peakOpacity: 0.92,
    });
  }

  // Outer wavefront shimmer following the slower radial wave outward
  const outerCount = 14;
  const outerReach = Math.min(Math.max(maxRadius * 0.54, 240), 540);
  for (let i = 0; i < outerCount; i++) {
    const baseAngle = (i / outerCount) * Math.PI * 2 + 0.27;
    const startDist = 64 + (i % 3) * 28;
    const endDist = outerReach * (0.58 + (i % 4) * 0.12);
    const angleDeg = (baseAngle * 180) / Math.PI;
    const shape = shapes[(i + 2) % shapes.length] ?? "sparkle";

    specs.push({
      shape,
      size: shape === "sparkle" ? 10 + (i % 3) * 2.5 : shape === "glint" ? 10 : 4 + (i % 3),
      color: palette[(i + 1) % palette.length] ?? "#8B7CFF",
      startX: x + Math.cos(baseAngle) * startDist,
      startY: y + Math.sin(baseAngle) * startDist,
      endX: x + Math.cos(baseAngle - 0.14) * endDist,
      endY: y + Math.sin(baseAngle - 0.14) * endDist,
      delay: 120 + (i % 5) * 58,
      duration: 740 + (i % 4) * 75,
      rotationStart: shape === "glint" ? angleDeg + 90 : 12,
      rotationEnd: shape === "glint" ? angleDeg + 78 : -32,
      peakOpacity: 0.84,
    });
  }

  return specs;
}

export function launchThemeSprinkles(options: ThemeSprinkleOptions): () => void {
  if (typeof document === "undefined" || !document.body) {
    return () => {};
  }

  const overlay = document.createElement("div");
  overlay.setAttribute("data-theme-sprinkles", "true");
  overlay.setAttribute("aria-hidden", "true");
  overlay.setAttribute("popover", "manual");
  overlay.style.position = "fixed";
  overlay.style.inset = "0";
  overlay.style.width = "100vw";
  overlay.style.height = "100vh";
  overlay.style.margin = "0";
  overlay.style.padding = "0";
  overlay.style.border = "0";
  overlay.style.background = "transparent";
  overlay.style.pointerEvents = "none";
  overlay.style.overflow = "hidden";
  overlay.style.zIndex = "2147483647";

  const specs = buildSprinkleSpecs(options);
  let maxFinishMs = 0;

  for (const spec of specs) {
    const node = createSprinkleNode(spec);
    overlay.appendChild(node);

    const midX = spec.startX + (spec.endX - spec.startX) * 0.52;
    const midY = spec.startY + (spec.endY - spec.startY) * 0.52;

    node.animate(
      [
        {
          opacity: 0,
          transform: `translate3d(${spec.startX.toFixed(1)}px, ${spec.startY.toFixed(1)}px, 0) scale(0.25) rotate(${spec.rotationStart.toFixed(0)}deg)`,
        },
        {
          opacity: spec.peakOpacity,
          offset: 0.24,
          transform: `translate3d(${(spec.startX + (midX - spec.startX) * 0.55).toFixed(1)}px, ${(spec.startY + (midY - spec.startY) * 0.55).toFixed(1)}px, 0) scale(1.08) rotate(${((spec.rotationStart + spec.rotationEnd) * 0.45).toFixed(0)}deg)`,
        },
        {
          opacity: spec.peakOpacity * 0.72,
          offset: 0.68,
          transform: `translate3d(${midX.toFixed(1)}px, ${midY.toFixed(1)}px, 0) scale(0.92) rotate(${((spec.rotationStart + spec.rotationEnd) * 0.78).toFixed(0)}deg)`,
        },
        {
          opacity: 0,
          transform: `translate3d(${spec.endX.toFixed(1)}px, ${spec.endY.toFixed(1)}px, 0) scale(0.2) rotate(${spec.rotationEnd.toFixed(0)}deg)`,
        },
      ],
      {
        duration: spec.duration,
        delay: spec.delay,
        easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
        fill: "both",
      },
    );

    maxFinishMs = Math.max(maxFinishMs, spec.delay + spec.duration);
  }

  document.body.appendChild(overlay);

  const popoverHost = overlay as HTMLDivElement & {
    showPopover?: () => void;
    hidePopover?: () => void;
  };
  try {
    popoverHost.showPopover?.();
  } catch {
    // Fallback to fixed overlay z-index when Popover API is unavailable.
  }

  let cleanedUp = false;
  const cleanup = () => {
    if (cleanedUp) {
      return;
    }
    cleanedUp = true;
    window.clearTimeout(timer);
    try {
      popoverHost.hidePopover?.();
    } catch {
      // Ignore if already dismissed.
    }
    overlay.remove();
  };

  const timer = window.setTimeout(cleanup, maxFinishMs + 90);
  return cleanup;
}
