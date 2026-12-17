import { borderRadii, componentDimensions, nativeFontFaces } from "@nxtstep/design-tokens";
import { addDaysToIsoDate, toIsoDate, type LearningStyle, type SkillLevel } from "@nxtstep/shared";
import { onboardingSchema } from "@nxtstep/validation";
import { useRouter, type Href } from "expo-router";
import * as React from "react";
import { Keyboard, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Badge, Card, ErrorState, Input, PrimaryButton } from "@/components/design-system";
import { useMobileTheme } from "@/components/theme-provider";
import { useKeyboardInset } from "@/hooks/use-keyboard-inset";
import { useMobileAuth } from "@/lib/auth-context";
import { saveMobileOnboarding } from "@/lib/data";

const SKILL_LEVELS: { value: SkillLevel; label: string }[] = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

const LEARNING_STYLES: { value: LearningStyle; label: string }[] = [
  { value: "hands_on", label: "Hands-on" },
  { value: "reading", label: "Reading" },
  { value: "video", label: "Video" },
  { value: "mixed", label: "Mixed" },
];

const MINUTE_PRESETS = [30, 60, 90, 120] as const;

export default function MobileOnboardingScreen() {
  const router = useRouter();
  const { colors } = useMobileTheme();
  const insets = useSafeAreaInsets();
  const { keyboardInset, onContainerLayout } = useKeyboardInset();
  const { session, profile, refreshProfile } = useMobileAuth();

  const [fullName, setFullName] = React.useState(profile?.fullName ?? "");
  const [primaryGoal, setPrimaryGoal] = React.useState("");
  const [skillLevel, setSkillLevel] = React.useState<SkillLevel>("beginner");
  const [dailyMinutes, setDailyMinutes] = React.useState<number>(60);
  const [learningStyle, setLearningStyle] = React.useState<LearningStyle>("hands_on");
  const [currentExperience, setCurrentExperience] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const targetDate = React.useMemo(() => addDaysToIsoDate(toIsoDate(), 90), []);

  const handleComplete = async () => {
    Keyboard.dismiss();
    if (!session?.user.id) {
      router.replace("/(auth)/login" as Href);
      return;
    }

    setErrorMsg(null);
    const parsed = onboardingSchema.safeParse({
      fullName,
      primaryGoal,
      skillLevel,
      dailyMinutesAvailable: dailyMinutes,
      targetCompletionDate: targetDate,
      learningStyle,
      currentExperience,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Please complete required fields.");
      return;
    }

    setSaving(true);
    try {
      await saveMobileOnboarding(session.user.id, parsed.data);
      await refreshProfile();
      router.replace("/(tabs)/dashboard" as Href);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save onboarding.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View onLayout={onContainerLayout} style={{ flex: 1 }}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 20,
            paddingBottom: Math.max(insets.bottom, 28) + keyboardInset + 16,
            gap: 16,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ gap: 6 }}>
            <Badge label="Personalize Workspace" tone="highlight" />
            <Text
              style={{
                fontFamily: nativeFontFaces.headingBold,
                fontSize: 26,
                color: colors.textPrimary,
              }}
            >
              Set up your growth profile
            </Text>
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyRegular,
                fontSize: 14,
                color: colors.mutedText,
              }}
            >
              Your AI roadmaps and daily pace adapt to this schedule across web and mobile.
            </Text>
          </View>

          <Card padding={18} style={{ gap: 16 }}>
            {errorMsg ? <ErrorState message={errorMsg} /> : null}

            <Input
              label="Your name"
              value={fullName}
              onChangeText={setFullName}
              placeholder="Alex Rivera"
            />

            <Input
              label="Primary goal"
              value={primaryGoal}
              onChangeText={setPrimaryGoal}
              placeholder="e.g., Become a job-ready React developer in 90 days"
            />

            <View style={{ gap: 8 }}>
              <Text
                style={{
                  fontFamily: nativeFontFaces.bodyMedium,
                  fontSize: 13,
                  color: colors.textPrimary,
                }}
              >
                Skill level
              </Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {SKILL_LEVELS.map((opt) => {
                  const active = skillLevel === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => setSkillLevel(opt.value)}
                      style={{
                        flex: 1,
                        minHeight: componentDimensions.touchTargetMin,
                        borderRadius: borderRadii.button,
                        borderWidth: 1,
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active ? colors.primarySoft : colors.background,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: nativeFontFaces.bodyMedium,
                          fontSize: 13,
                          color: active ? colors.primary : colors.textPrimary,
                        }}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={{ gap: 8 }}>
              <Text
                style={{
                  fontFamily: nativeFontFaces.bodyMedium,
                  fontSize: 13,
                  color: colors.textPrimary,
                }}
              >
                Daily available time
              </Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {MINUTE_PRESETS.map((mins) => {
                  const active = dailyMinutes === mins;
                  return (
                    <Pressable
                      key={mins}
                      onPress={() => setDailyMinutes(mins)}
                      style={{
                        flex: 1,
                        minHeight: componentDimensions.touchTargetMin,
                        borderRadius: borderRadii.button,
                        borderWidth: 1,
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active ? colors.primary : colors.background,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: nativeFontFaces.bodyMedium,
                          fontSize: 13,
                          color: active ? colors.primaryForeground : colors.textPrimary,
                        }}
                      >
                        {mins}m
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={{ gap: 8 }}>
              <Text
                style={{
                  fontFamily: nativeFontFaces.bodyMedium,
                  fontSize: 13,
                  color: colors.textPrimary,
                }}
              >
                Preferred learning style
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {LEARNING_STYLES.map((style) => {
                  const active = learningStyle === style.value;
                  return (
                    <Pressable
                      key={style.value}
                      onPress={() => setLearningStyle(style.value)}
                      style={{
                        width: "48%",
                        minHeight: componentDimensions.touchTargetMin,
                        borderRadius: borderRadii.button,
                        borderWidth: 1,
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active ? colors.primarySoft : colors.background,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: nativeFontFaces.bodyMedium,
                          fontSize: 13,
                          color: active ? colors.primary : colors.textPrimary,
                        }}
                      >
                        {style.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Input
              label="Current experience"
              value={currentExperience}
              onChangeText={setCurrentExperience}
              multiline
              numberOfLines={3}
              placeholder="HTML/CSS basics, starting React..."
              style={{ minHeight: 84, textAlignVertical: "top" }}
            />

            <PrimaryButton
              label="Submit & Complete Setup"
              size="lg"
              loading={saving}
              onPress={handleComplete}
              style={{ marginTop: 4 }}
            />
          </Card>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
