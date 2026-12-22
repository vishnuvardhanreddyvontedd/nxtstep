import { nativeFontFaces } from "@nxtstep/design-tokens";
import { forgotPasswordSchema, resetPasswordSchema } from "@nxtstep/validation";
import * as Linking from "expo-linking";
import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import * as React from "react";
import { Keyboard, ScrollView, Text, View, type TextInput } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Badge,
  Card,
  ErrorState,
  IconButton,
  Input,
  PrimaryButton,
  SecondaryButton,
} from "@/components/design-system";
import { useMobileTheme } from "@/components/theme-provider";
import { useKeyboardInset } from "@/hooks/use-keyboard-inset";
import { consumeAuthDeepLink } from "@/lib/recovery-link";
import { getMobileSupabaseClient } from "@/lib/supabase";

export default function MobileForgotPasswordScreen() {
  const router = useRouter();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const incomingUrl = Linking.useURL();
  const { colors } = useMobileTheme();
  const insets = useSafeAreaInsets();
  const { keyboardInset, onContainerLayout } = useKeyboardInset();

  const passwordRef = React.useRef<React.ComponentRef<typeof TextInput>>(null);
  const confirmRef = React.useRef<React.ComponentRef<typeof TextInput>>(null);

  const [email, setEmail] = React.useState("");
  const [step, setStep] = React.useState<"request" | "verify" | "reset">(
    mode === "reset" ? "reset" : "request",
  );
  const [otpCode, setOtpCode] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [infoMsg, setInfoMsg] = React.useState<string | null>(null);
  const handledUrlRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (!incomingUrl || handledUrlRef.current === incomingUrl) {
      return;
    }
    handledUrlRef.current = incomingUrl;

    let active = true;
    void (async () => {
      const result = await consumeAuthDeepLink(incomingUrl);
      if (!active) return;
      if (result.error) {
        setErrorMsg(result.error);
        return;
      }
      if (result.handled && result.isRecovery) {
        setErrorMsg(null);
        setInfoMsg("Recovery link verified. Choose a new password below.");
        setStep("reset");
      }
    })();

    return () => {
      active = false;
    };
  }, [incomingUrl]);

  const handleSendResetEmail = async () => {
    Keyboard.dismiss();
    setErrorMsg(null);
    setInfoMsg(null);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Enter a valid email address.");
      return;
    }

    setBusy(true);
    try {
      const supabase = getMobileSupabaseClient();
      const redirectTo = Linking.createURL("/forgot-password");
      const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
        redirectTo,
      });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      if (step === "verify") {
        setInfoMsg(`Verification code re-sent to ${parsed.data.email}.`);
      }
      setStep("verify");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not send verification code.");
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyCode = async () => {
    Keyboard.dismiss();
    setErrorMsg(null);
    setInfoMsg(null);

    const cleanedOtp = otpCode.replace(/\s+/g, "").trim();
    if (cleanedOtp.length < 6) {
      setErrorMsg("Enter the full verification code from your email.");
      return;
    }

    setBusy(true);
    try {
      const supabase = getMobileSupabaseClient();
      const { error: otpError } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: cleanedOtp,
        type: "recovery",
      });

      if (otpError) {
        setErrorMsg(otpError.message);
        return;
      }

      setPassword("");
      setConfirmPassword("");
      setStep("reset");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not verify recovery code.");
    } finally {
      setBusy(false);
    }
  };

  const handleUpdatePassword = async () => {
    Keyboard.dismiss();
    setErrorMsg(null);
    setInfoMsg(null);

    const parsedPassword = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsedPassword.success) {
      setErrorMsg(parsedPassword.error.issues[0]?.message ?? "Check your new password.");
      return;
    }

    setBusy(true);
    try {
      const supabase = getMobileSupabaseClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password: parsedPassword.data.password,
      });

      if (updateError) {
        setErrorMsg(updateError.message);
        setBusy(false);
        return;
      }

      router.replace("/" as Href);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update password.");
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View onLayout={onContainerLayout} style={{ flex: 1 }}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 20,
            paddingBottom: Math.max(insets.bottom, 28) + keyboardInset + 16,
            gap: 18,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <IconButton
              accessibilityLabel="Back"
              icon={<ArrowLeft size={18} color={colors.textPrimary} />}
              onPress={() => {
                setErrorMsg(null);
                setInfoMsg(null);
                if (step === "verify") {
                  setStep("request");
                } else if (step === "reset") {
                  setStep("verify");
                } else {
                  router.back();
                }
              }}
            />
            <View style={{ flex: 1 }}>
              <Badge
                label={
                  step === "request"
                    ? "Account Recovery"
                    : step === "verify"
                      ? "Step 1 · Verify Email"
                      : "Step 2 · New Password"
                }
                tone="highlight"
              />
            </View>
          </View>

          <View style={{ gap: 6 }}>
            <Text
              style={{
                fontFamily: nativeFontFaces.headingBold,
                fontSize: 26,
                color: colors.textPrimary,
              }}
            >
              {step === "request"
                ? "Reset your password"
                : step === "verify"
                  ? "Enter verification code"
                  : "Create new password"}
            </Text>
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyRegular,
                fontSize: 14,
                color: colors.mutedText,
              }}
            >
              {step === "request"
                ? "Enter your account email and we will send you a verification code."
                : step === "verify"
                  ? `Enter the verification code sent to ${email.trim()} to continue.`
                  : "Your email is verified. Choose a strong password with at least 8 characters."}
            </Text>
          </View>

          <Card padding={20} style={{ gap: 14 }}>
            {errorMsg ? <ErrorState message={errorMsg} /> : null}
            {infoMsg ? <Badge label={infoMsg} tone="progress" /> : null}

            {step === "request" ? (
              <>
                <Input
                  label="Email"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                  returnKeyType="go"
                  onSubmitEditing={handleSendResetEmail}
                  placeholder="you@example.com"
                />
                <PrimaryButton
                  label="Send Verification Code"
                  size="lg"
                  loading={busy}
                  onPress={handleSendResetEmail}
                />
              </>
            ) : step === "verify" ? (
              <>
                <Input
                  label="Verification code"
                  value={otpCode}
                  onChangeText={setOtpCode}
                  keyboardType="number-pad"
                  maxLength={10}
                  returnKeyType="go"
                  onSubmitEditing={handleVerifyCode}
                  placeholder="Enter verification code"
                />
                <PrimaryButton
                  label="Verify Code"
                  size="lg"
                  loading={busy}
                  onPress={handleVerifyCode}
                />
                <SecondaryButton
                  label="Send code again"
                  onPress={handleSendResetEmail}
                  disabled={busy}
                />
                <SecondaryButton
                  label="Use a different email"
                  onPress={() => {
                    setErrorMsg(null);
                    setInfoMsg(null);
                    setOtpCode("");
                    setStep("request");
                  }}
                  disabled={busy}
                />
              </>
            ) : (
              <>
                <Input
                  inputRef={passwordRef}
                  label="New password"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                  returnKeyType="next"
                  onSubmitEditing={() => confirmRef.current?.focus()}
                  placeholder="At least 8 characters"
                />
                <Input
                  inputRef={confirmRef}
                  label="Confirm new password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                  returnKeyType="go"
                  onSubmitEditing={handleUpdatePassword}
                  placeholder="Repeat new password"
                />
                <PrimaryButton
                  label="Update Password & Sign in"
                  size="lg"
                  loading={busy}
                  onPress={handleUpdatePassword}
                />
              </>
            )}
          </Card>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
