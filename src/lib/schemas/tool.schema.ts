import { z } from "zod";
import { StudentIdSchema, StudentSummarySchema } from "./student.schema";

export const MaterialItemSchema = z.object({
  id: z.string(),
  type: z.string(),
  title: z.string(),
  totalPages: z.number().int().nonnegative(),
  readPages: z.number().int().nonnegative(),
  completionPercent: z.number().min(0).max(100),
  remainingPages: z.number().int().nonnegative(),
});

export const SubjectProgressSummarySchema = z.object({
  subjectId: z.string(),
  subjectName: z.string(),
  code: z.string(),
  overallProgressPercent: z.number().min(0).max(100),
  totalPages: z.number().int().nonnegative(),
  completedPages: z.number().int().nonnegative(),
  remainingPages: z.number().int().nonnegative(),
  completedPyqs: z.number().int().nonnegative(),
  remainingPyqs: z.number().int().nonnegative(),
  totalPyqs: z.number().int().nonnegative(),
  vivaCompletionPercent: z.number().min(0).max(100),
  qbankCompletionPercent: z.number().min(0).max(100),
  bhNotesCompletionPercent: z.number().min(0).max(100),
  bhNotesCompletedPages: z.number().int().nonnegative(),
  bhNotesRemainingPages: z.number().int().nonnegative(),
  bhNotesTotalPages: z.number().int().nonnegative(),
  materials: z.array(MaterialItemSchema),
});

// TOOL 1: get_student_progress
export const GetStudentProgressInputSchema = z.object({
  studentId: StudentIdSchema,
  subject: z.string().trim().min(1).max(120).optional(),
});

export const GetStudentProgressOutputSchema = z.object({
  student: StudentSummarySchema,
  aggregationMethod: z.string(),
  subjects: z.array(SubjectProgressSummarySchema),
});

// TOOL 2: get_weak_topics
export const GetWeakTopicsInputSchema = z.object({
  studentId: StudentIdSchema,
  subject: z.string().trim().min(1).max(120).optional(),
});

export const WeaknessLevelSchema = z.enum(["CRITICAL", "WEAK", "MODERATE", "STRONG"]);

export const ModuleWeaknessItemSchema = z.object({
  id: z.string(),
  subjectName: z.string(),
  module: z.string(),
  quizScore: z.number().min(0).max(100),
  labScore: z.number().min(0).max(100),
  combinedScore: z.number().min(0).max(100),
  weaknessLevel: WeaknessLevelSchema,
  suggestedNextStep: z.string(),
});

export const SubjectWeaknessSummarySchema = z.object({
  subjectName: z.string(),
  averageQuizScore: z.number().min(0).max(100),
  averageLabScore: z.number().min(0).max(100),
  combinedScore: z.number().min(0).max(100),
  weaknessLevel: WeaknessLevelSchema,
});

export const GetWeakTopicsOutputSchema = z.object({
  weaknessFormula: z.string(),
  subjects: z.array(SubjectWeaknessSummarySchema),
  modules: z.array(ModuleWeaknessItemSchema),
  weakestModules: z.array(ModuleWeaknessItemSchema),
  weakestSubjects: z.array(SubjectWeaknessSummarySchema),
  prioritizedRecommendations: z.array(z.string()),
});

// TOOL 3: get_agent_artifacts
export const GetAgentArtifactsInputSchema = z.object({
  studentId: StudentIdSchema,
  subject: z.string().trim().min(1).max(120).optional(),
  agent: z.enum(["PLUTO", "KABIR", "LILIC", "UZI"]).optional(),
});

export const ArtifactItemSchema = z.object({
  id: z.string(),
  agent: z.string(),
  type: z.string(),
  title: z.string(),
  subject: z.string(),
  content: z.string(),
  preview: z.string(),
  createdAt: z.string(),
});

export const GetAgentArtifactsOutputSchema = z.object({
  totalCount: z.number().int().nonnegative(),
  groupedCounts: z.object({
    plutoNotes: z.number().int().nonnegative(),
    kabirPacks: z.number().int().nonnegative(),
    lilicDoubts: z.number().int().nonnegative(),
    uziRules: z.number().int().nonnegative(),
  }),
  artifacts: z.array(ArtifactItemSchema),
});

// TOOL 4: get_study_plan
export const GetStudyPlanInputSchema = z.object({
  studentId: StudentIdSchema,
  range: z.enum(["today", "3days", "week"]).default("3days"),
});

export const StudyTaskItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  subject: z.string(),
  dueDate: z.string(),
  status: z.string(),
  priority: z.string(),
  isOverdue: z.boolean(),
  createdAt: z.string(),
});

export const ExamItemSchema = z.object({
  id: z.string(),
  subject: z.string(),
  examDate: z.string(),
  examType: z.string(),
  daysRemaining: z.number().int(),
});

export const GetStudyPlanOutputSchema = z.object({
  range: z.enum(["today", "3days", "week"]),
  windowStart: z.string(),
  windowEnd: z.string(),
  todayTasks: z.array(StudyTaskItemSchema),
  upcomingTasks: z.array(StudyTaskItemSchema),
  overdueTasks: z.array(StudyTaskItemSchema),
  completedTasks: z.array(StudyTaskItemSchema),
  allTasks: z.array(StudyTaskItemSchema),
  upcomingExams: z.array(ExamItemSchema),
  studyOpportunities: z.array(z.string()),
});

export type GetStudentProgressInput = z.infer<typeof GetStudentProgressInputSchema>;
export type GetStudentProgressOutput = z.infer<typeof GetStudentProgressOutputSchema>;
export type GetWeakTopicsInput = z.infer<typeof GetWeakTopicsInputSchema>;
export type GetWeakTopicsOutput = z.infer<typeof GetWeakTopicsOutputSchema>;
export type GetAgentArtifactsInput = z.infer<typeof GetAgentArtifactsInputSchema>;
export type GetAgentArtifactsOutput = z.infer<typeof GetAgentArtifactsOutputSchema>;
export type GetStudyPlanInput = z.infer<typeof GetStudyPlanInputSchema>;
export type GetStudyPlanOutput = z.infer<typeof GetStudyPlanOutputSchema>;
