import { z } from "zod";
import { provider } from "@/lib/server/ai";
import { buildRound } from "@/lib/server/build-round";
import { AppError } from "@/lib/server/errors";
import { errorResponse, limit, publicError, readBody, sealedField } from "@/lib/server/http";
import { unseal } from "@/lib/server/seal";
import { TOPICS } from "@/lib/topics";
import type { RoundEvent } from "@/lib/types";

export const maxDuration = 120;

const Body = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("notes"),
    notes: z
      .string()
      .trim()
      .min(200, "Paste at least 200 characters of notes.")
      .max(20_000, "Keep your notes under 20,000 characters."),
  }),
  z.object({ kind: z.literal("topic"), topicId: z.string() }),
  z.object({ kind: z.literal("rematch"), sealed: z.array(sealedField).min(1).max(6) }),
]);

function sourceOf(body: z.infer<typeof Body>) {
  if (body.kind === "notes") return { notes: body.notes };
  if (body.kind === "topic") {
    const topic = TOPICS.find((t) => t.id === body.topicId);
    if (!topic) throw new AppError(400, "That topic does not exist.");
    return { notes: topic.notes };
  }
  const previous = body.sealed.map((s) => unseal(s, "question"));
  return { notes: previous.map((p) => `${p.quote}\n${p.idealAnswer}`).join("\n\n"), previous };
}

export async function POST(req: Request) {
  try {
    provider();
    limit(req, "round", 12);
    const source = sourceOf(await readBody(req, Body));
    const encoder = new TextEncoder();
    const stop = new AbortController();
    const signal = AbortSignal.any([req.signal, stop.signal]);

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const emit = (event: RoundEvent) => {
          if (!signal.aborted) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        };
        try {
          emit({ type: "round", round: await buildRound(source, emit, signal) });
        } catch (err) {
          if (!signal.aborted) emit({ type: "error", message: publicError(err).message });
        }
        if (!signal.aborted) controller.close();
      },
      cancel: () => stop.abort(),
    });
    return new Response(stream, {
      headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
