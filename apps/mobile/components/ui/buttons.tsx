import { borderRadii, componentDimensions, nativeFontFaces } from "@nxtstep/design-tokens";
import * as React from "react";
import { ActivityIndicator, Animated, Pressable, Text, type ViewStyle } from "react-native";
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

function useSpringPressAnimation() {
  const [scaleAnim] = React.useState(() => new Animated.Value(1));
  const [pressed, setPressed] = React.useState(false);

  const onPressIn = () => {
    setPressed(true);
    Animated.spring(scaleAnim, {
      toValue: 0.945,
      speed: 55,
      bounciness: 6,
      useNativeDriver: true,
    }).start();
  };

  const onPressOut = () => {
    setPressed(false);
    Animated.spring(scaleAnim, {
      toValue: 1,
      speed: 35,
      bounciness: 11,
      useNativeDriver: true,
    }).start();
  };

  return { scaleAnim, pressed, onPressIn, onPressOut };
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
  const { scaleAnim, pressed, onPressIn, onPressOut } = useSpringPressAnimation();
  const minHeight =
    size === "lg"
      ? componentDimensions.buttonHeightLg
      : size === "sm"
        ? componentDimensions.touchTargetMin
        : componentDimensions.buttonHeightMd;

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={disabled || loading}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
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
            opacity: disabled || loading ? 0.55 : pressed ? 0.9 : 1,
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
    </Animated.View>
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
  const { scaleAnim, pressed, onPressIn, onPressOut } = useSpringPressAnimation();
  const minHeight =
    size === "lg"
      ? componentDimensions.buttonHeightLg
      : size === "sm"
        ? componentDimensions.touchTargetMin
        : componentDimensions.buttonHeightMd;

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={disabled || loading}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={[
          {
            minHeight,
            borderRadius: borderRadii.button,
            backgroundColor: pressed ? colors.border : colors.elevated,
            borderWidth: 1,
            borderColor: colors.border,
            paddingHorizontal: size === "sm" ? 14 : 18,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            opacity: disabled || loading ? 0.55 : 1,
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
    </Animated.View>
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
  const { scaleAnim, pressed, onPressIn, onPressOut } = useSpringPressAnimation();

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        disabled={disabled}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={[
          {
            width: componentDimensions.touchTargetMin,
            height: componentDimensions.touchTargetMin,
            borderRadius: borderRadii.button,
            backgroundColor: pressed ? colors.elevated : colors.card,
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: "center",
            justifyContent: "center",
            opacity: disabled ? 0.5 : 1,
          },
          style,
        ]}
      >
        {icon}
      </Pressable>
    </Animated.View>
  );
}
