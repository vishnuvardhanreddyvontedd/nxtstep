import { Stack } from "expo-router";
import { useMobileTheme } from "@/components/theme-provider";

export default function AuthLayout() {
  const { colors } = useMobileTheme();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );
}
