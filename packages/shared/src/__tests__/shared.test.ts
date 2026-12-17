import { describe, expect, it } from "vitest";
import {
  APP_NAME,
  APP_TAGLINE,
  addDaysToIsoDate,
  buildConsistencyMetrics,
  buildDailyActivitySeries,
  buildGoalCompletionSummary,
  buildMonthlyProgressSeries,
  buildWeeklyTrendSeries,
  buildXpHistorySeries,
  calculateGoalProgress,
  calculateLevelFromXp,
  calculateTaskXpReward,
  calculateUpdatedStreak,
  daysBetweenIsoDates,
  designTokens,
  evaluateAchievementProgress,
  filterAndSortTasks,
  getLastNDaysIsoDates,
  getLevelProgress,
  getOverdueIncompleteTasks,
  getTotalXpForLevel,
  isDatePastDue,
  type Achievement,
  type DailyActivity,
  type Goal,
  type Task,
  type UserAchievement,
  type XpTransaction,
} from "../index";

describe("designTokens", () => {
  it("defines brand identity and light/dark palettes", () => {
    expect(APP_NAME).toBe("NxtStep");
    expect(APP_TAGLINE).toBe("Search. Plan. Progress.");
    expect(designTokens.themes.light.background).toBe("#F7F6F2");
    expect(designTokens.themes.light.textPrimary).toBe("#171717");
    expect(designTokens.themes.light.primary).toBe("#7565E8");
    expect(designTokens.themes.light.secondarySurface).toBe("#D9D5CC");
    expect(designTokens.themes.dark.background).toBe("#111118");
    expect(designTokens.themes.dark.card).toBe("#1B1B27");
    expect(designTokens.themes.dark.primary).toBe("#8B7CFF");
    expect(designTokens.brand.progressAccent).toBe("#B8E0D2");
    expect(designTokens.brand.secondaryHighlight).toBe("#F0C9A8");
    expect(designTokens.typography.fontFamily.heading).toBe("Space Grotesk");
    expect(designTokens.typography.fontFamily.body).toBe("Inter");
  });
});

describe("gamification utils", () => {
  it("computes progressive XP thresholds and levels", () => {
    expect(getTotalXpForLevel(1)).toBe(0);
    expect(getTotalXpForLevel(2)).toBe(100);
    expect(getTotalXpForLevel(3)).toBe(250);
    expect(calculateLevelFromXp(0)).toBe(1);
    expect(calculateLevelFromXp(99)).toBe(1);
    expect(calculateLevelFromXp(100)).toBe(2);
    expect(calculateLevelFromXp(249)).toBe(2);
    expect(calculateLevelFromXp(250)).toBe(3);

    const progress = getLevelProgress(175);
    expect(progress.level).toBe(2);
    expect(progress.currentLevelXp).toBe(100);
    expect(progress.nextLevelXp).toBe(250);
    expect(progress.progressPercent).toBe(50);
  });

  it("calculates task XP reward based on priority and duration", () => {
    expect(calculateTaskXpReward("low", null)).toBe(10);
    expect(calculateTaskXpReward("medium", 30)).toBe(30);
    expect(calculateTaskXpReward("urgent", 120)).toBe(80);
  });

  it("calculates task XP reward based on difficulty, duration, and subtasks", () => {
    expect(calculateTaskXpReward("medium", 30, "easy", 0)).toBe(25);
    expect(calculateTaskXpReward("medium", 30, "medium", 2)).toBe(48);
    expect(calculateTaskXpReward("high", 60, "hard", 3)).toBe(85);
    expect(calculateTaskXpReward("urgent", 90, "expert", 4)).toBe(134);
  });

  it("updates daily streaks cleanly for first day, same day, consecutive day, and reset", () => {
    expect(calculateUpdatedStreak(null, 0, 0, "2026-12-17")).toEqual({
      currentStreak: 1,
      longestStreak: 1,
      streakIncremented: true,
    });
    expect(calculateUpdatedStreak("2026-12-17", 4, 6, "2026-12-17")).toEqual({
      currentStreak: 4,
      longestStreak: 6,
      streakIncremented: false,
    });
    expect(calculateUpdatedStreak("2026-12-16", 4, 4, "2026-12-17")).toEqual({
      currentStreak: 5,
      longestStreak: 5,
      streakIncremented: true,
    });
    expect(calculateUpdatedStreak("2026-12-14", 5, 8, "2026-12-17")).toEqual({
      currentStreak: 1,
      longestStreak: 8,
      streakIncremented: true,
    });
  });
});

