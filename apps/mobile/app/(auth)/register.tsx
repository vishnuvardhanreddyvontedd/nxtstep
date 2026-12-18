import { nativeFontFaces } from "@nxtstep/design-tokens";
import { registerSchema } from "@nxtstep/validation";
import { useRouter, type Href } from "expo-router";
import * as React from "react";
import { Keyboard, Pressable, ScrollView, Text, View, type TextInput } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Badge,
  Card,
  ErrorState,
  Input,
  PrimaryButton,
  SecondaryButton,
} from "@/components/design-system";
import { useMobileTheme } from "@/components/theme-provider";
import { useKeyboardInset } from "@/hooks/use-keyboard-inset";
import { getMobileSupabaseClient } from "@/lib/supabase";

export default function MobileRegisterScreen() {
  const router = useRouter();
  const { colors } = useMobileTheme();
  const insets = useSafeAreaInsets();
  const { keyboardInset, onContainerLayout } = useKeyboardInset();

  const scrollRef = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const emailRef = React.useRef<React.ComponentRef<typeof TextInput>>(null);
  const passwordRef = React.useRef<React.ComponentRef<typeof TextInput>>(null);
  const confirmRef = React.useRef<React.ComponentRef<typeof TextInput>>(null);

  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [otpCode, setOtpCode] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [verifyingOtp, setVerifyingOtp] = React.useState(false);
  const [resending, setResending] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [sentNotice, setSentNotice] = React.useState(false);

  const handleRegister = async () => {
    Keyboard.dismiss();
    setErrorMsg(null);
    setSentNotice(false);

    const parsed = registerSchema.safeParse({ fullName, email, password, confirmPassword });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Please review your registration details.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getMobileSupabaseClient();
      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          data: { full_name: parsed.data.fullName },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        setSubmitting(false);
        return;
      }

      if (data.session) {
        router.replace("/onboarding" as Href);
        return;
      }
      setSentNotice(true);
      setSubmitting(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Registration failed.");
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    Keyboard.dismiss();
    setErrorMsg(null);
    const cleanedOtp = otpCode.trim();
    if (cleanedOtp.length < 6) {
      setErrorMsg("Enter the verification code sent to your email.");
      return;
    }

    setVerifyingOtp(true);
    try {
      const supabase = getMobileSupabaseClient();
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: cleanedOtp,
        type: "signup",
      });

      if (error) {
        setErrorMsg(error.message);
        setVerifyingOtp(false);
        return;
      }

      router.replace("/onboarding" as Href);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not verify code.");
      setVerifyingOtp(false);
    }
  };

  const handleResendCode = async () => {
    setErrorMsg(null);
    setResending(true);
    try {
      const supabase = getMobileSupabaseClient();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
      });
      if (error) {
        setErrorMsg(error.message);
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View onLayout={onContainerLayout} style={{ flex: 1 }}>
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 24,
            paddingBottom: Math.max(insets.bottom, 28) + keyboardInset + 16,
            gap: 18,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ gap: 6 }}>
            <Badge label="Start Free" tone="highlight" />
            <Text
              style={{
                fontFamily: nativeFontFaces.headingBold,
                fontSize: 28,
                color: colors.textPrimary,
              }}
            >
              Create your account
            </Text>
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyRegular,
                fontSize: 14,
                color: colors.mutedText,
              }}
            >
              Build structured AI roadmaps and sync progress seamlessly with web.
            </Text>
          </View>

          <Card padding={20} style={{ gap: 14 }}>
            {errorMsg ? <ErrorState message={errorMsg} /> : null}

            {sentNotice ? (
              <View style={{ gap: 12 }}>
                <Badge label="Verify Your Email" tone="progress" />
                <Text
                  style={{
                    fontFamily: nativeFontFaces.bodyRegular,
                    fontSize: 14,
                    lineHeight: 20,
                    color: colors.textPrimary,
                  }}
                >
                  We sent a verification code to {email.trim()}. Enter it below directly in the app
                  to activate your account.
                </Text>
                <Input
                  label="Verification code"
                  value={otpCode}
                  onChangeText={setOtpCode}
                  keyboardType="number-pad"
                  maxLength={10}
                  returnKeyType="go"
                  onSubmitEditing={handleVerifyOtp}
                  placeholder="Enter code from email"
                />
                <PrimaryButton
                  label="Verify & Continue"
                  size="lg"
                  loading={verifyingOtp}
                  onPress={handleVerifyOtp}
                />
                <SecondaryButton
                  label={resending ? "Resending..." : "Resend Code"}
                  loading={resending}
                  onPress={handleResendCode}
                />
                <SecondaryButton
                  label="Go to Sign in"
                  onPress={() => router.replace("/(auth)/login" as Href)}
                />
              </View>
            ) : (
              <>
                <Input
                  label="Full name"
                  value={fullName}
                  onChangeText={setFullName}
                  returnKeyType="next"
                  onSubmitEditing={() => emailRef.current?.focus()}
                  placeholder="Alex Rivera"
                />
                <Input
                  inputRef={emailRef}
                  label="Email"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                  placeholder="you@example.com"
                />
                <Input
                  inputRef={passwordRef}
                  label="Password"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                  returnKeyType="next"
                  onFocus={() => {
                    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 180);
                  }}
                  onSubmitEditing={() => confirmRef.current?.focus()}
                  placeholder="At least 8 characters"
                />
                <Input
                  inputRef={confirmRef}
                  label="Confirm password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                  returnKeyType="go"
                  onFocus={() => {
                    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 180);
                  }}
                  onSubmitEditing={handleRegister}
                  placeholder="Repeat your password"
                />
                <PrimaryButton
                  label="Sign up"
                  size="lg"
                  loading={submitting}
                  onPress={handleRegister}
                  style={{ marginTop: 4 }}
                />
              </>
            )}
          </Card>

          <View style={{ flexDirection: "row", justifyContent: "center", gap: 6 }}>
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyRegular,
                fontSize: 14,
                color: colors.mutedText,
              }}
            >
              Already have an account?
            </Text>
            <Pressable onPress={() => router.replace("/(auth)/login" as Href)} hitSlop={8}>
              <Text
                style={{
                  fontFamily: nativeFontFaces.bodySemiBold,
                  fontSize: 14,
                  color: colors.primary,
                }}
              >
                Sign in
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
