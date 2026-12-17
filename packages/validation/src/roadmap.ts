import { z } from "zod";
import {
  isoDateSchema,
  learningStyleSchema,
  prioritySchema,
  skillLevelSchema,
  taskDifficultySchema,
} from "./common";

export const generateRoadmapRequestSchema = z.object({
  goalPrompt: z
    .string()
    .trim()
    .min(8, "Describe your goal in at least 8 characters")
    .max(500, "Goal prompt cannot exceed 500 characters"),
  skillLevel: skillLevelSchema.default("beginner"),
  dailyMinutesAvailable: z.number().int().min(15).max(480).default(60),
  targetDate: isoDateSchema.optional(),
  learningStyle: learningStyleSchema.default("mixed"),
  currentExperience: z.string().trim().max(1000).optional(),
});

export const aiGeneratedTaskSchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().min(2).max(1000),
  estimatedMinutes: z.number().int().min(5).max(360),
  priority: prioritySchema,
  difficulty: taskDifficultySchema.default("medium"),
  dayOffset: z.number().int().min(0).max(365),
  subtasks: z.array(z.string().trim().min(2).max(200)).max(6).default([]),
  resources: z.array(z.string().trim().min(1).max(300)).max(6).default([]),
});

export const aiGeneratedMilestoneSchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().min(2).max(1000),
  weekNumber: z.number().int().min(1).max(52),
  completionCriteria: z.string().trim().min(2).max(500),
  tasks: z.array(aiGeneratedTaskSchema).min(1).max(25),
});

export const aiGeneratedPhaseSchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().min(2).max(1000),
  estimatedDays: z.number().int().min(1).max(365),
  learningObjectives: z.array(z.string().trim().min(2).max(300)).min(1).max(10),
  completionCriteria: z.string().trim().min(2).max(500),
  milestones: z.array(aiGeneratedMilestoneSchema).min(1).max(15),
});

export const aiGeneratedRoadmapSchema = z.object({
  goalTitle: z.string().trim().min(3).max(160),
  summary: z.string().trim().min(10).max(1500),
  totalEstimatedDays: z.number().int().min(1).max(730),
  recommendedDailyMinutes: z.number().int().min(15).max(480),
  phases: z.array(aiGeneratedPhaseSchema).min(1).max(12),
});

export const saveRoadmapSchema = z.object({
  targetDate: isoDateSchema.nullable().optional(),
  roadmap: aiGeneratedRoadmapSchema,
});

export type GenerateRoadmapRequest = z.infer<typeof generateRoadmapRequestSchema>;
export type AiGeneratedRoadmapOutput = z.infer<typeof aiGeneratedRoadmapSchema>;
export type SaveRoadmapInput = z.infer<typeof saveRoadmapSchema>;
