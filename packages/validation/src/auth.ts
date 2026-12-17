import { z } from "zod";
import {
  isoDateSchema,
  learningStyleSchema,
  skillLevelSchema,
  themePreferenceSchema,
} from "./common";

export const emailSchema = z.string().trim().email("Please enter a valid email address").max(254);

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const onboardingSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(100),
  primaryGoal: z.string().trim().min(5, "Describe your primary goal (min 5 characters)").max(300),
  skillLevel: skillLevelSchema,
  dailyMinutesAvailable: z.number().int().min(15, "At least 15 minutes/day").max(720),
  targetCompletionDate: isoDateSchema,
  learningStyle: learningStyleSchema,
  currentExperience: z.string().trim().min(2, "Share a brief note on your background").max(1000),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  primaryGoal: z.string().trim().min(5).max(300).optional(),
  skillLevel: skillLevelSchema.optional(),
  dailyMinutesAvailable: z.number().int().min(15).max(720).optional(),
  targetCompletionDate: isoDateSchema.nullable().optional(),
  learningStyle: learningStyleSchema.optional(),
  currentExperience: z.string().trim().max(1000).nullable().optional(),
});

export const preferencesUpdateSchema = z.object({
  theme: themePreferenceSchema.optional(),
  dailyReminderEnabled: z.boolean().optional(),
  dailyReminderTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must be HH:MM (24h)")
    .nullable()
    .optional(),
  weeklySummaryEnabled: z.boolean().optional(),
  milestoneAlertsEnabled: z.boolean().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type OnboardingFormInput = z.infer<typeof onboardingSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type PreferencesUpdateInput = z.infer<typeof preferencesUpdateSchema>;
