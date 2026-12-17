import { redirect } from "next/navigation";
import { SettingsWorkspace } from "@/components/settings/settings-workspace";
import { getAuthenticatedProfile } from "@/lib/auth/profile";
import { getUserPreferences } from "@/lib/data/settings";

export default async function SettingsPage() {
  const auth = await getAuthenticatedProfile();
  if (!auth?.profile) {
    redirect("/login");
  }

  const preferences = await getUserPreferences(auth.userId);
  return <SettingsWorkspace initialProfile={auth.profile} initialPreferences={preferences} />;
}
