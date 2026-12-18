"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type LoginInput } from "@nxtstep/validation";
import { ArrowRight, Loader2 } from "lucide-react";
import { PendingLink } from "@/components/ui/pending-link";
import { useRouter, useSearchParams } from "next/navigation";
import * as React from "react";
import { useForm } from "react-hook-form";
import { ErrorState } from "@/components/shared/state-feedback";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo");
  const callbackError = searchParams.get("error");
  const [redirecting, setRedirecting] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(
    callbackError === "auth_callback_failed"
      ? "Authentication link expired or was invalid. Please try again."
      : null,
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginInput) => {
    setServerError(null);
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });

    if (error) {
      setServerError(error.message);
      return;
    }

    const safeRedirect =
      redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")
        ? redirectTo
        : "/dashboard";
    setRedirecting(true);
    router.push(safeRedirect);
    router.refresh();
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-xl">Welcome back</CardTitle>
        <CardDescription>Log in to continue your NxtStep roadmap and daily tasks.</CardDescription>
      </CardHeader>
      <CardContent>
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

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="text-sm font-medium text-foreground">
                Password
              </label>
              <PendingLink
                href="/forgot-password"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                Forgot password?
              </PendingLink>
            </div>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              {...register("password")}
            />
            {errors.password ? (
              <p className="text-xs text-destructive">{errors.password.message}</p>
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
                {redirecting ? "Opening workspace..." : "Signing in..."}
              </>
            ) : (
              <>
                Log in
                <ArrowRight className="size-4" />
              </>
            )}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <PendingLink
            href="/register"
            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
          >
            Sign up
          </PendingLink>
        </p>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <Card className="w-full max-w-md p-6">
          <p className="text-sm text-muted-foreground">Loading sign-in...</p>
        </Card>
      }
    >
      <LoginForm />
    </React.Suspense>
  );
}
