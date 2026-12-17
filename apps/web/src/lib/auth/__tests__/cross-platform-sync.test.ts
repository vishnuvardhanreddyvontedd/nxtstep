import {
  calculateGoalProgress,
  calculateLevelFromXp,
  calculateTaskXpReward,
  calculateUpdatedStreak,
  evaluateAchievementProgress,
} from "@nxtstep/shared";
import type { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mapProfileRow as mapWebProfileRow } from "@/lib/auth/profile";
import {
  mapAchievementRow as mapWebAchievementRow,
  mapDailyActivityRow as mapWebDailyActivityRow,
  mapGoalRow as mapWebGoalRow,
  mapMilestoneRow as mapWebMilestoneRow,
  mapTaskRow as mapWebTaskRow,
  mapUserAchievementRow as mapWebUserAchievementRow,
  mapUserPreferencesRow as mapWebUserPreferencesRow,
  mapXpTransactionRow as mapWebXpTransactionRow,
} from "@/lib/data/mappers";
import {
  mapAchievementRow as mapMobileAchievementRow,
  mapDailyActivityRow as mapMobileDailyActivityRow,
  mapGoalRow as mapMobileGoalRow,
  mapMilestoneRow as mapMobileMilestoneRow,
  mapProfileRow as mapMobileProfileRow,
  mapTaskRow as mapMobileTaskRow,
  mapUserAchievementRow as mapMobileUserAchievementRow,
  mapUserPreferencesRow as mapMobileUserPreferencesRow,
  mapXpTransactionRow as mapMobileXpTransactionRow,
} from "../../../../../mobile/lib/mappers";

const { mockTokenGetUser, mockCookieGetUser, mockCreateClient } = vi.hoisted(() => ({
  mockTokenGetUser: vi.fn(),
  mockCookieGetUser: vi.fn(),
  mockCreateClient: vi.fn(),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: mockCreateClient.mockImplementation(() => ({
    auth: {
      getUser: mockTokenGetUser,
    },
  })),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: {
      getUser: mockCookieGetUser,
    },
  })),
}));

import { getApiRequestAuth } from "../api-auth";

