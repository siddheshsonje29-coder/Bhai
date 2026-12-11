import { prisma } from "@/lib/db/prisma";
import {
  GetAgentArtifactsInputSchema,
  GetAgentArtifactsOutputSchema,
  type GetAgentArtifactsInput,
  type GetAgentArtifactsOutput,
} from "@/lib/schemas/tool.schema";
import { matchesSubjectFilter } from "@/lib/tools/progress.tool";
import { sanitizeAcademicContent } from "@/lib/utils";
import { readCache } from "@/lib/utils/cache";

export async function getAgentArtifacts(
  rawInput: GetAgentArtifactsInput,
  options?: { bypassCache?: boolean },
): Promise<{ data: GetAgentArtifactsOutput; cacheHit: boolean; latencyMs: number }> {
  const startedAt = performance.now();
  const input = GetAgentArtifactsInputSchema.parse(rawInput);

  const cacheKey = `${input.studentId}:artifacts:${input.subject?.toLowerCase() ?? "all"}:${input.agent ?? "all"}`;
  if (!options?.bypassCache) {
    const cached = readCache.get<GetAgentArtifactsOutput>(cacheKey);
    if (cached.hit) {
      return {
        data: cached.value,
        cacheHit: true,
        latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
      };
    }
  }

  const student = await prisma.student.findUnique({
    where: { id: input.studentId },
    select: { id: true },
  });
  if (!student) {
    throw new Error(`Student with id "${input.studentId}" was not found.`);
  }

  const rows = await prisma.agentArtifact.findMany({
    where: {
      studentId: input.studentId,
      ...(input.agent ? { agent: input.agent } : {}),
    },
    orderBy: { createdAt: "desc" },
  });

  const filtered = rows.filter((row) => matchesSubjectFilter(row.subject, input.subject));

  const artifacts = filtered.map((row) => {
    const cleanContent = sanitizeAcademicContent(row.content);
    const preview =
      cleanContent.length > 160 ? `${cleanContent.slice(0, 157).trim()}...` : cleanContent;

    return {
      id: row.id,
      agent: row.agent,
      type: row.type,
      title: sanitizeAcademicContent(row.title),
      subject: row.subject,
      content: cleanContent,
      preview,
      createdAt: row.createdAt.toISOString(),
    };
  });

  const payload: GetAgentArtifactsOutput = {
    totalCount: artifacts.length,
    groupedCounts: {
      plutoNotes: artifacts.filter((a) => a.agent === "PLUTO").length,
      kabirPacks: artifacts.filter((a) => a.agent === "KABIR").length,
      lilicDoubts: artifacts.filter((a) => a.agent === "LILIC").length,
      uziRules: artifacts.filter((a) => a.agent === "UZI").length,
    },
    artifacts,
  };

  const validated = GetAgentArtifactsOutputSchema.parse(payload);
  readCache.set(cacheKey, validated);

  return {
    data: validated,
    cacheHit: false,
    latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
  };
}
