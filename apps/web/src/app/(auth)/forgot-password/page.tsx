"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { forgotPasswordSchema, type ForgotPasswordInput } from "@nxtstep/validation";
import { ArrowLeft, KeyRound, Loader2, Mail, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useForm } from "react-hook-form";
import { ErrorState, SuccessBanner } from "@/components/shared/state-feedback";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [statusNote, setStatusNote] = React.useState<string | null>(null);
  const [step, setStep] = React.useState<"request" | "verify">("request");
  const [targetEmail, setTargetEmail] = React.useState("");
  const [otpCode, setOtpCode] = React.useState("");
  const [verifying, setVerifying] = React.useState(false);
  const [resending, setResending] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const sendRecoveryEmail = async (email: string) => {
    const supabase = createSupabaseBrowserClient();
    const origin = window.location.origin;

    return supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/auth/callback?next=/reset-password`,
    });
  };

  const onSubmit = async (values: ForgotPasswordInput) => {
    setServerError(null);
    setStatusNote(null);

    const { error } = await sendRecoveryEmail(values.email);
    if (error) {
      setServerError(error.message);
      return;
    }

    setTargetEmail(values.email);
    setOtpCode("");
    setStatusNote(`Verification code sent to ${values.email}.`);
    setStep("verify");
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setStatusNote(null);

    const cleanedOtp = otpCode.replace(/\s+/g, "").trim();
    if (cleanedOtp.length < 6) {
      setServerError("Enter the full verification code from your email.");
      return;
    }

    setVerifying(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.verifyOtp({
        email: targetEmail,
        token: cleanedOtp,
        type: "recovery",
      });

      if (error) {
        setServerError(error.message);
        setVerifying(false);
        return;
      }

      router.push("/reset-password");
      router.refresh();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Could not verify code.");
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (!targetEmail) return;
    setServerError(null);
    setStatusNote(null);
    setResending(true);

    try {
      const { error } = await sendRecoveryEmail(targetEmail);
      if (error) {
        setServerError(error.message);
        return;
      }
      setStatusNote(`A fresh verification code has been sent to ${targetEmail}.`);
    } finally {
      setResending(false);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-xl">
          {step === "request" ? "Reset your password" : "Enter verification code"}
        </CardTitle>
        <CardDescription>
          {step === "request"
            ? "Enter your email address and we'll send you a verification code."
            : `Enter the verification code sent to ${targetEmail} to continue to the new password screen.`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {step === "verify" ? (
          <form onSubmit={handleVerifyOtp} className="space-y-4" noValidate>
            {serverError ? <ErrorState message={serverError} /> : null}
            {statusNote ? <SuccessBanner message={statusNote} /> : null}

            <div className="space-y-1.5">
              <label htmlFor="otpCode" className="text-sm font-medium text-foreground">
                Verification code
              </label>
              <Input
                id="otpCode"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={10}
                placeholder="Enter verification code"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
              />
            </div>

            <Button type="submit" variant="default" className="w-full" disabled={verifying}>
              {verifying ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <KeyRound className="size-4" />
                  Verify &amp; Continue
                </>
              )}
            </Button>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-sm">
              <button
                type="button"
                onClick={handleResend}
                disabled={resending || verifying}
                className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-primary hover:underline disabled:opacity-60"
              >
                <RotateCcw className="size-3.5" />
                {resending ? "Sending..." : "Send code again"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setServerError(null);
                  setStatusNote(null);
                  setOtpCode("");
                  setStep("request");
                }}
                disabled={verifying}
                className="inline-flex cursor-pointer items-center gap-1.5 text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="size-3.5" />
                Change email
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {serverError ? <ErrorState message={serverError} /> : null}

            <div className="space-y-1.5">
              <label htmlFor="email" className="text-sm font-medium text-foreground">
                Email
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                {...register("email")}
              />
              {errors.email ? (
                <p className="text-xs text-destructive">{errors.email.message}</p>
              ) : null}
            </div>

            <Button type="submit" variant="default" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Sending code...
                </>
              ) : (
                <>
                  <Mail className="size-4" />
                  Send Verification Code
                </>
              )}
            </Button>

            <div className="text-center">
              <Link
                href="/login"
                className="text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                Back to Log in
              </Link>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
