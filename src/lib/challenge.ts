/** A link that dares a friend to beat your score on today's Daily Campus. The link holds everything, so nothing is stored. */

/** "over" means the link is from another day, so its level is gone. */
export type Challenge = { score: number } | "over";

type Params = { [key: string]: string | string[] | undefined };

export function challengePath(day: string, score: number): string {
  return `/play?${new URLSearchParams({ mode: "daily", day, beat: String(score) })}`;
}

export function readChallenge({ day, beat }: Params, today: string): Challenge | null {
  if (typeof beat !== "string" || !/^\d{1,5}$/.test(beat)) return null;
  return day === today ? { score: Number(beat) } : "over";
}

export function versus(mine: number, theirs: number): string {
  if (mine > theirs) return `You beat your friend's ${theirs} by ${mine - theirs}.`;
  if (mine === theirs) return `Dead even with your friend, on ${theirs}.`;
  return `Your friend's ${theirs} still stands. You were ${theirs - mine} short.`;
}
