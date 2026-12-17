import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getAuthenticatedProfile } from "@/lib/auth/profile";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const auth = await getAuthenticatedProfile();

  if (!auth) {
    redirect("/login");
  }

  if (!auth.profile || !auth.profile.onboardingCompleted) {
    redirect("/onboarding");
  }

  return (
    <DashboardShell profile={auth.profile} email={auth.email}>
      {children}
    </DashboardShell>
  );
}
