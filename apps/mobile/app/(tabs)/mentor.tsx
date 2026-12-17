import { borderRadii, nativeFontFaces } from "@nxtstep/design-tokens";
import type { AiConversation, AiMessage } from "@nxtstep/shared";
import { Bot, Plus, Send, Sparkles, Target } from "lucide-react-native";
import * as React from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
} from "@/components/design-system";
import { useMobileTheme } from "@/components/theme-provider";
import { useMobileAuth } from "@/lib/auth-context";
import {
  fetchMobileMentorHistory,
  fetchMobileRoadmap,
  sendMobileMentorMessage,
  type MobileRoadmapBundle,
} from "@/lib/data";

const STARTER_PROMPTS = [
  "Explain my current phase concepts simply",
  "What should I work on next today?",
  "Review my current progress",
] as const;

export default function MobileMentorScreen() {
  const { colors } = useMobileTheme();
  const { session, profile } = useMobileAuth();
  const userId = session?.user.id;

  const [roadmapBundle, setRoadmapBundle] = React.useState<MobileRoadmapBundle | null>(null);
  const [conversations, setConversations] = React.useState<AiConversation[]>([]);
  const [activeConvId, setActiveConvId] = React.useState<string | null>(null);
  const [messages, setMessages] = React.useState<AiMessage[]>([]);
  const [draft, setDraft] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [sending, setSending] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    async function load() {
      if (!userId) {
        if (active) setLoading(false);
        return;
      }
      try {
        const [rm, hist] = await Promise.all([
          fetchMobileRoadmap(userId),
          fetchMobileMentorHistory(userId),
        ]);
        if (!active) return;
        setRoadmapBundle(rm);
        setConversations(hist.conversations);
        setActiveConvId(hist.conversations[0]?.id ?? null);
        setMessages(hist.messages);
        setErrorMsg(null);
      } catch (err) {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : "Failed to load mentor history.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [userId]);

  const handleSend = async (overrideText?: string) => {
    const content = (overrideText ?? draft).trim();
    if (!session?.access_token || content.length < 2 || sending) return;

    setErrorMsg(null);
    setSending(true);
    if (!overrideText) setDraft("");

    try {
      const res = await sendMobileMentorMessage(session.access_token, {
        conversationId: activeConvId,
        goalId: roadmapBundle?.selectedGoal?.id ?? null,
        message: content,
      });

      setActiveConvId(res.conversation.id);
      setConversations((prev) => [
        res.conversation,
        ...prev.filter((c) => c.id !== res.conversation.id),
      ]);
      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to reach AI Mentor.");
      if (!overrideText) setDraft(content);
    } finally {
      setSending(false);
    }
  };

  const activeGoal = roadmapBundle?.selectedGoal ?? null;
  const activePhase = roadmapBundle?.phases[0] ?? null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{ padding: 18, gap: 14, paddingBottom: 20, flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          <SectionHeader
            eyebrow="Goal-Aware"
            title="AI Mentor"
            action={
              conversations.length > 0 ? (
                <SecondaryButton
                  label="New Chat"
                  size="sm"
                  icon={<Plus size={14} color={colors.textPrimary} />}
                  onPress={() => {
                    setActiveConvId(null);
                    setMessages([]);
                  }}
                />
              ) : undefined
            }
          />

          <Card padding={14} style={{ gap: 6 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Target size={14} color={colors.primary} />
                <Text
                  numberOfLines={1}
                  style={{
                    fontFamily: nativeFontFaces.headingSemiBold,
                    fontSize: 13,
                    color: colors.textPrimary,
                  }}
                >
                  {activeGoal?.title ?? profile?.primaryGoal ?? "General Mentorship"}
                </Text>
              </View>
              <Badge label="Synced" tone="progress" />
            </View>
            {activePhase ? (
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: nativeFontFaces.bodyRegular,
                  fontSize: 12,
                  color: colors.mutedText,
                }}
              >
                Phase: {activePhase.title}
              </Text>
            ) : null}
          </Card>

          {errorMsg ? <ErrorState message={errorMsg} /> : null}

          {loading ? (
            <LoadingState rows={3} />
          ) : messages.length === 0 ? (
            <View style={{ gap: 12 }}>
              <EmptyState
                icon={<Bot size={20} color={colors.primary} />}
                title="Ask your AI Mentor"
                description="Grounded in your active goal and roadmap. Synced with web conversations."
              />
              <View style={{ gap: 8 }}>
                {STARTER_PROMPTS.map((prompt) => (
                  <Pressable
                    key={prompt}
                    disabled={sending}
                    onPress={() => handleSend(prompt)}
                    style={{
                      borderRadius: borderRadii.card,
                      borderWidth: 1,
                      borderColor: colors.border,
                      backgroundColor: colors.card,
                      padding: 14,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <Sparkles size={15} color={colors.primary} />
                    <Text
                      style={{
                        flex: 1,
                        fontFamily: nativeFontFaces.bodyMedium,
                        fontSize: 13,
                        color: colors.textPrimary,
                      }}
                    >
                      {prompt}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <View
                    key={msg.id}
                    style={{
                      alignSelf: isUser ? "flex-end" : "flex-start",
                      maxWidth: "90%",
                      borderRadius: borderRadii.card,
                      borderWidth: isUser ? 0 : 1,
                      borderColor: colors.border,
                      backgroundColor: isUser ? colors.textPrimary : colors.card,
                      padding: 14,
                      gap: 8,
                    }}
                  >
                    {!isUser ? (
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                        <Bot size={14} color={colors.primary} />
                        <Text
                          style={{
                            fontFamily: nativeFontFaces.headingSemiBold,
                            fontSize: 12,
                            color: colors.primary,
                          }}
                        >
                          NxtStep Mentor
                        </Text>
                      </View>
                    ) : null}

                    <Text
                      style={{
                        fontFamily: nativeFontFaces.bodyRegular,
                        fontSize: 14,
                        lineHeight: 20,
                        color: isUser ? colors.background : colors.textPrimary,
                      }}
                    >
                      {msg.content}
                    </Text>

                    {!isUser && msg.suggestedActions.length > 0 ? (
                      <View
                        style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}
                      >
                        {msg.suggestedActions.map((act) => (
                          <Badge key={act} label={act} tone="progress" />
                        ))}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>

        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: colors.card,
            padding: 14,
            flexDirection: "row",
            alignItems: "flex-end",
            gap: 10,
          }}
        >
          <View style={{ flex: 1 }}>
            <Input
              value={draft}
              onChangeText={setDraft}
              placeholder="Ask a question or paste an error..."
              multiline
              style={{ maxHeight: 96 }}
            />
          </View>
          <PrimaryButton
            label={sending ? "..." : "Send"}
            loading={sending}
            disabled={sending || draft.trim().length < 2}
            icon={!sending ? <Send size={15} color={colors.primaryForeground} /> : undefined}
            onPress={() => handleSend()}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
