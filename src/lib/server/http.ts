import { z } from "zod";
import { AppError } from "./errors.ts";

const WINDOW_MS = 10 * 60_000;
const hits = new Map<string, number[]>();

/** Per-visitor limit, kept in memory per server instance: a speed bump that protects the AI bill. */
export function limit(req: Request, bucket: string, max: number): void {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > WINDOW_MS) hits.delete(k);
  const key = `${bucket}:${ip}`;
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= max) throw new AppError(429, "Slow down a little. Try again in a few minutes.");
  recent.push(now);
  hits.set(key, recent);
}

export async function readBody<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
  const text = await req.text();
  if (text.length > 100_000) throw new AppError(400, "That is too long.");
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new AppError(400, "That request could not be read.");
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw new AppError(400, parsed.error.issues[0]?.message ?? "That request is not valid.");
  return parsed.data;
}

export function publicError(err: unknown): AppError {
  if (err instanceof AppError) return err;
  console.error(err);
  return new AppError(500, "Something went wrong. Try again.");
}

export function errorResponse(err: unknown): Response {
  const { status, message } = publicError(err);
  return Response.json({ error: message }, { status });
}

export const sealedField = z.string().min(40).max(20_000);
export const answerField = z
  .string()
  .trim()
  .min(1, "Write an answer first.")
  .max(1500, "Keep your answer under 1,500 characters.");
