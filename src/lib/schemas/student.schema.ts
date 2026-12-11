import { z } from "zod";

export const StudentIdSchema = z
  .string()
  .trim()
  .min(1, "studentId is required")
  .max(64, "studentId too long")
  .regex(/^[a-z0-9-]+$/i, "Invalid studentId format");

export const StudentSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  semester: z.number().int().min(1).max(8),
  branch: z.string(),
  university: z.string(),
  avatar: z.string(),
  weeklyReadingHours: z.number().nonnegative(),
  weeklyReadingTarget: z.number().positive(),
  studyStreak: z.number().int().nonnegative(),
});

export const ChatRequestSchema = z.object({
  studentId: StudentIdSchema,
  query: z.string().trim().min(1, "Query cannot be empty").max(2000, "Query too long"),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      }),
    )
    .max(20)
    .optional()
    .default([]),
  simulateFallback: z.boolean().optional().default(false),
});

export type ChatRequestInput = z.infer<typeof ChatRequestSchema>;
