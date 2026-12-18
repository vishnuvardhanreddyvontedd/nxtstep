/** 4px / 8px spacing scale (in pixels) */
export const spacingScale = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
  20: 80,
} as const;

/** Unified component radii (in pixels) */
export const borderRadii = {
  xs: 6,
  sm: 8,
  button: 12,
  input: 12,
  md: 12,
  card: 16,
  cardLg: 20,
  sheet: 24,
  full: 9999,
} as const;

/** Cross-platform shadow / native elevation tokens */
export const elevationTokens = {
  none: {
    css: "none",
    native: {
      shadowColor: "#171717",
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0,
      shadowRadius: 0,
      elevation: 0,
    },
  },
  subtle: {
    css: "0 2px 5px rgba(23, 23, 23, 0.04), 0 6px 18px rgba(23, 23, 23, 0.04)",
    native: {
      shadowColor: "#171717",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 10,
      elevation: 2,
    },
  },
  card: {
    css: "0 2px 6px rgba(23, 23, 23, 0.04), 0 12px 32px rgba(23, 23, 23, 0.07)",
    native: {
      shadowColor: "#171717",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.09,
      shadowRadius: 16,
      elevation: 4,
    },
  },
  floating: {
    css: "0 30px 60px -12px rgba(23, 23, 23, 0.18), 0 18px 36px -18px rgba(23, 23, 23, 0.22)",
    native: {
      shadowColor: "#171717",
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.16,
      shadowRadius: 24,
      elevation: 8,
    },
  },
} as const;

export const componentDimensions = {
  touchTargetMin: 44,
  touchTargetComfortable: 48,
  buttonHeightSm: 36,
  buttonHeightMd: 44,
  buttonHeightLg: 48,
  inputHeight: 44,
  sidebarWidth: 256,
  headerHeight: 64,
  tabBarHeight: 68,
  maxContentWidth: 1200,
} as const;

export const breakpoints = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1536,
} as const;
