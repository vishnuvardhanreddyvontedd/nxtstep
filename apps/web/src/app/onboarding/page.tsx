import Link from "next/link";
import { redirect } from "next/navigation";
import { NxtStepBrand } from "@/components/nxtstep-logo";
import { OnboardingForm } from "@/components/onboarding/onboarding-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { getAuthenticatedProfile } from "@/lib/auth/profile";

export default async function OnboardingPage() {
  const auth = await getAuthenticatedProfile();
  if (!auth) {
    redirect("/login");
  }

  if (auth.profile?.onboardingCompleted) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex h-16 items-center justify-between border-b border-border/70 px-4 sm:px-6">
        <Link href="/">
          <NxtStepBrand size={30} />
        </Link>
        <ThemeToggle />
      </header>
      <main className="flex flex-1 items-center justify-center p-4 sm:p-8">
        <OnboardingForm initialFullName={auth.profile?.fullName ?? null} />
      </main>
    </div>
  );
}
