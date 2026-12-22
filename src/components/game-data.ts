import type { ApiError, Round, RoundEvent, RoundRequest } from "@/lib/types";

export const MAX_ANSWER = 1500;
export const MIN_NOTES = 200;
export const MAX_NOTES = 20_000;

export function errorMessage(error: unknown): string {
  return error instanceof Error && error.message ? error.message : "Something went wrong. Try again.";
}

async function send(path: string, body: unknown, signal?: AbortSignal): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch {
    throw new Error("Could not reach the server. Check your connection and try again.");
  }
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as ApiError | null;
    throw new Error(data?.error || "Something went wrong. Try again.");
  }
  return res;
}

export async function post<T>(path: string, body: unknown): Promise<T> {
  return (await send(path, body)).json() as Promise<T>;
}

/** Reads the round as it is built, one JSON event per line. */
export async function buildRound(
  request: RoundRequest,
  onEvent: (event: RoundEvent) => void,
  signal: AbortSignal,
): Promise<Round> {
  const res = await send("/api/round", request, signal);
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    buffer += value ?? "";
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line) continue;
      const event = JSON.parse(line) as RoundEvent;
      if (event.type === "round") return event.round;
      if (event.type === "error") throw new Error(event.message);
      onEvent(event);
    }
    if (done) throw new Error("The connection dropped. Try again.");
  }
}
