import { nativeFontFaces } from "@nxtstep/design-tokens";
import { APP_TAGLINE } from "@nxtstep/shared";
import { loginSchema } from "@nxtstep/validation";
import { useRouter, type Href } from "expo-router";
import * as React from "react";
import { Keyboard, Pressable, ScrollView, Text, View, type TextInput } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Card,
  DiagonalMeshHeader,
  ErrorState,
  Input,
  PrimaryButton,
} from "@/components/design-system";
import { NxtStepBrand } from "@/components/NxtStepLogo";
import { useMobileTheme } from "@/components/theme-provider";
import { useKeyboardInset } from "@/hooks/use-keyboard-inset";
import { getMobileSupabaseClient } from "@/lib/supabase";

export default function MobileLoginScreen() {
  const router = useRouter();
  const { colors, mode } = useMobileTheme();
  const insets = useSafeAreaInsets();
  const { keyboardInset, onContainerLayout } = useKeyboardInset();

  const scrollRef = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const passwordInputRef = React.useRef<React.ComponentRef<typeof TextInput>>(null);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const handleLogin = async () => {
    Keyboard.dismiss();
    setErrorMsg(null);
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Check your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getMobileSupabaseClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (error) {
        setErrorMsg(error.message);
        setSubmitting(false);
        return;
      }

      router.replace("/" as Href);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Sign-in failed.");
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View onLayout={onContainerLayout} style={{ flex: 1 }}>
        <DiagonalMeshHeader height={180} isDark={mode === "dark"} />
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 28,
            paddingBottom: Math.max(insets.bottom, 28) + keyboardInset + 16,
            gap: 20,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ alignItems: "center", gap: 10 }}>
            <NxtStepBrand size={48} layout="horizontal" />
            <Text
              style={{
                fontFamily: nativeFontFaces.bodySemiBold,
                fontSize: 11,
                letterSpacing: 1.5,
                textTransform: "uppercase",
                color: colors.primary,
              }}
            >
              {APP_TAGLINE}
            </Text>
            <Text
              style={{
                fontFamily: nativeFontFaces.headingBold,
                fontSize: 28,
                color: colors.textPrimary,
              }}
            >
              Welcome back
            </Text>
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyRegular,
                fontSize: 14,
                color: colors.mutedText,
                textAlign: "center",
              }}
            >
              Sign in with your NxtStep account to sync across web and mobile.
            </Text>
          </View>

          <Card padding={20} style={{ gap: 14 }}>
            {errorMsg ? <ErrorState message={errorMsg} /> : null}

            <Input
              label="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              autoComplete="email"
              returnKeyType="next"
              onSubmitEditing={() => passwordInputRef.current?.focus()}
              placeholder="you@example.com"
            />

            <View style={{ gap: 6 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Text
                  style={{
                    fontFamily: nativeFontFaces.bodyMedium,
                    fontSize: 13,
                    color: colors.textPrimary,
                  }}
                >
                  Password
                </Text>
                <Pressable
                  onPress={() => router.push("/(auth)/forgot-password" as Href)}
                  hitSlop={8}
                >
                  <Text
                    style={{
                      fontFamily: nativeFontFaces.bodyMedium,
                      fontSize: 12,
                      color: colors.primary,
                    }}
                  >
                    Forgot password?
                  </Text>
                </Pressable>
              </View>

              <Input
                inputRef={passwordInputRef}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                spellCheck={false}
                autoComplete="password"
                returnKeyType="go"
                onFocus={() => {
                  setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 180);
                }}
                onSubmitEditing={handleLogin}
                placeholder="Enter your password"
              />
            </View>

            <PrimaryButton
              label="Sign in"
              size="lg"
              loading={submitting}
              onPress={handleLogin}
              style={{ marginTop: 4 }}
            />
          </Card>

          <View style={{ flexDirection: "row", justifyContent: "center", gap: 6 }}>
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyRegular,
                fontSize: 14,
                color: colors.mutedText,
              }}
            >
              New to NxtStep?
            </Text>
            <Pressable onPress={() => router.push("/(auth)/register" as Href)} hitSlop={8}>
              <Text
                style={{
                  fontFamily: nativeFontFaces.bodySemiBold,
                  fontSize: 14,
                  color: colors.primary,
                }}
              >
                Create account
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
