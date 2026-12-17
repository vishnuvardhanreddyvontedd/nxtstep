import { redirect } from "next/navigation";
import { GoalsManager } from "@/components/goals/goals-manager";
import { getAuthenticatedProfile } from "@/lib/auth/profile";
import { getGoalsForUser } from "@/lib/data/dashboard";

export default async function GoalsPage() {
  const auth = await getAuthenticatedProfile();
  if (!auth) {
    redirect("/login");
  }

  const goals = await getGoalsForUser(auth.userId);

  return (
    <div className="mx-auto max-w-6xl">
      <GoalsManager initialGoals={goals} />
    </div>
  );
}
