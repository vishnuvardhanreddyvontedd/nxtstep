import {
  borderRadii,
  componentDimensions,
  getPriorityBadgeTone,
  nativeFontFaces,
  type AchievementCardModel,
  type GoalCardModel,
  type RoadmapCardModel,
  type StatCardModel,
  type TaskCardModel,
} from "@nxtstep/design-tokens";
import { Award, Calendar, Check, Clock, Layers, MapPin, Target } from "lucide-react-native";
import * as React from "react";
import { Pressable, Text, View } from "react-native";
import { useMobileTheme } from "@/components/theme-provider";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ProgressBar, ProgressRing } from "@/components/ui/progress";

export function StatCard({
  label,
  value,
  hint,
  icon,
}: StatCardModel & {
  icon?: React.ReactNode;
}) {
  const { colors } = useMobileTheme();

  return (
    <Card padding={16}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text
          style={{
            fontFamily: nativeFontFaces.bodyMedium,
            fontSize: 12,
            color: colors.mutedText,
          }}
        >
          {label}
        </Text>
        {icon ? (
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 10,
              backgroundColor: colors.elevated,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {icon}
          </View>
        ) : null}
      </View>
      <Text
        style={{
          marginTop: 8,
          fontFamily: nativeFontFaces.headingBold,
          fontSize: 24,
          color: colors.textPrimary,
        }}
      >
        {value}
      </Text>
      {hint ? (
        <Text
          style={{
            marginTop: 4,
            fontFamily: nativeFontFaces.bodyRegular,
            fontSize: 12,
            color: colors.mutedText,
          }}
        >
          {hint}
        </Text>
      ) : null}
    </Card>
  );
}

