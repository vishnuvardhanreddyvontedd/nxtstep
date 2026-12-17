export const APP_NAME = "NxtStep" as const;
export const APP_TAGLINE = "Search. Plan. Progress." as const;

export const brandColors = {
  accentLight: "#7565E8",
  accentLightHover: "#6352DA",
  accentDark: "#8B7CFF",
  accentDarkHover: "#7B6BF2",
  progressAccent: "#B8E0D2",
  secondaryHighlight: "#F0C9A8",
  secondarySurface: "#D9D5CC",
  success: "#22C55E",
  warning: "#F59E0B",
  error: "#EF4444",
} as const;

export const lightThemeColors = {
  mode: "light",
  background: "#F7F6F2",
  card: "#FFFFFF",
  elevated: "#EFECE4",
  secondarySurface: "#D9D5CC",
  textPrimary: "#171717",
  textSecondary: "#525252",
  mutedText: "#737373",
  primary: brandColors.accentLight,
  primaryHover: brandColors.accentLightHover,
  primarySoft: "rgba(117, 101, 232, 0.12)",
  primaryForeground: "#FFFFFF",
  progressAccent: brandColors.progressAccent,
  progressForeground: "#134E4A",
  secondaryHighlight: brandColors.secondaryHighlight,
  highlightForeground: "#7C2D12",
  border: "#E5E3DC",
  inputBorder: "#DDDAD0",
  success: brandColors.success,
  warning: brandColors.warning,
  error: brandColors.error,
} as const;

export const darkThemeColors = {
  mode: "dark",
  background: "#111118",
  card: "#1B1B27",
  elevated: "#242434",
  secondarySurface: "#2D2D40",
  textPrimary: "#F7F6F2",
  textSecondary: "#A1A1AA",
  mutedText: "#8C8C98",
  primary: brandColors.accentDark,
  primaryHover: brandColors.accentDarkHover,
  primarySoft: "rgba(139, 124, 255, 0.16)",
  primaryForeground: "#111118",
  progressAccent: brandColors.progressAccent,
  progressForeground: "#0F3D36",
  secondaryHighlight: brandColors.secondaryHighlight,
  highlightForeground: "#3F1D0B",
  border: "#2B2B3D",
  inputBorder: "#343449",
  success: brandColors.success,
  warning: brandColors.warning,
  error: brandColors.error,
} as const;

export type ThemeMode = "light" | "dark";
export type ThemeColors = typeof lightThemeColors | typeof darkThemeColors;
