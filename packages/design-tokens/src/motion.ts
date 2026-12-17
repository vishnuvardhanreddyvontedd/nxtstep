export const animationDurations = {
  instantMs: 120,
  fastMs: 160,
  normalMs: 220,
  smoothMs: 300,
  progressMs: 450,
} as const;

export const animationEasings = {
  standard: [0.22, 1, 0.36, 1] as const,
  exit: [0.4, 0, 1, 1] as const,
  springGentle: {
    damping: 24,
    stiffness: 260,
    mass: 0.9,
  },
} as const;

export const transitionTokens = {
  ...animationDurations,
  easings: animationEasings,
} as const;