describe("date and goal utils", () => {
  it("handles UTC ISO date arithmetic", () => {
    expect(addDaysToIsoDate("2026-12-30", 3)).toBe("2027-01-02");
    expect(daysBetweenIsoDates("2026-12-15", "2026-12-17")).toBe(2);
    expect(isDatePastDue("2026-12-16", "2026-12-17")).toBe(true);
    expect(isDatePastDue("2026-12-17", "2026-12-17")).toBe(false);
    expect(getLastNDaysIsoDates(3, "2026-12-17")).toEqual([
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
    ]);
  });

  it("computes clamped goal progress percentage", () => {
    expect(calculateGoalProgress(0, 0)).toBe(0);
    expect(calculateGoalProgress(3, 4)).toBe(75);
    expect(calculateGoalProgress(5, 4)).toBe(100);
  });
});

describe("task filtering and overdue detection", () => {
  const sampleTasks: Task[] = [
    {
      id: "t1",
      userId: "u1",
      goalId: "g1",
      milestoneId: null,
      title: "Overdue TypeScript generics",
      description: "Practice utility types",
      status: "todo",
      priority: "high",
      difficulty: "hard",
      subtasks: [],
      dueDate: "2026-12-15",
      estimatedMinutes: 30,
      xpReward: 30,
      completedAt: null,
      rolledOverCount: 0,
      createdAt: "2026-12-14T00:00:00Z",
      updatedAt: "2026-12-14T00:00:00Z",
    },
    {
      id: "t2",
      userId: "u1",
      goalId: "g1",
      milestoneId: null,
      title: "Completed past task",
      description: null,
      status: "completed",
      priority: "medium",
      difficulty: "medium",
      subtasks: [],
      dueDate: "2026-12-15",
      estimatedMinutes: 20,
      xpReward: 20,
      completedAt: "2026-12-15T12:00:00Z",
      rolledOverCount: 0,
      createdAt: "2026-12-14T00:00:00Z",
      updatedAt: "2026-12-15T12:00:00Z",
    },
    {
      id: "t3",
      userId: "u1",
      goalId: "g2",
      milestoneId: null,
      title: "Today React Hook Form review",
      description: "Wire Zod resolver",
      status: "in_progress",
      priority: "urgent",
      difficulty: "expert",
      subtasks: [],
      dueDate: "2026-12-17",
      estimatedMinutes: 45,
      xpReward: 40,
      completedAt: null,
      rolledOverCount: 1,
      createdAt: "2026-12-16T00:00:00Z",
      updatedAt: "2026-12-16T00:00:00Z",
    },
  ];

  it("identifies only incomplete non-skipped overdue tasks", () => {
    const overdue = getOverdueIncompleteTasks(sampleTasks, "2026-12-17");
    expect(overdue.map((t) => t.id)).toEqual(["t1"]);
  });

  it("filters by search, schedule, goal, and sorts open tasks before completed", () => {
    const allSorted = filterAndSortTasks(sampleTasks, {}, "2026-12-17");
    expect(allSorted.map((t) => t.id)).toEqual(["t1", "t3", "t2"]);

    const todayOnly = filterAndSortTasks(sampleTasks, { schedule: "today" }, "2026-12-17");
    expect(todayOnly.map((t) => t.id)).toEqual(["t3"]);

    const searched = filterAndSortTasks(sampleTasks, { search: "zod" }, "2026-12-17");
    expect(searched.map((t) => t.id)).toEqual(["t3"]);
  });
});

