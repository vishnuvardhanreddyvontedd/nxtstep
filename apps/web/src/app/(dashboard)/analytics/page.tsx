import { redirect } from "next/navigation";
import { AnalyticsWorkspace } from "@/components/analytics/analytics-workspace";
import { getAuthenticatedProfile } from "@/lib/auth/profile";
import { getAnalyticsData } from "@/lib/data/analytics";

export default async function AnalyticsPage() {
  const auth = await getAuthenticatedProfile();
  if (!auth?.profile) {
    redirect("/login");
  }

  const data = await getAnalyticsData(auth.userId, auth.profile);
  return <AnalyticsWorkspace profile={auth.profile} data={data} />;
}
