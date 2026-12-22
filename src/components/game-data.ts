import { z } from "zod";
import type {
  AnswerResponse, Outcome, PipelineStats, ProbeResponse, Question, Round,
  RoundEvent, RoundRequest,
} from "@/lib/types";

export const MIN_NOTES = 200;
export const MAX_NOTES = 20_000;
export const MAX_ANSWER = 1_500;
export const STORAGE_KEY = "sure.game.v1";

const nonempty = z.string().min(1);
const answerDraft = z.string().max(MAX_ANSWER);
const count = z.number().int().nonnegative();
const stake = z.union([z.literal(1), z.literal(2), z.literal(3)]);
const verdict = z.enum(["right", "partial", "wrong"]);
const question = z.object({ id: nonempty, concept: nonempty, prompt: nonempty, sealed: nonempty }) satisfies z.ZodType<Question>;
const stats = z.object({ drafted: count, quoteRejected: count, blindRejected: count, kept: count }) satisfies z.ZodType<PipelineStats>;
const round = z.object({ title: nonempty, questions: z.array(question), stats }) satisfies z.ZodType<Round>;
const probe = z.object({ prompt: nonempty, sealed: nonempty });
const judgment = {
  verdict,
  points: z.number().int(),
  feedback: z.string(),
  reveal: z.object({ idealAnswer: z.string(), quote: z.string() }),
};
const outcome = z.object({
  ...judgment,
  question,
  stake,
  answer: answerDraft.min(1),
  probe: z.object({ prompt: nonempty, answer: answerDraft.min(1), held: z.boolean() }).optional(),
}) satisfies z.ZodType<Outcome>;

export const answerResponse = z.discriminatedUnion("status", [
  z.object({ status: z.literal("final"), ...judgment }),
  z.object({ status: z.literal("probe"), feedback: z.string(), probe }),
]) satisfies z.ZodType<AnswerResponse>;

export const probeResponse = z.object({
  status: z.literal("final"), held: z.boolean(), ...judgment,
}) satisfies z.ZodType<ProbeResponse>;

const roundEvent = z.discriminatedUnion("type", [
  z.object({ type: z.literal("stage"), stage: z.enum(["draft", "quote", "blind"]), message: z.string() }),
  z.object({ type: z.literal("stats"), stats }),
  z.object({ type: z.literal("round"), round }),
  z.object({ type: z.literal("error"), message: nonempty }),
]) satisfies z.ZodType<RoundEvent>;

const roundRequest = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("topic"), topicId: nonempty }),
  z.object({ kind: z.literal("notes"), notes: z.string().min(MIN_NOTES).max(MAX_NOTES) }),
  z.object({ kind: z.literal("rematch"), sealed: z.array(nonempty).min(1) }),
]) satisfies z.ZodType<RoundRequest>;

const play = z.object({
  round,
  outcomes: z.array(outcome),
  turn: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("question"), draft: answerDraft }),
    z.object({ kind: z.literal("probe"), firstAnswer: answerDraft.min(1), probe, draft: answerDraft }),
    z.object({ kind: z.literal("verdict") }),
    z.object({ kind: z.literal("result") }),
  ]),
}).refine(({ round, outcomes, turn }) => {
  const total = round.questions.length;
  const answered = outcomes.length;
  if (!total || answered > total) return false;
  if (!outcomes.every(({ question }, i) => {
    const original = round.questions[i];
    return question.id === original.id && question.sealed === original.sealed &&
      question.prompt === original.prompt && question.concept === original.concept;
  })) return false;
  if (turn.kind === "verdict") return answered > 0;
  if (turn.kind === "result") return answered === total;
  return answered < total;
});

const savedGame = z.object({
  notes: z.string().max(MAX_NOTES),
  pending: roundRequest.nullable(),
  play: play.nullable(),
});

export type GameState = z.infer<typeof savedGame>;
export type Play = z.infer<typeof play>;
export const initialGame: GameState = { notes: "", pending: null, play: null };

export function restoreGame(raw: string | null): GameState {
  if (raw === null) return initialGame;
  try {
    const value: unknown = JSON.parse(raw);
    const parsed = savedGame.safeParse(value);
    return parsed.success ? parsed.data : initialGame;
  } catch {
    return initialGame;
  }
}

const apiError = z.object({ error: nonempty });

async function post(path: string, body: object, timeout: number) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  });
  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null);
    const parsed = apiError.safeParse(payload);
    throw new Error(parsed.success ? parsed.data.error : "The server couldn’t finish that request. Try again.");
  }
  return response;
}

export async function sendAnswer<T>(path: "/api/answer" | "/api/probe", body: object, schema: z.ZodType<T>) {
  const response = await post(path, body, 60_000);
  const payload: unknown = await response.json().catch(() => null);
  const parsed = schema.safeParse(payload);
  if (!parsed.success) throw new Error("The verdict didn’t come through. Try again.");
  return parsed.data;
}

export async function buildRound(request: RoundRequest, onEvent: (event: RoundEvent) => void): Promise<Round> {
  const response = await post("/api/round", request, 90_000);
  if (!response.body) throw new Error("The round didn’t come through. Try again.");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      const lines = (pending + (value ?? "")).split("\n");
      pending = lines.pop() ?? "";
      if (done) lines.push(pending);

      for (const line of lines) {
        if (!line.trim()) continue;
        let event: RoundEvent;
        try {
          event = roundEvent.parse(JSON.parse(line));
        } catch {
          throw new Error("The round stream sent an unreadable update. Try again.");
        }
        if (event.type === "error") throw new Error(event.message);
        if (event.type === "round") {
          if (!event.round.questions.length) {
            onEvent({ type: "stats", stats: event.round.stats });
            throw new Error("No questions passed the checks. Retry or try a different set of notes.");
          }
          return event.round;
        }
        onEvent(event);
      }
      if (done) throw new Error("The stream ended before the round was ready. Try again.");
    }
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export function errorMessage(error: unknown) {
  if (error instanceof DOMException && error.name === "TimeoutError") return "That took too long. Try again.";
  if (error instanceof TypeError) return "Couldn’t reach the server. Check your connection and try again.";
  return error instanceof Error ? error.message : "Something went wrong. Try again.";
}

