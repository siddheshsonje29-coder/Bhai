import { runBhaiOrchestrator } from "@/lib/agent/orchestrator";
import { ChatRequestSchema } from "@/lib/schemas/student.schema";
import type { BhaiStreamEvent } from "@/types/agent";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = ChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Invalid chat request.",
        details: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const emit = (event: BhaiStreamEvent) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        } catch {
          closed = true;
        }
      };

      try {
        await runBhaiOrchestrator(parsed.data, emit);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unexpected orchestration failure.";
        emit({ type: "error", message, recoverable: false });
        emit({ type: "done" });
      } finally {
        if (!closed) {
          closed = true;
          controller.close();
        }
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
      Connection: "keep-alive",
    },
  });
}
