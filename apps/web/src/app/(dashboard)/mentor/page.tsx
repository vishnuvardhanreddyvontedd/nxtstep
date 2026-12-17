import { redirect } from "next/navigation";
import { MentorWorkspace } from "@/components/mentor/mentor-workspace";
import { getAuthenticatedProfile } from "@/lib/auth/profile";
import { getMentorPageData } from "@/lib/data/mentor";

export default async function MentorPage({
  searchParams,
}: {
  searchParams: Promise<{ conversationId?: string; goalId?: string }>;
}) {
  const auth = await getAuthenticatedProfile();
  if (!auth?.profile) {
    redirect("/login");
  }

  const { conversationId, goalId } = await searchParams;
  const data = await getMentorPageData(auth.userId, conversationId ?? null, goalId ?? null);

  return (
    <MentorWorkspace
      key={data.activeConversationId ?? "new"}
      initialConversations={data.conversations}
      initialConversationId={data.activeConversationId}
      initialMessages={data.messages}
      goals={data.goals}
      initialGoalId={data.selectedGoalId}
      initialContext={data.context}
    />
  );
}
