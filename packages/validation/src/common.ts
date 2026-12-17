import { z } from "zod";

export const uuidSchema = z.string().uuid("Invalid identifier format");

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format");

export const prioritySchema = z.enum(["low", "medium", "high", "urgent"]);
export const taskDifficultySchema = z.enum(["easy", "medium", "hard", "expert"]);
export const goalStatusSchema = z.enum(["active", "paused", "completed", "archived"]);
export const taskStatusSchema = z.enum(["todo", "in_progress", "completed", "skipped"]);
export const skillLevelSchema = z.enum(["beginner", "intermediate", "advanced"]);
export const learningStyleSchema = z.enum(["hands_on", "reading", "video", "mixed"]);
export const themePreferenceSchema = z.enum(["system", "light", "dark"]);
