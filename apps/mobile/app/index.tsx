import { Redirect, type Href } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ErrorState } from "@/components/design-system";
import { NxtStepBrand } from "@/components/NxtStepLogo";
import { useMobileTheme } from "@/components/theme-provider";
import { useMobileAuth } from "@/lib/auth-context";

export default function IndexScreen() {
  const { colors } = useMobileTheme();
  const { session, profile, loading, configError } = useMobileAuth();

  if (configError) {
    return (
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: colors.background,
          justifyContent: "center",
          padding: 24,
        }}
      >
        <ErrorState title="Mobile configuration required" message={configError} />
      </SafeAreaView>
    );
  }

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.background,
          gap: 18,
          paddingHorizontal: 24,
        }}
      >
        <NxtStepBrand size={92} layout="stacked" subtitle="Your roadmap, one step at a time" />
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  }

  if (!session) {
    return <Redirect href={"/(auth)/login" as Href} />;
  }

  if (profile && !profile.onboardingCompleted) {
    return <Redirect href={"/onboarding" as Href} />;
  }

  return <Redirect href={"/(tabs)/dashboard" as Href} />;
}
