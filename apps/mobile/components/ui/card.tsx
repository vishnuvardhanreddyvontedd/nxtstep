import { elevationTokens, type CardElevation } from "@nxtstep/design-tokens";
import * as React from "react";
import { View, type ViewProps } from "react-native";
import { useMobileTheme } from "@/components/theme-provider";

export interface MobileCardProps extends ViewProps {
  elevation?: CardElevation;
  padding?: number;
}

export function Card({
  children,
  elevation = "subtle",
  padding = 16,
  style,
  ...props
}: MobileCardProps) {
  const { colors, mode } = useMobileTheme();
  const shadow = mode === "light" ? elevationTokens[elevation].native : elevationTokens.none.native;

  return (
    <View
      style={[
        {
          borderRadius: 18,
          borderWidth: 1,
          borderColor: mode === "dark" ? "#2E2E44" : colors.border,
          backgroundColor: colors.card,
          padding,
        },
        shadow,
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
}
