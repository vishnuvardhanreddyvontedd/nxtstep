import { redirect } from "next/navigation";
import { TasksWorkspace } from "@/components/tasks/tasks-workspace";
import { getAuthenticatedProfile } from "@/lib/auth/profile";
import { getTasksPageData } from "@/lib/data/tasks";

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ goalId?: string }>;
}) {
  const auth = await getAuthenticatedProfile();
  if (!auth?.profile) {
    redirect("/login");
  }

  const { goalId } = await searchParams;
  const data = await getTasksPageData(auth.userId);

  return (
    <TasksWorkspace
      initialTasks={data.tasks}
      goals={data.goals}
      initialHistory={data.completionHistory}
      initialGoalId={goalId ?? null}
    />
  );
}
