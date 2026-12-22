import { summarize } from "../lib/score.ts";
import type { Outcome } from "../lib/types.ts";
import type { RunResult } from "./ui-types.ts";
import { feelsReady, type World } from "./world.ts";

export function liveScore(w: World, outcomes: Pick<Outcome, "points">[]): number {
  const learned = w.pages.filter((p) => p.state === "learned").length;
  const points = outcomes.reduce((sum, o) => sum + o.points, 0);
  return Math.max(0, learned * 100 + w.banished * 50 + w.kabirWins * 25 + Math.max(0, w.bestWave - 1) * 25 + w.rapidPoints + w.bonus + points * 20);
}

export function finish(w: World, outcomes: Outcome[], exam: Outcome[]): RunResult {
  const actuallyReady = summarize(exam).proven;
  const all = summarize([...outcomes, ...exam]);
  const grade = actuallyReady >= 90 ? "A" : actuallyReady >= 75 ? "B" : actuallyReady >= 50 ? "C" : actuallyReady >= 25 ? "D" : "F";
  return {
    feltReady: feelsReady(w),
    actuallyReady,
    grade,
    larp: all.larp,
    larpTitle: all.title,
    score: liveScore(w, [...outcomes, ...exam]) + actuallyReady * 3,
    learned: w.pages.filter((p) => p.state === "learned").length,
    total: w.pages.length,
    banished: w.banished,
    outcomes,
    exam,
  };
}
