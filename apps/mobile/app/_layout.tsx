import "./global.css";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import {
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from "@expo-google-fonts/space-grotesk";
import { lightThemeColors } from "@nxtstep/design-tokens";
import { useFonts } from "expo-font";
import * as Linking from "expo-linking";
import { Stack, useRouter, type Href } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as React from "react";
import { ActivityIndicator, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { MobileThemeProvider, useMobileTheme } from "@/components/theme-provider";
import { MobileAuthProvider, useMobileAuth } from "@/lib/auth-context";
import { fetchMobileUserPreferences } from "@/lib/data";
import { consumeAuthDeepLink } from "@/lib/recovery-link";

function RootNavigator() {
  const router = useRouter();
  const incomingUrl = Linking.useURL();
  const { mode, colors, setPreference } = useMobileTheme();
  const { session } = useMobileAuth();
  const syncedUserIdRef = React.useRef<string | null>(null);
  const lastHandledUrlRef = React.useRef<string | null>(null);
  const userId = session?.user.id ?? null;

  React.useEffect(() => {
    if (!incomingUrl || lastHandledUrlRef.current === incomingUrl) {
      return;
    }
    lastHandledUrlRef.current = incomingUrl;

    void consumeAuthDeepLink(incomingUrl).then((result) => {
      if (result.handled && result.isRecovery && !result.error) {
        router.replace("/(auth)/forgot-password?mode=reset" as Href);
      }
    });
  }, [incomingUrl, router]);

  React.useEffect(() => {
    if (!userId || syncedUserIdRef.current === userId) {
      return;
    }
    syncedUserIdRef.current = userId;
    let active = true;
    void fetchMobileUserPreferences(userId)
      .then((prefs) => {
        if (active) {
          setPreference(prefs.theme);
        }
      })
      .catch(() => {
        // Keep local default theme when preferences cannot be fetched.
      });
    return () => {
      active = false;
    };
  }, [userId, setPreference]);

  return (
    <>
      <StatusBar style={mode === "dark" ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: "fade_from_bottom",
        }}
      />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  if (!fontsLoaded) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: lightThemeColors.background,
        }}
      >
        <ActivityIndicator size="small" color={lightThemeColors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <MobileThemeProvider>
        <MobileAuthProvider>
          <RootNavigator />
        </MobileAuthProvider>
      </MobileThemeProvider>
    </SafeAreaProvider>
  );
}