describe("Cross-platform synchronisation contracts", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
  });

  it("authenticates mobile Bearer tokens and web cookies equivalently", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "public-anon-key";

    mockTokenGetUser.mockResolvedValueOnce({
      data: { user: { id: "user-123", email: "mobile@nxtstep.dev" } },
      error: null,
    });

    const bearerRequest = {
      headers: new Headers({ authorization: "Bearer mobile-jwt-token" }),
    } as unknown as NextRequest;

    const mobileAuth = await getApiRequestAuth(bearerRequest);
    expect(mobileAuth).not.toBeNull();
    expect(mobileAuth?.userId).toBe("user-123");
    expect(mobileAuth?.email).toBe("mobile@nxtstep.dev");
    expect(mockTokenGetUser).toHaveBeenCalledWith("mobile-jwt-token");
    expect(mockCookieGetUser).not.toHaveBeenCalled();

    mockTokenGetUser.mockResolvedValueOnce({
      data: { user: null },
      error: { message: "Invalid JWT" },
    });

    const rejectedMobileAuth = await getApiRequestAuth(bearerRequest);
    expect(rejectedMobileAuth).toBeNull();

    mockCookieGetUser.mockResolvedValueOnce({
      data: { user: { id: "user-123", email: "web@nxtstep.dev" } },
      error: null,
    });

    const webRequest = {
      headers: new Headers(),
    } as unknown as NextRequest;

    const webAuth = await getApiRequestAuth(webRequest);
    expect(webAuth).not.toBeNull();
    expect(webAuth?.userId).toBe("user-123");
    expect(webAuth?.email).toBe("web@nxtstep.dev");
  });

  it("produces identical domain objects across Web and Mobile Supabase row mappers", () => {
    const profileRow = {
      id: "u1",
      email: "user@nxtstep.dev",
      full_name: "NxtStep Builder",
      avatar_url: "u1/avatar-1.png",
      primary_goal: "Become a Senior React Engineer",
      skill_level: "intermediate" as const,
      daily_minutes_available: 60,
      target_completion_date: "2027-03-01",
      learning_style: "hands_on" as const,
      current_experience: "2 years frontend",
      onboarding_completed: true,
      total_xp: 275,
      current_level: 3,
      current_streak: 4,
      longest_streak: 7,
      last_active_date: "2026-12-17",
      created_at: "2026-12-01T00:00:00Z",
      updated_at: "2026-12-17T09:00:00Z",
    };

    const goalRow = {
      id: "g1",
      user_id: "u1",
      title: "Master Next.js",
      description: "App Router & RSC",
      target_date: "2027-02-01",
      status: "active" as const,
      progress_percent: 50,
      created_at: "2026-12-01T00:00:00Z",
      updated_at: "2026-12-10T00:00:00Z",
    };

    const milestoneRow = {
      id: "m1",
      phase_id: "p1",
      goal_id: "g1",
      user_id: "u1",
      title: "Complete Auth & RLS",
      description: null,
      order_index: 0,
      target_date: "2026-12-24",
      completion_criteria: "All protected routes verified",
      is_completed: false,
      completed_at: null,
      created_at: "2026-12-01T00:00:00Z",
      updated_at: "2026-12-01T00:00:00Z",
    };

    const taskRow = {
      id: "t1",
      user_id: "u1",
      goal_id: "g1",
      milestone_id: "m1",
      title: "Write Vitest tests",
      description: "Cross-platform sync coverage",
      status: "todo" as const,
      priority: "high" as const,
      due_date: "2026-12-17",
      estimated_minutes: 45,
      xp_reward: 50,
      completed_at: null,
      rolled_over_count: 1,
      created_at: "2026-12-16T00:00:00Z",
      updated_at: "2026-12-17T08:00:00Z",
    };

    const activityRow = {
      id: "da1",
      user_id: "u1",
      activity_date: "2026-12-17",
      tasks_completed: 3,
      minutes_logged: 90,
      xp_earned: 110,
      created_at: "2026-12-17T08:00:00Z",
      updated_at: "2026-12-17T09:00:00Z",
    };

    const xpRow = {
      id: "xp1",
      user_id: "u1",
      amount: 50,
      source: "task_completed" as const,
      reference_id: "t1",
      description: 'Completed "Write Vitest tests"',
      created_at: "2026-12-17T09:00:00Z",
    };

    const achievementRow = {
      id: "ach1",
      code: "first_step",
      title: "First Step",
      description: "Complete first task",
      icon_name: "Footprints",
      xp_reward: 25,
      threshold: 1,
    };

    const userAchievementRow = {
      id: "ua1",
      user_id: "u1",
      achievement_id: "ach1",
      unlocked_at: "2026-12-17T09:00:00Z",
    };

    const prefsRow = {
      id: "pref1",
      user_id: "u1",
      theme: "light" as const,
      daily_reminder_enabled: true,
      daily_reminder_time: "09:00",
      weekly_summary_enabled: true,
      milestone_alerts_enabled: false,
      created_at: "2026-12-01T00:00:00Z",
      updated_at: "2026-12-17T09:00:00Z",
    };

    expect(mapWebProfileRow(profileRow)).toEqual(mapMobileProfileRow(profileRow));
    expect(mapWebGoalRow(goalRow)).toEqual(mapMobileGoalRow(goalRow));
    expect(mapWebMilestoneRow(milestoneRow)).toEqual(mapMobileMilestoneRow(milestoneRow));
    expect(mapWebTaskRow(taskRow)).toEqual(mapMobileTaskRow(taskRow));
    expect(mapWebDailyActivityRow(activityRow)).toEqual(mapMobileDailyActivityRow(activityRow));
    expect(mapWebXpTransactionRow(xpRow)).toEqual(mapMobileXpTransactionRow(xpRow));
    expect(mapWebAchievementRow(achievementRow)).toEqual(mapMobileAchievementRow(achievementRow));
    expect(mapWebUserAchievementRow(userAchievementRow)).toEqual(
      mapMobileUserAchievementRow(userAchievementRow),
    );
    expect(mapWebUserPreferencesRow(prefsRow)).toEqual(mapMobileUserPreferencesRow(prefsRow));
  });

  it("keeps XP, streak, goal progress, and achievements consistent across mixed Web/Mobile actions", () => {
    // Day 1 task completed on Web -> Day 2 task completed on Mobile
    const day1Xp = calculateTaskXpReward("medium", 30);
    const day2Xp = calculateTaskXpReward("high", 45);
    const totalXp = day1Xp + day2Xp;

    expect(day1Xp).toBe(30);
    expect(day2Xp).toBe(50);
    expect(calculateLevelFromXp(totalXp)).toBe(1);
    expect(calculateLevelFromXp(totalXp + 25)).toBe(2);

    const streakAfterDay1 = calculateUpdatedStreak(null, 0, 0, "2026-12-16");
    const streakAfterDay2 = calculateUpdatedStreak(
      "2026-12-16",
      streakAfterDay1.currentStreak,
      streakAfterDay1.longestStreak,
      "2026-12-17",
    );
    expect(streakAfterDay2).toEqual({
      currentStreak: 2,
      longestStreak: 2,
      streakIncremented: true,
    });

    // Goal with 3 active tasks (2 completed across Web/Mobile, 1 open) + 1 skipped -> 67%
    expect(calculateGoalProgress(2, 3)).toBe(67);

    const status = evaluateAchievementProgress(
      [
        {
          id: "a-streak3",
          code: "streak_3",
          title: "3-Day Momentum",
          description: "3 day streak",
          iconName: "Flame",
          xpReward: 50,
          threshold: 3,
        },
      ],
      [],
      {
        completedTasksCount: 2,
        currentStreak: streakAfterDay2.currentStreak,
        longestStreak: streakAfterDay2.longestStreak,
        completedGoalsCount: 0,
        roadmapsCount: 1,
      },
    );

    expect(status[0]?.unlocked).toBe(false);
    expect(status[0]?.currentValue).toBe(2);
    expect(status[0]?.progressPercent).toBe(67);
  });
});
