import { NextResponse } from "next/server";
import { StudentIdSchema } from "@/lib/schemas/student.schema";
import { getStudentDashboard } from "@/lib/services/student.service";

export async function GET(
  _req: Request,
  context: { params: Promise<{ studentId: string }> },
) {
  try {
    const { studentId } = await context.params;
    const parsed = StudentIdSchema.safeParse(studentId);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid studentId" },
        { status: 400 },
      );
    }

    const dashboard = await getStudentDashboard(parsed.data);
    if (!dashboard) {
      return NextResponse.json(
        { error: `Student "${parsed.data}" not found.` },
        { status: 404 },
      );
    }

    return NextResponse.json(dashboard);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load student dashboard";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
