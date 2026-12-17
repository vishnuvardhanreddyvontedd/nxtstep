export const fontFamilies = {
  heading: "Space Grotesk",
  body: "Inter",
  mono: "ui-monospace, SFMono-Regular, Menlo, monospace",
} as const;

/** Font face names registered by @expo-google-fonts on native mobile */
export const nativeFontFaces = {
  headingMedium: "SpaceGrotesk_500Medium",
  headingSemiBold: "SpaceGrotesk_600SemiBold",
  headingBold: "SpaceGrotesk_700Bold",
  bodyRegular: "Inter_400Regular",
  bodyMedium: "Inter_500Medium",
  bodySemiBold: "Inter_600SemiBold",
} as const;

export const fontWeights = {
  regular: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
} as const;

export const typographyScale = {
  hero: {
    fontSize: 52,
    lineHeight: 56,
    letterSpacing: -1.4,
    fontWeight: fontWeights.bold,
    family: "heading",
  },
  h1: {
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.8,
    fontWeight: fontWeights.semibold,
    family: "heading",
  },
  h2: {
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.5,
    fontWeight: fontWeights.semibold,
    family: "heading",
  },
  h3: {
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.3,
    fontWeight: fontWeights.semibold,
    family: "heading",
  },
  bodyLg: {
    fontSize: 17,
    lineHeight: 27,
    letterSpacing: -0.1,
    fontWeight: fontWeights.regular,
    family: "body",
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0,
    fontWeight: fontWeights.regular,
    family: "body",
  },
  bodySm: {
    fontSize: 13,
    lineHeight: 19,
    letterSpacing: 0,
    fontWeight: fontWeights.regular,
    family: "body",
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
    fontWeight: fontWeights.medium,
    family: "body",
  },
  micro: {
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.6,
    fontWeight: fontWeights.semibold,
    family: "body",
  },
} as const;

export const typographyTokens = {
  fontFamily: fontFamilies,
  nativeFontFaces,
  fontWeight: fontWeights,
  scale: typographyScale,
} as const;
