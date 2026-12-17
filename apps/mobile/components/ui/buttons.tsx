import { borderRadii, componentDimensions, nativeFontFaces } from "@nxtstep/design-tokens";
import * as React from "react";
import { ActivityIndicator, Pressable, Text, type ViewStyle } from "react-native";
import { useMobileTheme } from "@/components/theme-provider";

interface MobileButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  size?: "sm" | "md" | "lg";
  style?: ViewStyle;
}

export function PrimaryButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  icon,
  size = "md",
  style,
}: MobileButtonProps) {
  const { colors } = useMobileTheme();
  const [pressed, setPressed] = React.useState(false);
  const minHeight =
    size === "lg"
      ? componentDimensions.buttonHeightLg
      : size === "sm"
        ? componentDimensions.touchTargetMin
        : componentDimensions.buttonHeightMd;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || loading}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        {
          minHeight,
          borderRadius: borderRadii.button,
          backgroundColor: colors.primary,
          paddingHorizontal: size === "sm" ? 14 : 18,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          opacity: disabled || loading ? 0.55 : pressed ? 0.88 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.primaryForeground} />
      ) : (
        <>
          {icon}
          <Text
            style={{
              fontFamily: nativeFontFaces.bodySemiBold,
              fontSize: size === "sm" ? 13 : 14,
              color: colors.primaryForeground,
            }}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function SecondaryButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  icon,
  size = "md",
  style,
}: MobileButtonProps) {
  const { colors } = useMobileTheme();
  const [pressed, setPressed] = React.useState(false);
  const minHeight =
    size === "lg"
      ? componentDimensions.buttonHeightLg
      : size === "sm"
        ? componentDimensions.touchTargetMin
        : componentDimensions.buttonHeightMd;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || loading}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        {
          minHeight,
          borderRadius: borderRadii.button,
          backgroundColor: colors.elevated,
          borderWidth: 1,
          borderColor: colors.border,
          paddingHorizontal: size === "sm" ? 14 : 18,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          opacity: disabled || loading ? 0.55 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.textPrimary} />
      ) : (
        <>
          {icon}
          <Text
            style={{
              fontFamily: nativeFontFaces.bodyMedium,
              fontSize: size === "sm" ? 13 : 14,
              color: colors.textPrimary,
            }}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  disabled = false,
  style,
}: {
  icon: React.ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const { colors } = useMobileTheme();
  const [pressed, setPressed] = React.useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        {
          width: componentDimensions.touchTargetMin,
          height: componentDimensions.touchTargetMin,
          borderRadius: borderRadii.button,
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.border,
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.5 : pressed ? 0.82 : 1,
        },
        style,
      ]}
    >
      {icon}
    </Pressable>
  );
}
