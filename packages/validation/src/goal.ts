import { z } from "zod";
import { goalStatusSchema, isoDateSchema } from "./common";

export const createGoalSchema = z.object({
  title: z.string().trim().min(3, "Goal title must be at least 3 characters").max(160),
  description: z.string().trim().max(2000).nullable().optional(),
  targetDate: isoDateSchema.nullable().optional(),
});

export const updateGoalSchema = z.object({
  title: z.string().trim().min(3).max(160).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  targetDate: isoDateSchema.nullable().optional(),
  status: goalStatusSchema.optional(),
});

export type CreateGoalInput = z.infer<typeof createGoalSchema>;
export type UpdateGoalInput = z.infer<typeof updateGoalSchema>;
