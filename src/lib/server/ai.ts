import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { ApiError, GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { AppError } from "./errors.ts";

type Ask<T extends z.ZodType> = {
  schema: T;
  system: string;
  /** Sent as JSON, so notes and answers stay data and never read as instructions. */
  input: unknown;
  signal?: AbortSignal;
};

export function provider(): "claude" | "gemini" {
  const wanted = process.env.AI_PROVIDER;
  if (wanted !== "gemini" && process.env.ANTHROPIC_API_KEY) return "claude";
  if (wanted !== "claude" && process.env.GEMINI_API_KEY) return "gemini";
  throw new AppError(503, "No AI key is set up on this server yet.");
}

export function modelName(): string {
  return provider() === "claude"
    ? process.env.CLAUDE_MODEL || "claude-opus-5-6"
    : process.env.GEMINI_MODEL || "gemini-flash-latest";
}

let claude: Anthropic | undefined;
let gemini: GoogleGenAI | undefined;

async function askClaude<T extends z.ZodType>({ schema, system, input, signal }: Ask<T>): Promise<unknown> {
  claude ??= new Anthropic({ timeout: 60_000 });
  const res = await claude.beta.messages.parse(
    {
      model: modelName(),
      max_tokens: 16_000,
      system,
      messages: [{ role: "user", content: JSON.stringify(input) }],
      output_config: { effort: "low", format: betaZodOutputFormat(schema) },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    },
    { signal },
  );
  if (res.stop_reason === "refusal") throw new AppError(400, "The AI declined these notes. Try different ones.");
  if (res.stop_reason !== "end_turn") throw new AppError(502, "The AI stopped early. Try again.");
  return res.parsed_output;
}

async function askGemini<T extends z.ZodType>({ schema, system, input, signal }: Ask<T>): Promise<unknown> {
  gemini ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const res = await gemini.models.generateContent({
    model: modelName(),
    contents: JSON.stringify(input),
    config: {
      systemInstruction: system,
      responseMimeType: "application/json",
      responseJsonSchema: z.toJSONSchema(schema),
      httpOptions: { timeout: 60_000 },
      abortSignal: signal,
    },
  });
  return JSON.parse(res.text ?? "");
}

/** Ask the configured model for JSON and check it against the schema. */
export async function ask<T extends z.ZodType>(req: Ask<T>): Promise<z.infer<T>> {
  const run = provider() === "claude" ? askClaude : askGemini;
  try {
    return req.schema.parse(await run(req));
  } catch (err) {
    if (err instanceof AppError || req.signal?.aborted) throw err;
    console.error("AI call failed:", err instanceof Error ? err.message : err);
    if (err instanceof Anthropic.RateLimitError || (err instanceof ApiError && err.status === 429))
      throw new AppError(429, "The AI is busy right now. Wait a moment and try again.");
    if (err instanceof Anthropic.AuthenticationError || (err instanceof ApiError && [401, 403].includes(err.status)))
      throw new AppError(503, "The AI key on this server was not accepted.");
    throw new AppError(502, "The AI did not answer properly. Try again.");
  }
}
