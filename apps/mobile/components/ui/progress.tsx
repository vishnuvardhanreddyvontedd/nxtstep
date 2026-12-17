import {
  animationDurations,
  animationEasings,
  getProgressRingGeometry,
  nativeFontFaces,
} from "@nxtstep/design-tokens";
import * as React from "react";
import { Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { useMobileTheme } from "@/components/theme-provider";

const [x1, y1, x2, y2] = animationEasings.standard;
const easing = Easing.bezier(x1, y1, x2, y2);

export function ProgressBar({
  value,
  tone = "brand",
  height = 8,
}: {
  value: number;
  tone?: "brand" | "mint";
  height?: number;
}) {
  const { colors } = useMobileTheme();
  const safeValue = Math.max(0, Math.min(100, value));

  const fillStyle = useAnimatedStyle(() => ({
    width: withTiming(`${safeValue}%`, {
      duration: animationDurations.progressMs,
      easing,
    }),
  }));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: safeValue }}
      style={{
        height,
        width: "100%",
        borderRadius: 9999,
        overflow: "hidden",
        backgroundColor: colors.elevated,
      }}
    >
      <Animated.View
        style={[
          {
            height: "100%",
            borderRadius: 9999,
            backgroundColor: tone === "mint" ? colors.progressAccent : colors.primary,
          },
          fillStyle,
        ]}
      />
    </View>
  );
}

export function ProgressRing({
  value,
  size = 60,
  strokeWidth = 6,
  tone = "brand",
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  tone?: "brand" | "mint";
}) {
  const { colors } = useMobileTheme();
  const { clampedPercent, radius, circumference, strokeDashoffset } = getProgressRingGeometry(
    value,
    size,
    strokeWidth,
  );
  const center = size / 2;

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: clampedPercent }}
      style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}
    >
      <Svg width={size} height={size}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={colors.elevated}
          strokeWidth={strokeWidth}
        />
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={tone === "mint" ? colors.progressAccent : colors.primary}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          originX={center}
          originY={center}
          rotation={-90}
        />
      </Svg>
      <Text
        style={{
          position: "absolute",
          fontFamily: nativeFontFaces.headingSemiBold,
          fontSize: 12,
          color: colors.textPrimary,
        }}
      >
        {clampedPercent}%
      </Text>
    </View>
  );
}
