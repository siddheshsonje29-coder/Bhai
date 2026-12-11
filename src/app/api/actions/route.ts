import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import {
  MutateOrRecommendInputSchema,
  TaskStatusUpdateSchema,
} from "@/lib/schemas/action.schema";
import { mapStudyTask } from "@/lib/services/study-plan.service";
import { mutateStudyPlanOrRecommendAction } from "@/lib/tools/actions.tool";
import { readCache } from "@/lib/utils/cache";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = MutateOrRecommendInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid action payload",
          details: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }

    const res = await mutateStudyPlanOrRecommendAction(parsed.data);
    return NextResponse.json(res.data, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to execute action";
    const status = message.includes("not found") || message.includes("No ") ? 404 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const parsed = TaskStatusUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid task update payload",
          details: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }

    const existing = await prisma.studyTask.findFirst({
      where: {
        id: parsed.data.taskId,
        studentId: parsed.data.studentId,
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Study task not found for this student." },
        { status: 404 },
      );
    }

    const updated = await prisma.studyTask.update({
      where: { id: existing.id },
      data: { status: parsed.data.status },
    });

    readCache.invalidateStudent(parsed.data.studentId);

    return NextResponse.json({
      success: true,
      task: mapStudyTask(updated),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update study task";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
