import { describe, expect, it } from "vitest";
import {
  APP_NAME,
  APP_TAGLINE,
  componentDimensions,
  darkThemeColors,
  designTokens,
  getAvatarInitials,
  getPriorityBadgeTone,
  getProgressRingGeometry,
  lightThemeColors,
  typographyScale,
} from "../index";

describe("@nxtstep/design-tokens", () => {
  it("defines unified light-default and dark themes", () => {
    expect(APP_NAME).toBe("NxtStep");
    expect(APP_TAGLINE).toBe("Search. Plan. Progress.");

    expect(lightThemeColors.mode).toBe("light");
    expect(lightThemeColors.background).toBe("#F7F6F2");
    expect(lightThemeColors.textPrimary).toBe("#171717");
    expect(lightThemeColors.primary).toBe("#7565E8");
    expect(lightThemeColors.secondarySurface).toBe("#D9D5CC");
    expect(lightThemeColors.progressAccent).toBe("#B8E0D2");
    expect(lightThemeColors.secondaryHighlight).toBe("#F0C9A8");
    expect(lightThemeColors.border).toBe("#E5E3DC");

    expect(darkThemeColors.mode).toBe("dark");
    expect(darkThemeColors.background).toBe("#111118");
    expect(darkThemeColors.card).toBe("#1B1B27");
    expect(darkThemeColors.textPrimary).toBe("#F7F6F2");
    expect(darkThemeColors.textSecondary).toBe("#A1A1AA");
    expect(darkThemeColors.primary).toBe("#8B7CFF");
  });

  it("exposes Space Grotesk headings, Inter body, and accessible mobile touch targets", () => {
    expect(designTokens.typography.fontFamily.heading).toBe("Space Grotesk");
    expect(designTokens.typography.fontFamily.body).toBe("Inter");
    expect(typographyScale.hero.family).toBe("heading");
    expect(typographyScale.body.family).toBe("body");
    expect(componentDimensions.touchTargetMin).toBeGreaterThanOrEqual(44);
    expect(componentDimensions.touchTargetComfortable).toBeGreaterThanOrEqual(48);
  });

  it("computes shared progress ring geometry, avatar initials, and priority tones", () => {
    const ring = getProgressRingGeometry(50, 64, 6);
    expect(ring.clampedPercent).toBe(50);
    expect(ring.radius).toBe(29);
    expect(ring.strokeDashoffset).toBeCloseTo(ring.circumference / 2, 4);

    expect(getAvatarInitials("Vishnu Vardhan")).toBe("VV");
    expect(getAvatarInitials("builder@nxtstep.ai")).toBe("BU");
    expect(getAvatarInitials("")).toBe("NS");

    expect(getPriorityBadgeTone("urgent")).toBe("error");
    expect(getPriorityBadgeTone("high")).toBe("warning");
    expect(getPriorityBadgeTone("medium")).toBe("default");
    expect(getPriorityBadgeTone("low")).toBe("neutral");
  });
});
