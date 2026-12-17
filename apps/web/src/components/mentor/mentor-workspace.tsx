"use client";

import { isApiErrorResponse } from "@nxtstep/api";
import type { AiConversation, AiMessage, Goal, MentorContext } from "@nxtstep/shared";
import {
  BookOpen,
  Bot,
  Compass,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  PageTransition,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
  Textarea,
} from "@/components/design-system";
import { deleteMentorConversationAction } from "@/lib/actions/mentor";
import { cn } from "@/lib/utils";

interface MentorWorkspaceProps {
  initialConversations: AiConversation[];
  initialConversationId: string | null;
  initialMessages: AiMessage[];
  goals: Goal[];
  initialGoalId: string | null;
  initialContext: MentorContext;
}

const STARTER_PROMPTS = [
  "Explain the core concepts in my current phase with a simple example.",
  "What should I focus on today based on my pending tasks?",
  "Review my progress so far and suggest what to improve next.",
  "Help me build a clean debugging checklist when code fails.",
] as const;

export function MentorWorkspace({
  initialConversations,
  initialConversationId,
  initialMessages,
  goals,
  initialGoalId,
  initialContext,
}: MentorWorkspaceProps) {
  const router = useRouter();
  const [conversations, setConversations] = React.useState<AiConversation[]>(initialConversations);
  const [activeConvId, setActiveConvId] = React.useState<string | null>(initialConversationId);
  const [messages, setMessages] = React.useState<AiMessage[]>(initialMessages);
  const [selectedGoalId, setSelectedGoalId] = React.useState<string>(initialGoalId ?? "");
  const [context, setContext] = React.useState<MentorContext>(initialContext);
  const [draftMessage, setDraftMessage] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const threadEndRef = React.useRef<HTMLDivElement | null>(null);

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? draftMessage).trim();
    if (content.length < 2 || sending) return;

    setErrorMsg(null);
    setSending(true);
    if (!textOverride) {
      setDraftMessage("");
    }

    try {
      const response = await fetch("/api/ai/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeConvId,
          goalId: selectedGoalId || null,
          message: content,
        }),
      });

      const payload = (await response.json()) as unknown;

      if (!response.ok || isApiErrorResponse(payload)) {
        setErrorMsg(
          isApiErrorResponse(payload)
            ? payload.error.message
            : "Unable to reach AI Mentor right now.",
        );
        if (!textOverride) setDraftMessage(content);
        return;
      }

      const data = (
        payload as {
          ok: true;
          data: {
            conversation: AiConversation;
            userMessage: AiMessage;
            assistantMessage: AiMessage;
            context: MentorContext;
          };
        }
      ).data;

      setActiveConvId(data.conversation.id);
      setContext(data.context);
      setConversations((prev) => {
        const without = prev.filter((c) => c.id !== data.conversation.id);
        return [data.conversation, ...without];
      });
      setMessages((prev) => [...prev, data.userMessage, data.assistantMessage]);
      setTimeout(() => threadEndRef.current?.scrollIntoView({ behavior: "smooth" }), 60);
    } catch {
      setErrorMsg("Network error while contacting AI Mentor. Please try again.");
      if (!textOverride) setDraftMessage(content);
    } finally {
      setSending(false);
    }
  };

  const startNewSession = () => {
    setErrorMsg(null);
    setActiveConvId(null);
    setMessages([]);
    router.push("/mentor?conversationId=new");
  };

  const handleSelectConversation = (convId: string) => {
    setErrorMsg(null);
    router.push(`/mentor?conversationId=${convId}`);
  };

  const handleDeleteConversation = async (convId: string) => {
    setErrorMsg(null);
    setDeletingId(convId);
    const res = await deleteMentorConversationAction(convId);
    setDeletingId(null);

    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }

    const remaining = conversations.filter((c) => c.id !== convId);
    setConversations(remaining);
    if (activeConvId === convId) {
      const nextId = remaining[0]?.id;
      router.push(nextId ? `/mentor?conversationId=${nextId}` : "/mentor");
    } else {
      router.refresh();
    }
  };

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6">
      <SectionHeader
        eyebrow="Goal-Aware Guidance"
        title="AI Mentor"
        description="Ask technical questions, debug errors, review progress, and get realistic next actions tailored to your roadmap."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            {goals.length > 0 ? (
              <select
                aria-label="Active goal context"
                value={selectedGoalId}
                onChange={(e) => setSelectedGoalId(e.target.value)}
                className="h-10 rounded-[12px] border border-border bg-card px-3 text-sm text-foreground focus-visible:border-primary focus-visible:outline-none"
              >
                <option value="">Auto active goal</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            ) : null}
            <SecondaryButton size="sm" onClick={startNewSession} className="h-10">
              <Plus className="size-4" />
              New Session
            </SecondaryButton>
          </div>
        }
      />

      {errorMsg ? <ErrorState message={errorMsg} /> : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Sidebar: Live Context + Conversation History */}
        <div className="space-y-4 lg:col-span-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Target className="size-4 text-primary" />
                  Synced Context
                </CardTitle>
                <Badge variant="progress">Live</Badge>
              </div>
              <CardDescription className="pt-1">
                {context.activeGoalTitle ?? "No active goal linked yet"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-muted-foreground">
              {context.currentPhaseTitle ? (
                <p className="flex items-center gap-1.5 text-foreground">
                  <Compass className="size-3.5 shrink-0 text-primary" />
                  Phase: {context.currentPhaseTitle}
                </p>
              ) : null}
              <p className="tabular-nums">
                Skill level: {context.skillLevel ?? "beginner"} · {context.pendingTaskTitles.length}{" "}
                pending task(s) queued
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Conversation History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {conversations.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Your saved mentor threads will appear here once you send a message.
                </p>
              ) : (
                conversations.map((conv) => {
                  const active = conv.id === activeConvId;
                  return (
                    <div
                      key={conv.id}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-[12px] border px-3 py-2 transition-colors",
                        active
                          ? "border-primary/40 bg-primary/10"
                          : "border-border bg-background/60 hover:bg-elevated/60",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectConversation(conv.id)}
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                      >
                        <MessageSquare
                          className={cn(
                            "size-3.5 shrink-0",
                            active ? "text-primary" : "text-muted-foreground",
                          )}
                        />
                        <span className="truncate text-xs font-medium text-foreground">
                          {conv.title}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === conv.id}
                        onClick={() => handleDeleteConversation(conv.id)}
                        aria-label={`Delete ${conv.title}`}
                        className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Chat Thread + Composer */}
        <Card className="flex min-h-[540px] flex-col justify-between lg:col-span-8">
          <CardContent className="flex flex-1 flex-col gap-4 pt-6">
            {messages.length === 0 ? (
              <div className="flex flex-1 flex-col justify-center space-y-6">
                <EmptyState
                  icon={<Bot className="size-5 text-primary" />}
                  title="Ask your AI Mentor anything"
                  description="Your mentor automatically sees your active goal, current roadmap phase, and upcoming tasks."
                />
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={sending}
                      onClick={() => sendMessage(prompt)}
                      className="cursor-pointer rounded-[14px] border border-border bg-background p-3.5 text-left text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-elevated/60"
                    >
                      <Sparkles className="mb-1.5 size-3.5 text-primary" />
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="max-h-[480px] flex-1 space-y-4 overflow-y-auto pr-1">
                {messages.map((msg) => {
                  const isUser = msg.role === "user";
                  return (
                    <div
                      key={msg.id}
                      className={cn("flex flex-col", isUser ? "items-end" : "items-start")}
                    >
                      <div
                        className={cn(
                          "max-w-[88%] rounded-[18px] px-4 py-3 text-sm leading-relaxed",
                          isUser
                            ? "bg-foreground text-background"
                            : "border border-border bg-background text-foreground",
                        )}
                      >
                        {!isUser ? (
                          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-primary">
                            <Bot className="size-3.5" />
                            NxtStep Mentor
                          </div>
                        ) : null}
                        <p className="whitespace-pre-wrap break-words">{msg.content}</p>

                        {!isUser && msg.suggestedActions.length > 0 ? (
                          <div className="mt-3 space-y-1.5 border-t border-border/70 pt-3">
                            <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                              Suggested Next Actions
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {msg.suggestedActions.map((act) => (
                                <Badge key={act} variant="progress" className="font-normal">
                                  {act}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        ) : null}

                        {!isUser &&
                        msg.recommendedResources &&
                        msg.recommendedResources.length > 0 ? (
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                            <BookOpen className="size-3.5 text-primary" />
                            {msg.recommendedResources.map((res) => (
                              <Badge key={res} variant="outline" className="font-normal">
                                {res}
                              </Badge>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
                {sending ? (
                  <div className="flex items-center gap-2 rounded-[14px] border border-border bg-background px-4 py-3 text-xs text-muted-foreground">
                    <Loader2 className="size-3.5 animate-spin text-primary" />
                    Thinking with your roadmap context...
                  </div>
                ) : null}
                <div ref={threadEndRef} />
              </div>
            )}
          </CardContent>

          <div className="border-t border-border p-4 sm:p-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage();
              }}
              className="flex flex-col gap-3 sm:flex-row sm:items-end"
            >
              <Textarea
                value={draftMessage}
                onChange={(e) => setDraftMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void sendMessage();
                  }
                }}
                placeholder="Ask a technical question, paste an error message, or ask what to do next..."
                className="min-h-14 flex-1 resize-none"
                disabled={sending}
              />
              <PrimaryButton
                type="submit"
                disabled={sending || draftMessage.trim().length < 2}
                className="h-11 shrink-0 sm:px-5"
              >
                {sending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
                Send
              </PrimaryButton>
            </form>
          </div>
        </Card>
      </div>
    </PageTransition>
  );
}
