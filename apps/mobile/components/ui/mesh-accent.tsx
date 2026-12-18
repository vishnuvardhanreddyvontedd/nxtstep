import * as React from "react";
import { View, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Polygon, Rect, Stop } from "react-native-svg";

/**
 * 4px architectural mesh accent strip matching Web's `.nxt-mesh-strip`.
 */
export function MeshStrip({ height = 4, style }: { height?: number; style?: ViewStyle }) {
  const gradId = React.useId();

  return (
    <View style={[{ height, width: "100%", overflow: "hidden" }, style]} pointerEvents="none">
      <Svg width="100%" height={height} preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor="#7565E8" />
            <Stop offset="34%" stopColor="#A855F7" />
            <Stop offset="68%" stopColor="#F43F5E" />
            <Stop offset="100%" stopColor="#F59E0B" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height={height} fill={`url(#${gradId})`} />
      </Svg>
    </View>
  );
}

/**
 * Subtle Stripe-inspired diagonal mesh header backdrop for mobile hero / auth surfaces.
 */
export function DiagonalMeshHeader({
  height = 170,
  isDark = false,
  style,
}: {
  height?: number;
  isDark?: boolean;
  style?: ViewStyle;
}) {
  const gradId = React.useId();

  return (
    <View
      style={[
        {
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height,
        },
        style,
      ]}
      pointerEvents="none"
    >
      <Svg width="100%" height={height} viewBox="0 0 400 170" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="0.8">
            <Stop
              offset="0%"
              stopColor={isDark ? "#312E81" : "#7565E8"}
              stopOpacity={isDark ? 0.55 : 0.24}
            />
            <Stop
              offset="42%"
              stopColor={isDark ? "#581C87" : "#A855F7"}
              stopOpacity={isDark ? 0.45 : 0.2}
            />
            <Stop
              offset="75%"
              stopColor={isDark ? "#831843" : "#F43F5E"}
              stopOpacity={isDark ? 0.36 : 0.18}
            />
            <Stop
              offset="100%"
              stopColor={isDark ? "#78350F" : "#F59E0B"}
              stopOpacity={isDark ? 0.28 : 0.2}
            />
          </LinearGradient>
        </Defs>
        <Polygon points="0,0 400,0 400,95 0,165" fill={`url(#${gradId})`} />
      </Svg>
    </View>
  );
}
