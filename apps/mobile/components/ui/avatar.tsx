import { getAvatarInitials, nativeFontFaces } from "@nxtstep/design-tokens";
import * as React from "react";
import { Image, Text, View } from "react-native";
import { useMobileTheme } from "@/components/theme-provider";

const SIZES = {
  sm: { box: 32, font: 12 },
  md: { box: 42, font: 14 },
  lg: { box: 54, font: 18 },
} as const;

export function Avatar({
  name,
  src,
  size = "md",
}: {
  name?: string | null;
  src?: string | null;
  size?: keyof typeof SIZES;
}) {
  const { colors } = useMobileTheme();
  const cfg = SIZES[size];
  const initials = getAvatarInitials(name);

  if (src) {
    return (
      <Image
        source={{ uri: src }}
        accessibilityLabel={name ?? "User avatar"}
        style={{
          width: cfg.box,
          height: cfg.box,
          borderRadius: cfg.box / 2,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      />
    );
  }

  return (
    <View
      accessibilityLabel={name ?? "User avatar"}
      style={{
        width: cfg.box,
        height: cfg.box,
        borderRadius: cfg.box / 2,
        borderWidth: 1,
        borderColor: colors.primary,
        backgroundColor: colors.primarySoft,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        style={{
          fontFamily: nativeFontFaces.headingSemiBold,
          fontSize: cfg.font,
          color: colors.primary,
        }}
      >
        {initials}
      </Text>
    </View>
  );
}
