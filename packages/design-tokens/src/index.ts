export * from "./colors";
export * from "./contracts";
export * from "./layout";
export * from "./motion";
export * from "./typography";

import { brandColors, darkThemeColors, lightThemeColors } from "./colors";
import {
  borderRadii,
  breakpoints,
  componentDimensions,
  elevationTokens,
  spacingScale,
} from "./layout";
import { animationDurations, animationEasings, transitionTokens } from "./motion";
import { typographyTokens } from "./typography";

export const designTokens = {
  brand: brandColors,
  themes: {
    light: lightThemeColors,
    dark: darkThemeColors,
  },
  spacing: spacingScale,
  radii: borderRadii,
  elevation: elevationTokens,
  dimensions: componentDimensions,
  breakpoints,
  typography: typographyTokens,
  transitions: transitionTokens,
  motion: {
    durations: animationDurations,
    easings: animationEasings,
  },
} as const;
