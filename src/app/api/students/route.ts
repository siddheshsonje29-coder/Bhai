import { NextResponse } from "next/server";
import { getGeminiConfig } from "@/lib/ai/gemini";
import { listStudents } from "@/lib/services/student.service";

export async function GET() {
  try {
    const students = await listStudents();
    const gemini = getGeminiConfig();
    return NextResponse.json({
      students,
      runtime: {
        geminiConfigured: gemini.isConfigured,
        primaryModel: gemini.primaryModel,
        fallbackModel: gemini.fallbackModel,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load students";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
