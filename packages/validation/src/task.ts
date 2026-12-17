import { z } from "zod";
import {
  isoDateSchema,
  prioritySchema,
  taskDifficultySchema,
  taskStatusSchema,
  uuidSchema,
} from "./common";

export const taskSubtaskSchema = z.object({
  id: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(200),
  completed: z.boolean(),
});

export const createTaskSchema = z.object({
  goalId: uuidSchema.nullable().optional(),
  milestoneId: uuidSchema.nullable().optional(),
  title: z.string().trim().min(2, "Task title must be at least 2 characters").max(200),
  description: z.string().trim().max(2000).nullable().optional(),
  priority: prioritySchema.default("medium"),
  difficulty: taskDifficultySchema.default("medium"),
  subtasks: z.array(taskSubtaskSchema).max(12).optional(),
  dueDate: isoDateSchema.nullable().optional(),
  estimatedMinutes: z.number().int().min(5).max(480).nullable().optional(),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  status: taskStatusSchema.optional(),
  priority: prioritySchema.optional(),
  difficulty: taskDifficultySchema.optional(),
  subtasks: z.array(taskSubtaskSchema).max(12).optional(),
  dueDate: isoDateSchema.nullable().optional(),
  estimatedMinutes: z.number().int().min(5).max(480).nullable().optional(),
});

export const taskFilterSchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.union([taskStatusSchema, z.literal("all")]).optional(),
  priority: z.union([prioritySchema, z.literal("all")]).optional(),
  goalId: uuidSchema.optional(),
  dueBefore: isoDateSchema.optional(),
  dueAfter: isoDateSchema.optional(),
});

export const rolloverTasksSchema = z.object({
  taskIds: z.array(uuidSchema).min(1, "Select at least one task to roll over").max(100),
  newDueDate: isoDateSchema,
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type TaskFilterInput = z.infer<typeof taskFilterSchema>;
export type RolloverTasksInput = z.infer<typeof rolloverTasksSchema>;
