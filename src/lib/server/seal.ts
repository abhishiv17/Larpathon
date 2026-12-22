import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { AppError } from "./errors.ts";

/*
 * There is no database. The answer key travels through the browser encrypted
 * (AES-256-GCM), so players cannot read it in dev tools or alter it.
 */
export type QuestionKey = {
  kind: "question";
  concept: string;
  prompt: string;
  idealAnswer: string;
  keyPoints: string[];
  quote: string;
  /** A believable wrong explanation, for Kabir. Empty if none passed the checks. */
  bluff: string;
};

export type ClaimKey = { kind: "claim"; truth: string; isBluff: boolean };

export type ProbeKey = Omit<QuestionKey, "kind"> & {
  kind: "probe";
  firstAnswer: string;
  firstVerdict: "right" | "partial";
  probe: string;
};

type Sealed = QuestionKey | ProbeKey | ClaimKey;

function secret(): Buffer {
  const source = process.env.SEAL_SECRET || process.env.ANTHROPIC_API_KEY || process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY;
  if (!source) throw new AppError(503, "No AI key is set up on this server yet.");
  return createHash("sha256").update(`sure:seal:${source}`).digest();
}

/** Changes whenever the secret does, so nothing sealed with an old secret is served from a cache. */
export function sealVersion(): string {
  return createHash("sha256").update("sure:version").update(secret()).digest("hex").slice(0, 12);
}

export function seal(value: Sealed): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secret(), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

export function unseal<K extends Sealed["kind"]>(token: string, kind: K): Extract<Sealed, { kind: K }> {
  const key = secret();
  let value: Sealed;
  try {
    const raw = Buffer.from(token, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key, raw.subarray(0, 12), { authTagLength: 16 });
    decipher.setAuthTag(raw.subarray(12, 28));
    value = JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8"));
  } catch {
    throw new AppError(400, "This round has expired. Start a new one.");
  }
  if (value.kind !== kind) throw new AppError(400, "That question does not match this step.");
  return value as Extract<Sealed, { kind: K }>;
}
