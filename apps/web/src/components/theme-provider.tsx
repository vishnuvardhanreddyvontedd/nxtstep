"use client";

import { MotionConfig } from "framer-motion";
import * as React from "react";
import { flushSync } from "react-dom";
import type { ThemePreference } from "@nxtstep/shared";
import { launchThemeSprinkles } from "@/components/theme-sprinkles";

interface WipeOrigin {
  x: number;
  y: number;
}

interface ThemeContextValue {
  theme: ThemePreference;
  resolvedTheme: "light" | "dark";
  setTheme: (theme: ThemePreference, origin?: WipeOrigin) => void;
  toggleTheme: (origin?: WipeOrigin) => void;
}

const STORAGE_KEY = "nxtstep-theme-v2";
const THEME_EVENT = "nxtstep-theme-change";

const ThemeContext = React.createContext<ThemeContextValue | null>(null);

function getSystemTheme(): "light" | "dark" {
  if (typeof window === "undefined") {
    return "light";
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function readStoredTheme(): ThemePreference {
  if (typeof window === "undefined") {
    return "light";
  }
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored === "light" || stored === "dark" || stored === "system" ? stored : "light";
}

function resolveThemeValue(theme: ThemePreference): "light" | "dark" {
  return theme === "system" ? getSystemTheme() : theme;
}

function applyThemeClass(resolved: "light" | "dark") {
  const root = document.documentElement;
  if (resolved === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
}

function subscribeTheme(callback: () => void): () => void {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const onChange = () => callback();

  window.addEventListener("storage", onChange);
  window.addEventListener(THEME_EVENT, onChange);
  media.addEventListener("change", onChange);

  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(THEME_EVENT, onChange);
    media.removeEventListener("change", onChange);
  };
}

function buildRadialWaveKeyframes(x: number, y: number, maxRadius: number): Keyframe[] {
  const points = 72;
  const frames = [
    { ratio: 0, amp1: 0, amp2: 0, phase: 0 },
    { ratio: 0.14, amp1: 0.036, amp2: 0.015, phase: 0.35 },
    { ratio: 0.34, amp1: 0.052, amp2: 0.022, phase: 0.9 },
    { ratio: 0.56, amp1: 0.056, amp2: 0.024, phase: 1.55 },
    { ratio: 0.78, amp1: 0.044, amp2: 0.018, phase: 2.15 },
    { ratio: 0.96, amp1: 0.022, amp2: 0.01, phase: 2.65 },
    { ratio: 1.14, amp1: 0, amp2: 0, phase: 3.0 },
  ];

  return frames.map(({ ratio, amp1, amp2, phase }) => {
    const coords: string[] = [];
    for (let i = 0; i < points; i++) {
      const angle = (i / points) * Math.PI * 2;
      const waveOffset =
        amp1 * Math.sin(angle * 5 + phase) + amp2 * Math.cos(angle * 3 - phase * 0.7);
      const radius = Math.max(0, maxRadius * (ratio + waveOffset));
      const px = x + radius * Math.cos(angle);
      const py = y + radius * Math.sin(angle);
      coords.push(`${px.toFixed(1)}px ${py.toFixed(1)}px`);
    }
    return { clipPath: `polygon(${coords.join(", ")})` };
  });
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = React.useSyncExternalStore(
    subscribeTheme,
    readStoredTheme,
    (): ThemePreference => "light",
  );
  const resolvedTheme = React.useSyncExternalStore(
    subscribeTheme,
    () => resolveThemeValue(readStoredTheme()),
    (): "light" | "dark" => "light",
  );

  const activeSprinklesCleanupRef = React.useRef<(() => void) | null>(null);

  React.useEffect(() => {
    applyThemeClass(resolvedTheme);
  }, [resolvedTheme]);

  React.useEffect(() => {
    return () => {
      activeSprinklesCleanupRef.current?.();
      activeSprinklesCleanupRef.current = null;
    };
  }, []);

  const commitTheme = React.useCallback((nextTheme: ThemePreference) => {
    window.localStorage.setItem(STORAGE_KEY, nextTheme);
    applyThemeClass(resolveThemeValue(nextTheme));
    window.dispatchEvent(new Event(THEME_EVENT));
  }, []);

  const setTheme = React.useCallback(
    (nextTheme: ThemePreference, origin?: WipeOrigin) => {
      const nextResolved = resolveThemeValue(nextTheme);
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const startVT = (
        document as Document & {
          startViewTransition?: (cb: () => void) => { ready: Promise<void> };
        }
      ).startViewTransition;

      if (!startVT || reducedMotion || nextResolved === resolvedTheme) {
        commitTheme(nextTheme);
        return;
      }

      const x = origin?.x ?? window.innerWidth / 2;
      const y = origin?.y ?? window.innerHeight / 2;
      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      const transition = startVT.call(document, () => {
        flushSync(() => {
          commitTheme(nextTheme);
        });
      });

      void transition.ready.then(() => {
        activeSprinklesCleanupRef.current?.();
        activeSprinklesCleanupRef.current = launchThemeSprinkles({
          x,
          y,
          maxRadius,
          targetTheme: nextResolved,
        });

        document.documentElement.animate(buildRadialWaveKeyframes(x, y, maxRadius), {
          duration: 920,
          easing: "cubic-bezier(0.37, 0, 0.22, 1)",
          pseudoElement: "::view-transition-new(root)",
        });
      });
    },
    [commitTheme, resolvedTheme],
  );

  const toggleTheme = React.useCallback(
    (origin?: WipeOrigin) => {
      setTheme(resolvedTheme === "dark" ? "light" : "dark", origin);
    },
    [resolvedTheme, setTheme],
  );

  const value = React.useMemo(
    () => ({ theme, resolvedTheme, setTheme, toggleTheme }),
    [theme, resolvedTheme, setTheme, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = React.useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}