describe("analytics and achievement helpers", () => {
  const activities: DailyActivity[] = [
    {
      id: "a1",
      userId: "u1",
      activityDate: "2026-11-28",
      tasksCompleted: 2,
      minutesLogged: 45,
      xpEarned: 60,
      createdAt: "2026-11-28T10:00:00Z",
      updatedAt: "2026-11-28T10:00:00Z",
    },
    {
      id: "a2",
      userId: "u1",
      activityDate: "2026-12-16",
      tasksCompleted: 3,
      minutesLogged: 75,
      xpEarned: 95,
      createdAt: "2026-12-16T10:00:00Z",
      updatedAt: "2026-12-16T10:00:00Z",
    },
    {
      id: "a3",
      userId: "u1",
      activityDate: "2026-12-17",
      tasksCompleted: 1,
      minutesLogged: 30,
      xpEarned: 30,
      createdAt: "2026-12-17T10:00:00Z",
      updatedAt: "2026-12-17T10:00:00Z",
    },
  ];

  it("builds daily, weekly, monthly, and consistency metrics", () => {
    const daily = buildDailyActivitySeries(activities, 3, "2026-12-17");
    expect(daily.map((d) => d.tasksCompleted)).toEqual([0, 3, 1]);

    const weekly = buildWeeklyTrendSeries(activities, 2, "2026-12-17");
    expect(weekly).toHaveLength(2);
    expect(weekly[1]?.tasksCompleted).toBe(4);
    expect(weekly[1]?.activeDays).toBe(2);

    const monthly = buildMonthlyProgressSeries(activities, 2, "2026-12-17");
    expect(monthly.map((m) => [m.monthKey, m.tasksCompleted])).toEqual([
      ["2026-11", 2],
      ["2026-12", 4],
    ]);

    const consistency = buildConsistencyMetrics(activities, 10, 2, 5, "2026-12-17");
    expect(consistency.activeDays).toBe(2);
    expect(consistency.consistencyRatePercent).toBe(20);
    expect(consistency.avgTasksPerActiveDay).toBe(2);
  });

  it("computes goal completion breakdown and cumulative XP series", () => {
    const goals: Goal[] = [
      {
        id: "g1",
        userId: "u1",
        title: "Master React",
        description: null,
        targetDate: "2027-01-15",
        status: "active",
        progressPercent: 50,
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-10T00:00:00Z",
      },
      {
        id: "g2",
        userId: "u1",
        title: "Ship Portfolio",
        description: null,
        targetDate: "2026-12-15",
        status: "completed",
        progressPercent: 100,
        createdAt: "2026-11-01T00:00:00Z",
        updatedAt: "2026-12-15T00:00:00Z",
      },
    ];
    const tasks: Task[] = [
      {
        id: "t1",
        userId: "u1",
        goalId: "g1",
        milestoneId: null,
        title: "Hooks",
        description: null,
        status: "completed",
        priority: "medium",
        difficulty: "medium",
        subtasks: [],
        dueDate: "2026-12-16",
        estimatedMinutes: 30,
        xpReward: 30,
        completedAt: "2026-12-16T12:00:00Z",
        rolledOverCount: 0,
        createdAt: "2026-12-10T00:00:00Z",
        updatedAt: "2026-12-16T12:00:00Z",
      },
      {
        id: "t2",
        userId: "u1",
        goalId: "g1",
        milestoneId: null,
        title: "Testing",
        description: null,
        status: "todo",
        priority: "high",
        difficulty: "hard",
        subtasks: [],
        dueDate: "2026-12-17",
        estimatedMinutes: 45,
        xpReward: 40,
        completedAt: null,
        rolledOverCount: 0,
        createdAt: "2026-12-10T00:00:00Z",
        updatedAt: "2026-12-10T00:00:00Z",
      },
    ];

    const goalSummary = buildGoalCompletionSummary(goals, tasks);
    expect(goalSummary.activeCount).toBe(1);
    expect(goalSummary.completedCount).toBe(1);
    expect(goalSummary.averageProgressPercent).toBe(75);
    expect(goalSummary.taskCompletionRatePercent).toBe(50);

    const txs: XpTransaction[] = [
      {
        id: "x1",
        userId: "u1",
        amount: 100,
        source: "goal_completed",
        referenceId: "g2",
        description: "Before window",
        createdAt: "2026-12-10T10:00:00Z",
      },
      {
        id: "x2",
        userId: "u1",
        amount: 30,
        source: "task_completed",
        referenceId: "t1",
        description: "Inside window",
        createdAt: "2026-12-16T10:00:00Z",
      },
    ];

    const xpSeries = buildXpHistorySeries(txs, 3, "2026-12-17");
    expect(xpSeries.map((p) => p.cumulativeXp)).toEqual([100, 130, 130]);
  });

  it("evaluates locked and unlocked achievement progress accurately", () => {
    const achievements: Achievement[] = [
      {
        id: "ach1",
        code: "first_step",
        title: "First Step",
        description: "Complete first task",
        iconName: "Footprints",
        xpReward: 25,
        threshold: 1,
      },
      {
        id: "ach2",
        code: "tasks_10",
        title: "Ten Down",
        description: "Complete 10 tasks",
        iconName: "CheckCircle2",
        xpReward: 75,
        threshold: 10,
      },
    ];
    const unlocked: UserAchievement[] = [
      {
        id: "ua1",
        userId: "u1",
        achievementId: "ach1",
        unlockedAt: "2026-12-15T10:00:00Z",
      },
    ];

    const evaluated = evaluateAchievementProgress(achievements, unlocked, {
      completedTasksCount: 4,
      currentStreak: 2,
      longestStreak: 2,
      completedGoalsCount: 0,
      roadmapsCount: 1,
    });

    expect(evaluated[0]?.unlocked).toBe(true);
    expect(evaluated[0]?.progressPercent).toBe(100);
    expect(evaluated[1]?.unlocked).toBe(false);
    expect(evaluated[1]?.currentValue).toBe(4);
    expect(evaluated[1]?.progressPercent).toBe(40);
  });
});
