import { describe, expect, it } from "vitest";
import {
  aiGeneratedRoadmapSchema,
  aiMentorRequestSchema,
  aiMentorResponseSchema,
  createGoalSchema,
  createTaskSchema,
  generateRoadmapRequestSchema,
  onboardingSchema,
  registerSchema,
} from "../index";

describe("auth & onboarding schemas", () => {
  it("rejects mismatched passwords on registration", () => {
    const result = registerSchema.safeParse({
      fullName: "Vishnu",
      email: "vishnu@example.com",
      password: "Password123!",
      confirmPassword: "DifferentPassword!",
    });
    expect(result.success).toBe(false);
  });

  it("validates onboarding input", () => {
    const result = onboardingSchema.safeParse({
      fullName: "Vishnu",
      primaryGoal: "Become a job-ready React developer in 90 days",
      skillLevel: "beginner",
      dailyMinutesAvailable: 90,
      targetCompletionDate: "2027-03-17",
      learningStyle: "hands_on",
      currentExperience: "Basic HTML, CSS, and JavaScript fundamentals",
    });
    expect(result.success).toBe(true);
  });
});

describe("goal & task schemas", () => {
  it("applies default priority and difficulty on task creation", () => {
    const parsed = createTaskSchema.parse({
      title: "Build reusable button component",
    });
    expect(parsed.priority).toBe("medium");
    expect(parsed.difficulty).toBe("medium");

    const withDetails = createTaskSchema.parse({
      title: "Implement multi-step OAuth PKCE handler",
      difficulty: "hard",
      subtasks: [
        { id: "st-1", title: "Generate code verifier", completed: false },
        { id: "st-2", title: "Exchange auth code", completed: true },
      ],
    });
    expect(withDetails.difficulty).toBe("hard");
    expect(withDetails.subtasks).toHaveLength(2);
  });

  it("rejects short goal titles", () => {
    const result = createGoalSchema.safeParse({ title: "Hi" });
    expect(result.success).toBe(false);
  });
});

describe("AI roadmap & mentor schemas", () => {
  it("validates a structured AI roadmap", () => {
    const request = generateRoadmapRequestSchema.parse({
      goalPrompt: "Become a job-ready React developer in 90 days",
    });
    expect(request.dailyMinutesAvailable).toBe(60);

    const roadmap = aiGeneratedRoadmapSchema.safeParse({
      goalTitle: "Job-Ready React Developer",
      summary: "A 90-day hands-on path covering TypeScript, React, Next.js, and testing.",
      totalEstimatedDays: 90,
      recommendedDailyMinutes: 90,
      phases: [
        {
          title: "Phase 1: Modern JavaScript & TypeScript",
          description: "Master core ESNext and strict TypeScript patterns.",
          estimatedDays: 21,
          learningObjectives: ["Write strict TypeScript types", "Understand async/await"],
          completionCriteria: "Build a typed CLI utility with unit tests.",
          milestones: [
            {
              title: "TypeScript Fundamentals",
              description: "Interfaces, generics, and type narrowing",
              weekNumber: 1,
              completionCriteria: "Pass all type exercises",
              tasks: [
                {
                  title: "Complete TypeScript strict-mode exercises",
                  description: "Practice union types, narrowing, and generics.",
                  estimatedMinutes: 45,
                  priority: "high",
                  difficulty: "hard",
                  subtasks: ["Set strict: true in tsconfig", "Complete utility-type katas"],
                  dayOffset: 1,
                  resources: ["TypeScript Handbook"],
                },
              ],
            },
          ],
        },
      ],
    });
    expect(roadmap.success).toBe(true);
  });

  it("rejects malformed AI roadmap output with missing phases", () => {
    const result = aiGeneratedRoadmapSchema.safeParse({
      goalTitle: "React Dev",
      summary: "Valid length summary text here.",
      totalEstimatedDays: 30,
      recommendedDailyMinutes: 60,
      phases: [],
    });
    expect(result.success).toBe(false);
  });

  it("validates mentor request and response", () => {
    expect(
      aiMentorRequestSchema.safeParse({ message: "Explain React Server Components" }).success,
    ).toBe(true);
    const reply = aiMentorResponseSchema.parse({
      answer: "React Server Components render on the server without shipping JS to the client.",
      nextActions: ["Create a Server Component page"],
    });
    expect(reply.recommendedResources).toEqual([]);
  });
});
