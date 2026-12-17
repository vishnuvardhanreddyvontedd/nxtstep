import { borderRadii, componentDimensions, nativeFontFaces } from "@nxtstep/design-tokens";
import * as React from "react";
import { Pressable, Text, View } from "react-native";
import { useMobileTheme } from "@/components/theme-provider";

export function NavigationItem({
  label,
  icon,
  active = false,
  badge,
  onPress,
}: {
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  badge?: string | number;
  onPress: () => void;
}) {
  const { colors } = useMobileTheme();
  const [pressed, setPressed] = React.useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={{
        minHeight: componentDimensions.touchTargetComfortable,
        borderRadius: borderRadii.button,
        backgroundColor: active ? colors.primarySoft : pressed ? colors.elevated : "transparent",
        paddingHorizontal: 14,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        {icon}
        <Text
          style={{
            fontFamily: active ? nativeFontFaces.bodySemiBold : nativeFontFaces.bodyMedium,
            fontSize: 15,
            color: active ? colors.primary : colors.textSecondary,
          }}
        >
          {label}
        </Text>
      </View>
      {badge !== undefined ? (
        <View
          style={{
            borderRadius: borderRadii.full,
            backgroundColor: colors.elevated,
            paddingHorizontal: 8,
            paddingVertical: 2,
          }}
        >
          <Text
            style={{
              fontFamily: nativeFontFaces.bodyMedium,
              fontSize: 11,
              color: colors.mutedText,
            }}
          >
            {badge}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}
