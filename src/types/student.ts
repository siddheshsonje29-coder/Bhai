export type MaterialType =
  | "BH_NOTES"
  | "PYQ"
  | "VIVA"
  | "QBANK"
  | "LMR"
  | "SOLUTIONS";

export type ArtifactAgent = "PLUTO" | "KABIR" | "LILIC" | "UZI";

export type ArtifactType =
  | "NOTE"
  | "QBANK"
  | "PYQ_PACK"
  | "VIVA_IMP"
  | "FORMULA_LIST"
  | "DOUBT"
  | "RULE_GUIDE";

export type TaskStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED";
export type TaskPriority = "HIGH" | "MEDIUM" | "LOW";

export type WeaknessLevel = "CRITICAL" | "WEAK" | "MODERATE" | "STRONG";

export interface StudentSummary {
  id: string;
  name: string;
  semester: number;
  branch: string;
  university: string;
  avatar: string;
  weeklyReadingHours: number;
  weeklyReadingTarget: number;
  studyStreak: number;
}

export interface MaterialItem {
  id: string;
  type: MaterialType | string;
  title: string;
  totalPages: number;
  readPages: number;
  completionPercent: number;
  remainingPages: number;
}

export interface SubjectProgressSummary {
  subjectId: string;
  subjectName: string;
  code: string;
  overallProgressPercent: number;
  totalPages: number;
  completedPages: number;
  remainingPages: number;
  completedPyqs: number;
  remainingPyqs: number;
  totalPyqs: number;
  vivaCompletionPercent: number;
  qbankCompletionPercent: number;
  bhNotesCompletionPercent: number;
  bhNotesCompletedPages: number;
  bhNotesRemainingPages: number;
  bhNotesTotalPages: number;
  materials: MaterialItem[];
}

export interface ModuleWeaknessItem {
  id: string;
  subjectName: string;
  module: string;
  quizScore: number;
  labScore: number;
  combinedScore: number;
  weaknessLevel: WeaknessLevel;
  suggestedNextStep: string;
}

export interface SubjectWeaknessSummary {
  subjectName: string;
  averageQuizScore: number;
  averageLabScore: number;
  combinedScore: number;
  weaknessLevel: WeaknessLevel;
}

export interface ArtifactItem {
  id: string;
  agent: ArtifactAgent | string;
  type: ArtifactType | string;
  title: string;
  subject: string;
  content: string;
  preview: string;
  createdAt: string;
}

export interface StudyTaskItem {
  id: string;
  title: string;
  description: string;
  subject: string;
  dueDate: string;
  status: TaskStatus | string;
  priority: TaskPriority | string;
  isOverdue: boolean;
  createdAt: string;
}

export interface ExamItem {
  id: string;
  subject: string;
  examDate: string;
  examType: string;
  daysRemaining: number;
}

export interface StudentDashboardPayload {
  student: StudentSummary;
  aggregationMethod: string;
  subjects: SubjectProgressSummary[];
  weakTopics: {
    weaknessFormula: string;
    subjects: SubjectWeaknessSummary[];
    modules: ModuleWeaknessItem[];
    weakestModules: ModuleWeaknessItem[];
    weakestSubjects: SubjectWeaknessSummary[];
    prioritizedRecommendations: string[];
  };
  artifacts: ArtifactItem[];
  studyPlan: {
    todayTasks: StudyTaskItem[];
    upcomingTasks: StudyTaskItem[];
    overdueTasks: StudyTaskItem[];
    completedTasks: StudyTaskItem[];
    allTasks: StudyTaskItem[];
  };
  exams: ExamItem[];
}