export function GoalCard({ goal, onPress }: { goal: GoalCardModel; onPress?: () => void }) {
  const { colors } = useMobileTheme();

  const inner = (
    <Card padding={16}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <View style={{ flex: 1, gap: 6 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Badge
              label={goal.statusLabel}
              tone={goal.statusLabel === "Completed" ? "progress" : "default"}
            />
            {goal.category ? <Badge label={goal.category} tone="neutral" /> : null}
          </View>
          <Text
            numberOfLines={2}
            style={{
              fontFamily: nativeFontFaces.headingSemiBold,
              fontSize: 16,
              lineHeight: 22,
              color: colors.textPrimary,
            }}
          >
            {goal.title}
          </Text>
          {goal.description ? (
            <Text
              numberOfLines={2}
              style={{
                fontFamily: nativeFontFaces.bodyRegular,
                fontSize: 13,
                lineHeight: 18,
                color: colors.mutedText,
              }}
            >
              {goal.description}
            </Text>
          ) : null}
        </View>
        <ProgressRing value={goal.progressPercent} size={54} strokeWidth={5} tone="mint" />
      </View>

      <View style={{ marginTop: 14, gap: 10 }}>
        <ProgressBar value={goal.progressPercent} tone="mint" />
        <View
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <Target size={14} color={colors.primary} />
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyMedium,
                fontSize: 12,
                color: colors.mutedText,
              }}
            >
              {goal.progressPercent}% complete
            </Text>
          </View>
          {goal.targetDate ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
              <Calendar size={14} color={colors.mutedText} />
              <Text
                style={{
                  fontFamily: nativeFontFaces.bodyRegular,
                  fontSize: 12,
                  color: colors.mutedText,
                }}
              >
                {goal.targetDate}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Card>
  );

  if (!onPress) return inner;
  return (
    <Pressable accessibilityRole="button" onPress={onPress}>
      {inner}
    </Pressable>
  );
}

export function RoadmapCard({
  roadmap,
  onPress,
}: {
  roadmap: RoadmapCardModel;
  onPress?: () => void;
}) {
  const { colors } = useMobileTheme();
  const pct =
    roadmap.milestoneCount > 0
      ? Math.round((roadmap.completedMilestones / roadmap.milestoneCount) * 100)
      : 0;

  const content = (
    <Card padding={16}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <ProgressRing value={pct} size={58} strokeWidth={6} tone="brand" />
        <View style={{ flex: 1, gap: 6 }}>
          <Text
            numberOfLines={2}
            style={{
              fontFamily: nativeFontFaces.headingSemiBold,
              fontSize: 16,
              color: colors.textPrimary,
            }}
          >
            {roadmap.title}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Layers size={13} color={colors.primary} />
              <Text
                style={{
                  fontFamily: nativeFontFaces.bodyRegular,
                  fontSize: 12,
                  color: colors.mutedText,
                }}
              >
                {roadmap.phaseCount} phases
              </Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <MapPin size={13} color={colors.mutedText} />
              <Text
                style={{
                  fontFamily: nativeFontFaces.bodyRegular,
                  fontSize: 12,
                  color: colors.mutedText,
                }}
              >
                {roadmap.completedMilestones}/{roadmap.milestoneCount} milestones
              </Text>
            </View>
            {roadmap.totalEstimatedDays ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Clock size={13} color={colors.mutedText} />
                <Text
                  style={{
                    fontFamily: nativeFontFaces.bodyRegular,
                    fontSize: 12,
                    color: colors.mutedText,
                  }}
                >
                  {roadmap.totalEstimatedDays}d
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>
      <View style={{ marginTop: 14 }}>
        <ProgressBar value={pct} tone="mint" />
      </View>
    </Card>
  );

  if (!onPress) return content;
  return (
    <Pressable accessibilityRole="button" onPress={onPress}>
      {content}
    </Pressable>
  );
}

export function TaskCard({
  task,
  onToggle,
  onPress,
}: {
  task: TaskCardModel;
  onToggle?: () => void;
  onPress?: () => void;
}) {
  const { colors } = useMobileTheme();
  const tone = getPriorityBadgeTone(task.priority);

  return (
    <View
      style={{
        minHeight: 58,
        borderRadius: borderRadii.card,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: task.completed ? colors.elevated : colors.card,
        paddingHorizontal: 14,
        paddingVertical: 10,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
      }}
    >
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: task.completed }}
        accessibilityLabel={`Toggle ${task.title}`}
        onPress={onToggle}
        hitSlop={8}
        style={{
          width: componentDimensions.touchTargetMin - 16,
          height: componentDimensions.touchTargetMin - 16,
          borderRadius: 9999,
          borderWidth: 1.5,
          borderColor: task.completed ? colors.primary : colors.inputBorder,
          backgroundColor: task.completed ? colors.primary : colors.card,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {task.completed ? (
          <Check size={15} color={colors.primaryForeground} strokeWidth={2.5} />
        ) : null}
      </Pressable>

      <Pressable onPress={onPress} style={{ flex: 1, gap: 3 }}>
        <Text
          numberOfLines={2}
          style={{
            fontFamily: nativeFontFaces.bodyMedium,
            fontSize: 14,
            lineHeight: 19,
            color: task.completed ? colors.mutedText : colors.textPrimary,
            textDecorationLine: task.completed ? "line-through" : "none",
          }}
        >
          {task.title}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {task.estimatedMinutes ? (
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyRegular,
                fontSize: 11,
                color: colors.mutedText,
              }}
            >
              {task.estimatedMinutes}m
            </Text>
          ) : null}
          {task.dueLabel ? (
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyRegular,
                fontSize: 11,
                color: colors.mutedText,
              }}
            >
              {task.dueLabel}
            </Text>
          ) : null}
        </View>
      </Pressable>

      <Badge label={task.priority} tone={tone} />
    </View>
  );
}

export function AchievementCard({ achievement }: { achievement: AchievementCardModel }) {
  const { colors } = useMobileTheme();

  return (
    <Card
      padding={16}
      style={{
        borderColor: achievement.unlocked ? colors.secondaryHighlight : colors.border,
        opacity: achievement.unlocked ? 1 : 0.72,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View
            style={{
              width: 42,
              height: 42,
              borderRadius: borderRadii.md,
              borderWidth: 1,
              borderColor: achievement.unlocked ? colors.secondaryHighlight : colors.border,
              backgroundColor: achievement.unlocked ? "rgba(240, 201, 168, 0.32)" : colors.elevated,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Award size={20} color={achievement.unlocked ? colors.textPrimary : colors.mutedText} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text
              style={{
                fontFamily: nativeFontFaces.headingSemiBold,
                fontSize: 14,
                color: colors.textPrimary,
              }}
            >
              {achievement.title}
            </Text>
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyRegular,
                fontSize: 12,
                color: colors.mutedText,
              }}
            >
              {achievement.description}
            </Text>
          </View>
        </View>
        <Badge
          label={`+${achievement.xpReward} XP`}
          tone={achievement.unlocked ? "highlight" : "neutral"}
        />
      </View>
    </Card>
  );
}
