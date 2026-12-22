/** Picks a model that can answer now, and moves on when one cannot. No network code here, so it is testable. */

export type Provider = "groq" | "gemini" | "claude";
export type Model = { provider: Provider; id: string };

/** What went wrong with one model, and how long to leave it alone. */
export class ModelError extends Error {
  readonly status: number;
  readonly retryAfter: number | null;
  constructor(status: number, message: string, retryAfter: number | null = null) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

/** Moves one provider's models behind the other free ones, but still ahead of Claude. */
export function avoiding(models: Model[], provider: Provider | undefined): Model[] {
  const rank = (m: Model) => (m.provider === "claude" ? 2 : m.provider === provider ? 1 : 0);
  return [...models].sort((a, b) => rank(a) - rank(b));
}

const resting = new Map<string, number>();
/** How often each model answered or failed since this server started. */
export const tally: Record<string, { answered: number; failed: number }> = {};

function restSeconds(err: unknown): number {
  // Too slow to answer: do not make the next player wait for it as well.
  if (err instanceof Error && err.name === "TimeoutError") return 60;
  if (!(err instanceof ModelError)) return 0;
  if (err.status === 429) return Math.min(3600, err.retryAfter ?? 30);
  if ([401, 403, 404].includes(err.status)) return 600; // A bad key or model name will not fix itself.
  return err.status >= 500 ? 6 : 0; // Overloaded. Usually clears in seconds.
}

type Options = { stop?: (err: unknown) => boolean; now?: () => number; sleep?: (ms: number) => Promise<unknown> };

const badKey = (err: unknown) => err instanceof ModelError && [401, 403].includes(err.status);
/** Which failure to report: busy says the most, and a bad key matters only if nothing else went wrong. */
const weight = (err: unknown) => (err instanceof ModelError && err.status === 429 ? 2 : badKey(err) ? 0 : 1);

/** Per-minute limits and overloads clear within seconds, so a short wait beats an error. */
const WORTH_WAITING_MS = 12_000;

export async function firstThatWorks<T>(
  models: Model[],
  run: (model: Model) => Promise<T>,
  options: Options = {},
): Promise<T> {
  const { stop = () => false, now = Date.now, sleep = (ms) => new Promise((done) => setTimeout(done, ms)) } = options;
  try {
    return await tryEach(models, run, stop, now);
  } catch (err) {
    if (stop(err) || !(err instanceof ModelError && (err.status === 429 || err.status >= 500))) throw err;
    const wait = Math.min(...models.map((m) => resting.get(m.id) ?? 0)) - now();
    if (wait > WORTH_WAITING_MS) throw err;
    await sleep(Math.max(0, wait) + 250);
    return tryEach(models, run, stop, now);
  }
}

async function tryEach<T>(
  models: Model[],
  run: (model: Model) => Promise<T>,
  stop: (err: unknown) => boolean,
  now: () => number,
): Promise<T> {
  const wakes = (m: Model) => resting.get(m.id) ?? 0;
  const awake = models.filter((m) => wakes(m) <= now());
  // If every model is resting, try the one that is due back first.
  const order = awake.length ? awake : [...models].sort((a, b) => wakes(a) - wakes(b)).slice(0, 1);
  let failure: unknown;
  for (const model of order) {
    const count = (tally[model.id] ??= { answered: 0, failed: 0 });
    try {
      const value = await run(model);
      count.answered++;
      resting.delete(model.id);
      return value;
    } catch (err) {
      if (stop(err)) throw err;
      if (failure === undefined || weight(err) >= weight(failure)) failure = err;
      count.failed++;
      resting.set(model.id, now() + restSeconds(err) * 1000);
      console.warn(`${model.id} failed, trying the next model:`, err instanceof Error ? err.message.slice(0, 200) : err);
    }
  }
  throw failure;
}
