import { unstable_cache } from "next/cache";
import { z } from "zod";
import { modelsFor } from "@/lib/server/ai";
import { buildRound } from "@/lib/server/build-round";
import { AppError } from "@/lib/server/errors";
import { errorResponse, limit, publicError, readBody, sealedField } from "@/lib/server/http";
import { sealVersion, unseal } from "@/lib/server/seal";
import { dayKey, topicOfDay } from "@/lib/daily";
import { TOPICS } from "@/lib/topics";
import type { Round, RoundEvent } from "@/lib/types";

export const maxDuration = 120;

const Count = z.union([z.literal(3), z.literal(6)]).default(6);

const Body = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("notes"),
    notes: z
      .string()
      .trim()
      .min(200, "Paste at least 200 characters of notes.")
      .max(20_000, "Keep your notes under 20,000 characters."),
    count: Count,
  }),
  z.object({ kind: z.literal("topic"), topicId: z.string(), count: Count }),
  z.object({ kind: z.literal("daily") }),
  z.object({ kind: z.literal("rematch"), sealed: z.array(sealedField).min(1).max(6) }),
]);

/** Built once per day and shared, so everyone plays the same level. A new secret needs a new level. */
const dailyRound = (day: string) =>
  unstable_cache(
    () => buildRound({ notes: topicOfDay(day).notes, count: 6 }, () => {}),
    ["daily-round-v3", day, sealVersion()],
    { revalidate: 172_800 },
  )();

type Making = (emit: (event: RoundEvent) => void, signal: AbortSignal) => Promise<Round>;

function prepare(body: z.infer<typeof Body>): Making {
  if (body.kind === "daily")
    return (emit) => {
      emit({ type: "stage", stage: "draft", message: "Opening today's campus" });
      return dailyRound(dayKey());
    };
  const source = sourceOf(body);
  return (emit, signal) => buildRound(source, emit, signal);
}

function sourceOf(body: Exclude<z.infer<typeof Body>, { kind: "daily" }>) {
  if (body.kind === "notes") return { notes: body.notes, count: body.count };
  if (body.kind === "topic") {
    const topic = TOPICS.find((t) => t.id === body.topicId);
    if (!topic) throw new AppError(400, "That topic does not exist.");
    return { notes: topic.notes, count: body.count };
  }
  const previous = body.sealed.map((s) => unseal(s, "question"));
  return { notes: previous.map((p) => `${p.quote}\n${p.idealAnswer}`).join("\n\n"), previous };
}

export async function POST(req: Request) {
  try {
    modelsFor("write");
    limit(req, "round", 30);
    const make = prepare(await readBody(req, Body));
    const encoder = new TextEncoder();
    const stop = new AbortController();
    const signal = AbortSignal.any([req.signal, stop.signal]);

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const emit = (event: RoundEvent) => {
          if (!signal.aborted) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        };
        try {
          emit({ type: "round", round: await make(emit, signal) });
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
