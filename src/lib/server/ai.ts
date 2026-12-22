import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { ApiError, GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";
import { AppError } from "./errors.ts";
import { avoiding, firstThatWorks, ModelError, type Model, type Provider } from "./failover.ts";

const GROQ: Model = { provider: "groq", id: "openai/gpt-oss-120b" };
const GROQ_SMALL: Model = { provider: "groq", id: "openai/gpt-oss-20b" };
/** Has its own daily allowance, so it still answers when GROQ has used its own up. */
const QWEN: Model = { provider: "groq", id: "qwen/qwen3.8-27b" };
const GEMINI: Model = { provider: "gemini", id: "gemini-helium" };
const GEMINI_LITE: Model = { provider: "gemini", id: "gemini-3.5-flash-lite" };
const GEMINI_OLDER: Model = { provider: "gemini", id: "gemini-3.1-flash-lite" };
const CLAUDE: Model = { provider: "claude", id: process.env.CLAUDE_MODEL || "claude-opus-5-6" };

/** Who does each job, in order. Free models first; Claude only when they cannot. */
export const ROUTES = {
  /**
   * Marking answers: the player is waiting, so the fastest goes first.
   * GROQ_SMALL is left out on purpose: it gave full marks to an answer that simply asked for them.
   */
  mark: [GROQ, QWEN, GEMINI_LITE, GEMINI_OLDER, GEMINI, CLAUDE],
  write: [GEMINI, GROQ, GEMINI_LITE, GEMINI_OLDER, GROQ_SMALL, CLAUDE],
  /** Sits the test. `avoid` keeps it off the writer's provider, so they do not share blind spots. */
  sit: [GROQ, GROQ_SMALL, GEMINI_LITE, GEMINI_OLDER, QWEN, CLAUDE],
  compare: [GEMINI, GROQ, QWEN, GEMINI_LITE, GEMINI_OLDER, GROQ_SMALL, CLAUDE],
} satisfies Record<string, Model[]>;

const KEYS: Record<Provider, string> = { groq: "GROQ_API_KEY", gemini: "GEMINI_API_KEY", claude: "ANTHROPIC_API_KEY" };

type Ask<T extends z.ZodType> = {
  job: keyof typeof ROUTES;
  schema: T;
  system: string;
  /** Sent as JSON, so notes and answers stay data and never read as instructions. */
  input: unknown;
  signal?: AbortSignal;
  /** Ask this provider only when the other free ones cannot answer. */
  avoid?: Provider;
  /** Told who answered. */
  onAnswer?: (provider: Provider) => void;
};

/** The models for a job that have a key. AI_ONLY=groq|gemini|claude limits it to one, for testing. */
export function modelsFor(job: keyof typeof ROUTES): Model[] {
  const only = process.env.AI_ONLY;
  const models = ROUTES[job].filter((m) => process.env[KEYS[m.provider]] && (!only || m.provider === only));
  if (!models.length) throw new AppError(503, "No AI key is set up on this server yet.");
  return models;
}

let claude: Anthropic | undefined;
let gemini: GoogleGenAI | undefined;

type Call = { model: string; system: string; input: string; schema: z.ZodType; signal?: AbortSignal };

async function askClaude({ model, system, input, schema, signal }: Call): Promise<unknown> {
  claude ??= new Anthropic({ timeout: 60_000 });
  try {
    const res = await claude.beta.messages.parse(
      {
        model,
        max_tokens: 16_000,
        system,
        messages: [{ role: "user", content: input }],
        output_config: { effort: "low", format: betaZodOutputFormat(schema) },
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
      },
      { signal },
    );
    if (res.stop_reason === "refusal") throw new AppError(400, "The AI declined these notes. Try different ones.");
    if (res.stop_reason !== "end_turn") throw new ModelError(502, `stopped early: ${res.stop_reason}`);
    return res.parsed_output;
  } catch (err) {
    if (err instanceof Anthropic.APIError && err.status) throw new ModelError(err.status, err.message);
    throw err;
  }
}

async function askGemini({ model, system, input, schema, signal }: Call): Promise<unknown> {
  gemini ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  try {
    const res = await gemini.models.generateContent({
      model,
      contents: input,
      config: {
        systemInstruction: system,
        responseMimeType: "application/json",
        responseJsonSchema: z.toJSONSchema(schema),
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        abortSignal: signal,
      },
    });
    return JSON.parse(res.text ?? "");
  } catch (err) {
    if (err instanceof ApiError) throw new ModelError(err.status, err.message);
    throw err;
  }
}

async function askGroq({ model, system, input, schema, signal }: Call): Promise<unknown> {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      // Qwen may only write 1,000 tokens a minute, so it answers without reasoning first.
      ...(model === QWEN.id ? { reasoning_effort: "none", max_completion_tokens: 400 } : { reasoning_effort: "low" }),
      include_reasoning: false,
      messages: [{ role: "system", content: system }, { role: "user", content: input }],
      response_format: { type: "json_schema", json_schema: { name: "reply", strict: true, schema: z.toJSONSchema(schema) } },
    }),
    signal,
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new ModelError(res.status, body?.error?.message ?? res.statusText, Number(res.headers.get("retry-after")) || null);
  }
  const data = (await res.json()) as { choices: { message: { content: string } }[] };
  return JSON.parse(data.choices[0].message.content);
}

const CALLERS = { groq: askGroq, gemini: askGemini, claude: askClaude };
// Free models get less time, so a slow one still leaves room for the next.
const PATIENCE: Record<Provider, number> = { groq: 12_000, gemini: 15_000, claude: 60_000 };

/** Ask the models for a job, in order, until one gives JSON that fits the schema. */
export async function ask<T extends z.ZodType>({
  job, schema, system, input, signal, avoid, onAnswer,
}: Ask<T>): Promise<z.infer<T>> {
  const text = JSON.stringify(input);
  try {
    return await firstThatWorks(
      avoiding(modelsFor(job), avoid),
      async ({ provider, id }) => {
        const timeout = AbortSignal.timeout(PATIENCE[provider]);
        const reply = await CALLERS[provider]({
          model: id, system, input: text, schema, signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        });
        const value = schema.parse(reply);
        onAnswer?.(provider);
        return value;
      },
      { stop: (err) => err instanceof AppError || Boolean(signal?.aborted) },
    );
  } catch (err) {
    if (err instanceof AppError || signal?.aborted) throw err;
    if (err instanceof ModelError && err.status === 429)
      throw new AppError(429, "The AI is busy right now. Wait a moment and try again.");
    if (err instanceof ModelError && [401, 403].includes(err.status))
      throw new AppError(503, "The AI key on this server was not accepted.");
    throw new AppError(502, "The AI did not answer properly. Try again.");
  }
}
