import { borderRadii, nativeFontFaces, type SemanticBadgeTone } from "@nxtstep/design-tokens";
import * as React from "react";
import { Text, View } from "react-native";
import { useMobileTheme } from "@/components/theme-provider";

export function Badge({ label, tone = "default" }: { label: string; tone?: SemanticBadgeTone }) {
  const { colors } = useMobileTheme();

  let bg: string = colors.primarySoft;
  let border: string = colors.primary;
  let text: string = colors.primary;

  if (tone === "neutral" || tone === "outline") {
    bg = tone === "outline" ? "transparent" : colors.elevated;
    border = colors.border;
    text = colors.textSecondary;
  } else if (tone === "progress") {
    bg = "rgba(184, 224, 210, 0.35)";
    border = colors.progressAccent;
    text = colors.textPrimary;
  } else if (tone === "highlight") {
    bg = "rgba(240, 201, 168, 0.4)";
    border = colors.secondaryHighlight;
    text = colors.textPrimary;
  } else if (tone === "success") {
    bg = "rgba(34, 197, 94, 0.14)";
    border = "rgba(34, 197, 94, 0.35)";
    text = colors.success;
  } else if (tone === "warning") {
    bg = "rgba(245, 158, 11, 0.14)";
    border = "rgba(245, 158, 11, 0.35)";
    text = colors.warning;
  } else if (tone === "error") {
    bg = "rgba(239, 68, 68, 0.14)";
    border = "rgba(239, 68, 68, 0.35)";
    text = colors.error;
  }

  return (
    <View
      style={{
        alignSelf: "flex-start",
        borderRadius: borderRadii.full,
        borderWidth: 1,
        borderColor: border,
        backgroundColor: bg,
        paddingHorizontal: 10,
        paddingVertical: 3,
      }}
    >
      <Text
        style={{
          fontFamily: nativeFontFaces.bodyMedium,
          fontSize: 11,
          color: text,
        }}
      >
        {label}
      </Text>
    </View>
  );
}
