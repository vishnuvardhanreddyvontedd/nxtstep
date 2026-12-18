"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { registerSchema, type RegisterInput } from "@nxtstep/validation";
import { ArrowRight, Loader2 } from "lucide-react";
import { PendingLink } from "@/components/ui/pending-link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useForm } from "react-hook-form";
import { ErrorState, SuccessBanner } from "@/components/shared/state-feedback";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = React.useState(false);
  const [redirecting, setRedirecting] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: RegisterInput) => {
    setServerError(null);
    setConfirmationSent(false);
    const supabase = createSupabaseBrowserClient();
    const origin = window.location.origin;

    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        emailRedirectTo: `${origin}/auth/callback?next=/onboarding`,
        data: {
          full_name: values.fullName,
        },
      },
    });

    if (error) {
      setServerError(error.message);
      return;
    }

    if (data.session) {
      setRedirecting(true);
      router.push("/onboarding");
      router.refresh();
      return;
    }

    setConfirmationSent(true);
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-xl">Create your account</CardTitle>
        <CardDescription>
          Start building your personalized learning roadmap with NxtStep.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {confirmationSent ? (
          <div className="space-y-4">
            <SuccessBanner message="Check your inbox to confirm your email address, then sign in to start onboarding." />
            <PendingLink
              href="/login"
              className="inline-flex w-full items-center justify-center gap-1.5 text-sm font-medium text-primary hover:underline"
            >
              Go to Log in
            </PendingLink>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {serverError ? <ErrorState message={serverError} /> : null}

            <div className="space-y-1.5">
              <label htmlFor="fullName" className="text-sm font-medium text-foreground">
                Full name
              </label>
              <Input
                id="fullName"
                autoComplete="name"
                placeholder="Alex Rivera"
                {...register("fullName")}
              />
              {errors.fullName ? (
                <p className="text-xs text-destructive">{errors.fullName.message}</p>
              ) : null}
            </div>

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

            <div className="space-y-1.5">
              <label htmlFor="password" className="text-sm font-medium text-foreground">
                Password
              </label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                {...register("password")}
              />
              {errors.password ? (
                <p className="text-xs text-destructive">{errors.password.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="confirmPassword" className="text-sm font-medium text-foreground">
                Confirm password
              </label>
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                placeholder="Repeat your password"
                {...register("confirmPassword")}
              />
              {errors.confirmPassword ? (
                <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>
              ) : null}
            </div>

            <Button
              type="submit"
              variant="default"
              className="w-full"
              disabled={isSubmitting || redirecting}
            >
              {isSubmitting || redirecting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  {redirecting ? "Opening onboarding..." : "Creating account..."}
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight className="size-4" />
                </>
              )}
            </Button>
          </form>
        )}

        <p className="mt-5 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <PendingLink
            href="/login"
            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
          >
            Log in
          </PendingLink>
        </p>
      </CardContent>
    </Card>
  );
}
