import { z } from "zod";
import { StudentIdSchema } from "./student.schema";
import { ArtifactItemSchema, StudyTaskItemSchema } from "./tool.schema";

export const ScheduleTaskPayloadSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(2).max(500),
  subject: z.string().trim().min(2).max(120),
  dueDate: z.string().datetime({ offset: true }).or(z.string().min(8)),
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]).default("HIGH"),
});

export const ActionPayloadSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("SCHEDULE_REVISION"),
    tasks: z.array(ScheduleTaskPayloadSchema).min(1).max(10),
  }),
  z.object({
    type: z.literal("OPEN_PLUTO_NOTE"),
    artifactId: z.string().trim().min(1).optional(),
    subject: z.string().trim().min(1).optional(),
  }),
  z.object({
    type: z.literal("OPEN_KABIR_PACK"),
    artifactId: z.string().trim().min(1).optional(),
    subject: z.string().trim().min(1).optional(),
  }),
  z.object({
    type: z.literal("START_QUIZ"),
    subject: z.string().trim().min(1),
    module: z.string().trim().min(1),
    questionCount: z.number().int().min(3).max(25).default(10),
  }),
  z.object({
    type: z.literal("ASK_UZI_RULE"),
    university: z.string().trim().min(1),
    topic: z.string().trim().min(1),
    question: z.string().trim().min(3).max(500),
  }),
]);

export const MutateOrRecommendInputSchema = z.object({
  studentId: StudentIdSchema,
  action: ActionPayloadSchema,
});

export const MutateOrRecommendOutputSchema = z.object({
  success: z.boolean(),
  actionType: z.enum([
    "SCHEDULE_REVISION",
    "OPEN_PLUTO_NOTE",
    "OPEN_KABIR_PACK",
    "START_QUIZ",
    "ASK_UZI_RULE",
  ]),
  message: z.string(),
  createdTasks: z.array(StudyTaskItemSchema).optional(),
  artifact: ArtifactItemSchema.optional(),
  destination: z.string().optional(),
  quizSession: z
    .object({
      subject: z.string(),
      module: z.string(),
      questionCount: z.number().int(),
      questions: z.array(
        z.object({
          question: z.string(),
          options: z.array(z.string()),
          answerIndex: z.number().int(),
          explanation: z.string(),
        }),
      ),
    })
    .optional(),
  uziConsultation: z
    .object({
      university: z.string(),
      topic: z.string(),
      guidance: z.string(),
      sourceLabel: z.string(),
      requiresVerification: z.boolean(),
    })
    .optional(),
});

export const TaskStatusUpdateSchema = z.object({
  studentId: StudentIdSchema,
  taskId: z.string().trim().min(1),
  status: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED"]),
});

export type ActionPayload = z.infer<typeof ActionPayloadSchema>;
export type MutateOrRecommendInput = z.infer<typeof MutateOrRecommendInputSchema>;
export type MutateOrRecommendOutput = z.infer<typeof MutateOrRecommendOutputSchema>;
