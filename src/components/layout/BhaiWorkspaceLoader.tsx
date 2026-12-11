import { connection } from "next/server";
import { getGeminiConfig } from "@/lib/ai/gemini";
import { getStudentDashboard, listStudents } from "@/lib/services/student.service";
import { DashboardShell } from "./DashboardShell";

export async function BhaiWorkspaceLoader() {
  await connection();
  const students = await listStudents();
  const defaultStudent =
    students.find((s) => s.id === "rohan-sharma") ?? students[0] ?? null;
  const initialDashboard = defaultStudent
    ? await getStudentDashboard(defaultStudent.id)
    : null;
  const gemini = getGeminiConfig();

  return (
    <DashboardShell
      initialStudents={students}
      initialDashboard={initialDashboard}
      initialRuntime={{
        geminiConfigured: gemini.isConfigured,
        primaryModel: gemini.primaryModel,
        fallbackModel: gemini.fallbackModel,
      }}
    />
  );
}
