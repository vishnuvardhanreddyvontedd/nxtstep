import { z } from "zod";
import { uuidSchema } from "./common";

export const aiMentorRequestSchema = z.object({
  conversationId: uuidSchema.nullable().optional(),
  goalId: uuidSchema.nullable().optional(),
  message: z
    .string()
    .trim()
    .min(2, "Please enter a question or message")
    .max(2000, "Message cannot exceed 2000 characters"),
});

export const aiMentorResponseSchema = z.object({
  answer: z.string().trim().min(1),
  nextActions: z.array(z.string().trim().min(1).max(300)).max(6).default([]),
  recommendedResources: z.array(z.string().trim().min(1).max(300)).max(6).default([]),
});

export type AiMentorRequest = z.infer<typeof aiMentorRequestSchema>;
export type AiMentorResponseOutput = z.infer<typeof aiMentorResponseSchema>;
