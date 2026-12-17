import { nativeFontFaces } from "@nxtstep/design-tokens";
import * as React from "react";
import { Text, View } from "react-native";
import { useMobileTheme } from "@/components/theme-provider";

export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  const { colors } = useMobileTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "flex-end",
        justifyContent: "space-between",
        gap: 12,
      }}
    >
      <View style={{ flex: 1, gap: 3 }}>
        {eyebrow ? (
          <Text
            style={{
              fontFamily: nativeFontFaces.bodySemiBold,
              fontSize: 11,
              letterSpacing: 1.2,
              textTransform: "uppercase",
              color: colors.primary,
            }}
          >
            {eyebrow}
          </Text>
        ) : null}
        <Text
          style={{
            fontFamily: nativeFontFaces.headingSemiBold,
            fontSize: 20,
            lineHeight: 26,
            color: colors.textPrimary,
          }}
        >
          {title}
        </Text>
        {description ? (
          <Text
            style={{
              fontFamily: nativeFontFaces.bodyRegular,
              fontSize: 13,
              lineHeight: 19,
              color: colors.mutedText,
            }}
          >
            {description}
          </Text>
        ) : null}
      </View>
      {action ? <View>{action}</View> : null}
    </View>
  );
}
