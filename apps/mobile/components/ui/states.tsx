import { borderRadii, nativeFontFaces } from "@nxtstep/design-tokens";
import { AlertCircle, Inbox } from "lucide-react-native";
import * as React from "react";
import { Text, View } from "react-native";
import { useMobileTheme } from "@/components/theme-provider";
import { Card } from "./card";

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  const { colors } = useMobileTheme();

  return (
    <Card
      style={{
        borderStyle: "dashed",
        alignItems: "center",
        paddingVertical: 32,
        paddingHorizontal: 20,
      }}
    >
      <View
        style={{
          width: 46,
          height: 46,
          borderRadius: borderRadii.md,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.elevated,
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 12,
        }}
      >
        {icon ?? <Inbox size={20} color={colors.mutedText} />}
      </View>
      <Text
        style={{
          fontFamily: nativeFontFaces.headingSemiBold,
          fontSize: 15,
          color: colors.textPrimary,
          textAlign: "center",
        }}
      >
        {title}
      </Text>
      <Text
        style={{
          marginTop: 6,
          fontFamily: nativeFontFaces.bodyRegular,
          fontSize: 13,
          lineHeight: 19,
          color: colors.mutedText,
          textAlign: "center",
        }}
      >
        {description}
      </Text>
      {action ? <View style={{ marginTop: 16 }}>{action}</View> : null}
    </Card>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message,
  action,
}: {
  title?: string;
  message: string;
  action?: React.ReactNode;
}) {
  const { colors } = useMobileTheme();

  return (
    <View
      accessibilityRole="alert"
      style={{
        borderRadius: borderRadii.card,
        borderWidth: 1,
        borderColor: "rgba(239, 68, 68, 0.35)",
        backgroundColor: "rgba(239, 68, 68, 0.10)",
        padding: 16,
        gap: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
        <AlertCircle size={20} color={colors.error} style={{ marginTop: 2 }} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text
            style={{
              fontFamily: nativeFontFaces.headingSemiBold,
              fontSize: 14,
              color: colors.textPrimary,
            }}
          >
            {title}
          </Text>
          <Text
            style={{
              fontFamily: nativeFontFaces.bodyRegular,
              fontSize: 13,
              lineHeight: 18,
              color: colors.textSecondary,
            }}
          >
            {message}
          </Text>
        </View>
      </View>
      {action ? <View>{action}</View> : null}
    </View>
  );
}

export function LoadingState({ rows = 3 }: { rows?: number }) {
  const { colors } = useMobileTheme();

  return (
    <View style={{ gap: 12 }}>
      {Array.from({ length: rows }).map((_, idx) => (
        <Card key={idx} padding={16}>
          <View style={{ gap: 10 }}>
            <View
              style={{
                height: 12,
                width: "35%",
                borderRadius: 6,
                backgroundColor: colors.elevated,
              }}
            />
            <View
              style={{
                height: 20,
                width: "70%",
                borderRadius: 8,
                backgroundColor: colors.elevated,
              }}
            />
            <View
              style={{
                height: 8,
                width: "100%",
                borderRadius: 4,
                backgroundColor: colors.elevated,
              }}
            />
          </View>
        </Card>
      ))}
    </View>
  );
}
