import { redirect } from "next/navigation";
import { RoadmapWorkspace } from "@/components/roadmap/roadmap-workspace";
import { getAuthenticatedProfile } from "@/lib/auth/profile";
import { getRoadmapPageData } from "@/lib/data/roadmap";

export default async function RoadmapPage({
  searchParams,
}: {
  searchParams: Promise<{ goalId?: string }>;
}) {
  const auth = await getAuthenticatedProfile();
  if (!auth?.profile) {
    redirect("/login");
  }

  const resolvedParams = await searchParams;
  const data = await getRoadmapPageData(auth.userId, resolvedParams.goalId);

  return (
    <div className="mx-auto max-w-6xl">
      <RoadmapWorkspace
        profile={auth.profile}
        goals={data.goals}
        selectedGoalId={data.selectedGoalId}
        selectedRoadmap={data.selectedRoadmap}
      />
    </div>
  );
}
