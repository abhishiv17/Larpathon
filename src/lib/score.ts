import type { Outcome, Stake, Verdict } from "./types.ts";

/**
 * Honest staking is the best strategy. "Fairly sure" beats "guessing" once you
 * are over 67% likely to be right, and "certain" only pays above 80%.
 */
export const PAYOFF: Record<Stake, Record<Verdict, number>> = {
  1: { right: 1, partial: 0, wrong: 0 },
  2: { right: 2, partial: 0, wrong: -2 },
  3: { right: 3, partial: -2, wrong: -6 },
};

export const STAKES: { stake: Stake; label: string }[] = [
  { stake: 1, label: "Guessing" },
  { stake: 2, label: "Fairly sure" },
  { stake: 3, label: "Certain" },
];

export function pointsFor(stake: Stake, verdict: Verdict): number {
  return PAYOFF[stake][verdict];
}

/** How likely to be right each stake claims to be: the middle of its best range. */
const CLAIMED: Record<Stake, number> = { 1: 1 / 3, 2: 0.73, 3: 0.9 };
const PROVEN: Record<Verdict, number> = { right: 1, partial: 0.5, wrong: 0 };

type Scored = Pick<Outcome, "stake" | "verdict" | "points">;

export type Zone = "solid" | "shaky" | "blind";

/** blind = claimed to know it and didn't. */
export function zoneOf(o: Pick<Outcome, "stake" | "verdict">): Zone {
  if (o.verdict === "right" && o.stake >= 2) return "solid";
  if (o.stake === 3 || (o.stake === 2 && o.verdict === "wrong")) return "blind";
  return "shaky";
}

export type Summary = {
  points: number;
  maxPoints: number;
  /** 0-100. Knowledge claimed but not proven; 100 = certain and wrong every time. */
  larp: number;
  claimed: number;
  proven: number;
  title: string;
};

export function summarize(outcomes: Scored[]): Summary {
  const n = outcomes.length;
  if (n === 0) return { points: 0, maxPoints: 0, larp: 0, claimed: 0, proven: 0, title: "No answers yet" };
  let points = 0, over = 0, claimed = 0, proven = 0;
  for (const o of outcomes) {
    points += o.points;
    claimed += CLAIMED[o.stake];
    proven += PROVEN[o.verdict];
    over += Math.max(0, CLAIMED[o.stake] - PROVEN[o.verdict]);
  }
  const larp = Math.round((over / n / CLAIMED[3]) * 100);
  return {
    points,
    maxPoints: n * 3,
    larp,
    claimed: Math.round((claimed / n) * 100),
    proven: Math.round((proven / n) * 100),
    title: larp < 10 ? "The real deal" : larp < 30 ? "Mostly legit" : larp < 60 ? "Method actor" : "Full-time LARPer",
  };
}
