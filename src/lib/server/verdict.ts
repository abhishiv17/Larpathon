import type { Verdict } from "../types.ts";

/** The AI reports evidence point by point; this rule, not the AI, decides the verdict. */
export function decideVerdict(met: boolean[], contradicts: boolean): Verdict {
  const hits = met.filter(Boolean).length;
  if (hits === 0) return "wrong";
  if (contradicts) return hits * 2 >= met.length ? "partial" : "wrong";
  return hits === met.length ? "right" : "partial";
}

/** The second marker can only help: a mark both agree is wrong stays wrong. */
export function kinder(a: Verdict, b: Verdict): Verdict {
  const rank = { wrong: 0, partial: 1, right: 2 };
  return rank[b] > rank[a] ? b : a;
}

/** Holding up under questioning earns the full answer; cracking costs one step. */
export function afterProbe(first: "right" | "partial", held: boolean): Verdict {
  if (held) return "right";
  return first === "right" ? "partial" : "wrong";
}
