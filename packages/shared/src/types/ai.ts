export type AiRole = "user" | "assistant" | "system";

export interface AiConversation {
  id: string;
  userId: string;
  goalId: string | null;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiMessage {
  id: string;
  conversationId: string;
  userId: string;
  role: AiRole;
  content: string;
  suggestedActions: string[];
  recommendedResources?: string[];
  createdAt: string;
}

export interface MentorContext {
  activeGoalTitle: string | null;
  activeGoalProgress: number | null;
  currentPhaseTitle: string | null;
  skillLevel: string | null;
  pendingTaskTitles: string[];
}

export interface MentorReply {
  answer: string;
  nextActions: string[];
  recommendedResources: string[];
}
