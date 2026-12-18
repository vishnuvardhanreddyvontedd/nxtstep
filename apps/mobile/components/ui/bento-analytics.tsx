import { borderRadii, nativeFontFaces } from "@nxtstep/design-tokens";
import type { LevelProgress, UserProfile } from "@nxtstep/shared";
import {
  Activity,
  Award,
  Flame,
  Gauge,
  Plus,
  Sparkles,
  ThumbsUp,
  TrendingUp,
  Trophy,
} from "lucide-react-native";
import * as React from "react";
import { Text, View } from "react-native";
import { useMobileTheme } from "@/components/theme-provider";
import { Card } from "@/components/ui/card";
import type { MobileProgressBundle } from "@/lib/data";

const CORAL = "#F97316";

export function MobileBentoAnalytics({
  profile,
  levelInfo,
  progress,
}: {
  profile: UserProfile | null;
  levelInfo: LevelProgress;
  progress: MobileProgressBundle;
}) {
  const { colors } = useMobileTheme();

  const weeklyBars = progress.weeklyActivity;
  const maxWeeklyTasks = Math.max(1, ...weeklyBars.map((d) => d.tasksCompleted));
  const totalWeekTasks = weeklyBars.reduce((sum, item) => sum + item.tasksCompleted, 0);
  const currentStreak = profile?.currentStreak ?? 0;
  const longestStreak = profile?.longestStreak ?? 0;
  const activeDays = progress.consistency30.activeDays;
  const consistencyRate = progress.consistency30.consistencyRatePercent;

  const consistencyPct = Math.min(100, Math.max(12, consistencyRate));
  const nowPct = Math.min(100, Math.max(16, Math.round((Math.max(1, currentStreak) / 30) * 100)));
  const bestPct = Math.min(100, Math.max(18, Math.round((Math.max(1, longestStreak) / 30) * 100)));
  const avgGoalPct = Math.max(10, progress.goalSummary.averageProgressPercent);
  const levelTicksLit = Math.round((levelInfo.progressPercent / 100) * 20);
  const xpToNext = Math.max(0, levelInfo.nextLevelXp - levelInfo.totalXp);
  const unlockedBadges = progress.achievements.filter((a) => a.unlocked).length;

  return (
    <View style={{ gap: 14 }}>
      {/* 1. Pace Benchmark Card */}
      <Card elevation="card" padding={16} style={{ borderRadius: 22, gap: 12 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.background,
            paddingHorizontal: 14,
            paddingVertical: 11,
          }}
        >
          <Text
            style={{
              fontFamily: nativeFontFaces.bodyMedium,
              fontSize: 13,
              color: colors.textPrimary,
            }}
          >
            30d Consistency
          </Text>
          <Text
            style={{
              fontFamily: nativeFontFaces.headingBold,
              fontSize: 14,
              color: colors.textPrimary,
            }}
          >
            <Text style={{ color: colors.success }}>▲ </Text>
            {consistencyRate}%
          </Text>
        </View>

        <View
          style={{
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.background,
            padding: 12,
            gap: 10,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View
              style={{
                flex: 1,
                height: 18,
                borderRadius: borderRadii.full,
                backgroundColor: colors.elevated,
                padding: 2,
                justifyContent: "center",
              }}
            >
              <View
                style={{
                  width: `${consistencyPct}%`,
                  height: "100%",
                  borderRadius: borderRadii.full,
                  backgroundColor: colors.secondarySurface,
                }}
              />
            </View>
            <Text
              style={{
                width: 36,
                textAlign: "right",
                fontFamily: nativeFontFaces.bodyMedium,
                fontSize: 11,
                color: colors.mutedText,
              }}
            >
              {activeDays}d
            </Text>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View
              style={{
                flex: 1,
                height: 24,
                borderRadius: borderRadii.full,
                backgroundColor: colors.elevated,
                overflow: "hidden",
              }}
            >
              <View
                style={{
                  width: `${nowPct}%`,
                  height: "100%",
                  borderRadius: borderRadii.full,
                  backgroundColor: colors.primary,
                  paddingHorizontal: 10,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Text
                  style={{
                    fontFamily: nativeFontFaces.bodySemiBold,
                    fontSize: 10,
                    color: colors.primaryForeground,
                  }}
                >
                  Now
                </Text>
                <View
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    borderWidth: 2,
                    borderColor: "#FFFFFF",
                    backgroundColor: colors.primary,
                  }}
                />
              </View>
            </View>
            <Text
              style={{
                width: 36,
                textAlign: "right",
                fontFamily: nativeFontFaces.bodySemiBold,
                fontSize: 11,
                color: colors.textPrimary,
              }}
            >
              {currentStreak}d
            </Text>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View
              style={{
                flex: 1,
                height: 24,
                borderRadius: borderRadii.full,
                backgroundColor: colors.elevated,
                overflow: "hidden",
              }}
            >
              <View
                style={{
                  width: `${bestPct}%`,
                  height: "100%",
                  borderRadius: borderRadii.full,
                  backgroundColor: CORAL,
                  paddingHorizontal: 10,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Text
                  style={{
                    fontFamily: nativeFontFaces.bodySemiBold,
                    fontSize: 10,
                    color: "#FFFFFF",
                  }}
                >
                  Best
                </Text>
                <View
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    borderWidth: 2,
                    borderColor: "#FFFFFF",
                    backgroundColor: CORAL,
                  }}
                />
              </View>
            </View>
            <Text
              style={{
                width: 36,
                textAlign: "right",
                fontFamily: nativeFontFaces.bodySemiBold,
                fontSize: 11,
                color: colors.textPrimary,
              }}
            >
              {longestStreak}d
            </Text>
          </View>
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.background,
            paddingHorizontal: 12,
            paddingVertical: 10,
          }}
        >
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: colors.primarySoft,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ThumbsUp size={13} color={colors.primary} />
          </View>
          <Text
            style={{
              flex: 1,
              fontFamily: nativeFontFaces.bodyRegular,
              fontSize: 12,
              color: colors.mutedText,
            }}
          >
            {activeDays > 0
              ? `${activeDays} active days · avg ${progress.consistency30.avgTasksPerActiveDay} tasks/day`
              : "Finish your first task today to build your streak baseline."}
          </Text>
        </View>

        <View style={{ paddingTop: 2 }}>
          <Text
            style={{
              fontFamily: nativeFontFaces.headingSemiBold,
              fontSize: 15,
              color: colors.textPrimary,
            }}
          >
            Benchmark
          </Text>
          <Text
            style={{
              marginTop: 2,
              fontFamily: nativeFontFaces.bodyRegular,
              fontSize: 12,
              color: colors.mutedText,
            }}
          >
            Compare your current study streak against your all-time record.
          </Text>
        </View>
      </Card>

      {/* 2. Goals Progress Capsule */}
      <Card elevation="card" padding={16} style={{ borderRadius: 22, gap: 12 }}>
        <View
          style={{
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.background,
            padding: 14,
            gap: 10,
          }}
        >
          <View
            style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}
          >
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyMedium,
                fontSize: 12,
                color: colors.mutedText,
              }}
            >
              Goal Completion
            </Text>
            <Text
              style={{
                fontFamily: nativeFontFaces.headingBold,
                fontSize: 15,
                color: colors.textPrimary,
              }}
            >
              {progress.goalSummary.averageProgressPercent}%
            </Text>
          </View>

          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text
              style={{
                fontFamily: nativeFontFaces.bodySemiBold,
                fontSize: 12,
                color: colors.textPrimary,
              }}
            >
              {progress.goalSummary.completedTasks} / {progress.goalSummary.totalTasks} tasks
            </Text>
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyRegular,
                fontSize: 11,
                color: colors.mutedText,
              }}
            >
              {progress.goalSummary.activeCount} active
            </Text>
          </View>

          <View
            style={{
              height: 20,
              borderRadius: borderRadii.full,
              backgroundColor: colors.elevated,
              justifyContent: "center",
              paddingHorizontal: 4,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                paddingHorizontal: 8,
              }}
            >
              {[0, 1, 2, 3, 4, 5].map((dot) => (
                <View
                  key={dot}
                  style={{
                    width: 4,
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: colors.border,
                  }}
                />
              ))}
            </View>
            <View
              style={{
                position: "absolute",
                left: 2,
                width: `${avgGoalPct}%`,
                height: 16,
                borderRadius: borderRadii.full,
                backgroundColor: colors.primary,
                alignItems: "flex-end",
                justifyContent: "center",
                paddingRight: 4,
              }}
            >
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  borderWidth: 2,
                  borderColor: "#FFFFFF",
                  backgroundColor: CORAL,
                }}
              />
            </View>
          </View>
        </View>

        <View>
          <Text
            style={{
              fontFamily: nativeFontFaces.headingSemiBold,
              fontSize: 15,
              color: colors.textPrimary,
            }}
          >
            Goals
          </Text>
          <Text
            style={{
              marginTop: 2,
              fontFamily: nativeFontFaces.bodyRegular,
              fontSize: 12,
              color: colors.mutedText,
            }}
          >
            {progress.goalSummary.activeCount} active · {progress.goalSummary.completedCount}{" "}
            completed across your roadmap.
          </Text>
        </View>
      </Card>

      {/* 3. Focus Insights Card */}
      <Card elevation="card" padding={16} style={{ borderRadius: 22, gap: 14 }}>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View
            style={{
              flex: 1,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.background,
              padding: 10,
              gap: 4,
            }}
          >
            <Activity size={14} color={colors.primary} />
            <Text
              style={{
                fontFamily: nativeFontFaces.headingBold,
                fontSize: 15,
                color: colors.textPrimary,
              }}
            >
              {progress.goalSummary.taskCompletionRatePercent}%
            </Text>
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyRegular,
                fontSize: 10,
                color: colors.mutedText,
              }}
            >
              Task rate
            </Text>
          </View>

          <View
            style={{
              flex: 1,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.background,
              padding: 10,
              gap: 4,
            }}
          >
            <Flame size={14} color={CORAL} />
            <Text
              style={{
                fontFamily: nativeFontFaces.headingBold,
                fontSize: 15,
                color: colors.textPrimary,
              }}
            >
              {longestStreak}d
            </Text>
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyRegular,
                fontSize: 10,
                color: colors.mutedText,
              }}
            >
              Best streak
            </Text>
          </View>

          <View
            style={{
              flex: 1,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.background,
              padding: 10,
              gap: 4,
            }}
          >
            <Trophy size={14} color={colors.primary} />
            <Text
              style={{
                fontFamily: nativeFontFaces.headingBold,
                fontSize: 15,
                color: colors.textPrimary,
              }}
            >
              {progress.goalSummary.completedTasks}
            </Text>
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyRegular,
                fontSize: 10,
                color: colors.mutedText,
              }}
            >
              Tasks done
            </Text>
          </View>
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.background,
            padding: 12,
          }}
        >
          <View style={{ gap: 4 }}>
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyMedium,
                fontSize: 12,
                color: colors.textPrimary,
              }}
            >
              7-Day Activity Pulse
            </Text>
            <View
              style={{
                alignSelf: "flex-start",
                borderRadius: borderRadii.full,
                backgroundColor: colors.primarySoft,
                paddingHorizontal: 8,
                paddingVertical: 2,
              }}
            >
              <Text
                style={{
                  fontFamily: nativeFontFaces.bodySemiBold,
                  fontSize: 10,
                  color: colors.primary,
                }}
              >
                {totalWeekTasks} tasks this week
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: "row", alignItems: "flex-end", height: 42, gap: 5 }}>
            {weeklyBars.map((day) => {
              const height =
                day.tasksCompleted > 0
                  ? Math.max(10, Math.round((day.tasksCompleted / maxWeeklyTasks) * 38))
                  : 6;
              const isPeak = day.tasksCompleted > 0 && day.tasksCompleted === maxWeeklyTasks;
              return (
                <View
                  key={day.date}
                  style={{
                    width: 9,
                    height,
                    borderTopLeftRadius: 3,
                    borderTopRightRadius: 3,
                    backgroundColor: isPeak ? CORAL : colors.elevated,
                  }}
                />
              );
            })}
          </View>
        </View>
      </Card>

      {/* 4. XP Velocity & Segmented Level Meter */}
      <Card elevation="card" padding={16} style={{ borderRadius: 22, gap: 12 }}>
        <View
          style={{
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.background,
            padding: 14,
            gap: 12,
          }}
        >
          <View style={{ alignItems: "center" }}>
            <Text
              style={{
                fontFamily: nativeFontFaces.headingBold,
                fontSize: 24,
                color: colors.textPrimary,
              }}
            >
              {levelInfo.totalXp.toLocaleString()} XP
            </Text>
            <Text
              style={{
                fontFamily: nativeFontFaces.bodyRegular,
                fontSize: 11,
                color: colors.mutedText,
              }}
            >
              Level {levelInfo.level} workspace total
            </Text>
          </View>

          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text
                style={{
                  fontFamily: nativeFontFaces.headingSemiBold,
                  fontSize: 12,
                  color: colors.textPrimary,
                }}
              >
                {levelInfo.progressPercent}% to Level {levelInfo.level + 1}
              </Text>
              <Text
                style={{
                  fontFamily: nativeFontFaces.bodyMedium,
                  fontSize: 11,
                  color: colors.primary,
                }}
              >
                {levelInfo.nextLevelXp} XP goal
              </Text>
            </View>

            <View style={{ flexDirection: "row", gap: 3 }}>
              {Array.from({ length: 20 }).map((_, idx) => (
                <View
                  key={idx}
                  style={{
                    flex: 1,
                    height: 14,
                    borderRadius: 2,
                    backgroundColor: idx < levelTicksLit ? CORAL : "rgba(249, 115, 22, 0.2)",
                  }}
                />
              ))}
            </View>
          </View>

          {/* Forecast Chips */}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, paddingTop: 2 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.card,
                paddingHorizontal: 10,
                paddingVertical: 6,
              }}
            >
              <TrendingUp size={12} color={colors.primary} />
              <Text
                style={{
                  fontFamily: nativeFontFaces.bodyMedium,
                  fontSize: 11,
                  color: colors.textPrimary,
                }}
              >
                {xpToNext} XP left
              </Text>
            </View>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.card,
                paddingHorizontal: 10,
                paddingVertical: 6,
              }}
            >
              <Award size={12} color={colors.primary} />
              <Text
                style={{
                  fontFamily: nativeFontFaces.bodyMedium,
                  fontSize: 11,
                  color: colors.textPrimary,
                }}
              >
                {unlockedBadges}/{progress.achievements.length} Badges
              </Text>
            </View>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.card,
                paddingHorizontal: 10,
                paddingVertical: 6,
              }}
            >
              <Gauge size={12} color={CORAL} />
              <Text
                style={{
                  fontFamily: nativeFontFaces.bodyMedium,
                  fontSize: 11,
                  color: colors.textPrimary,
                }}
              >
                Level {levelInfo.level}
              </Text>
            </View>
          </View>
        </View>

        <View
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
        >
          <View>
            <Text
              style={{
                fontFamily: nativeFontFaces.headingSemiBold,
                fontSize: 15,
                color: colors.textPrimary,
              }}
            >
              XP Velocity & Forecast
            </Text>
            <Text
              style={{
                marginTop: 2,
                fontFamily: nativeFontFaces.bodyRegular,
                fontSize: 12,
                color: colors.mutedText,
              }}
            >
              Synced identically with your web Analytics dashboard.
            </Text>
          </View>
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.background,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Sparkles size={14} color={CORAL} />
            <View
              style={{
                position: "absolute",
                top: -2,
                right: -2,
                width: 14,
                height: 14,
                borderRadius: 7,
                backgroundColor: colors.primary,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Plus size={9} color="#FFFFFF" />
            </View>
          </View>
        </View>
      </Card>
    </View>
  );
}
