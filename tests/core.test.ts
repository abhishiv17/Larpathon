import assert from "node:assert/strict";
import { test } from "node:test";
import { PAYOFF, summarize, zoneOf } from "../src/lib/score.ts";
import { quoteIsReal } from "../src/lib/server/quote.ts";
import { seal, sealVersion, unseal, type QuestionKey } from "../src/lib/server/seal.ts";
import { afterProbe, decideVerdict } from "../src/lib/server/verdict.ts";
import type { Stake } from "../src/lib/types.ts";

process.env.SEAL_SECRET = "test-only";
const key: QuestionKey = { kind: "question", concept: "c", prompt: "p", idealAnswer: "secret answer", keyPoints: ["k"], quote: "q", bluff: "" };

test("honest staking is the best strategy", () => {
  const best = (p: number) =>
    ([1, 2, 3] as Stake[]).reduce((a, b) => {
      const ev = (s: Stake) => p * PAYOFF[s].right + (1 - p) * PAYOFF[s].wrong;
      return ev(b) > ev(a) ? b : a;
    });
  assert.equal(best(0.3), 1);
  assert.equal(best(0.6), 1);
  assert.equal(best(0.72), 2);
  assert.equal(best(0.79), 2);
  assert.equal(best(0.85), 3);
});

test("LARP score runs from 0 to 100", () => {
  const all = (stake: Stake, verdict: "right" | "wrong") =>
    summarize([1, 2, 3].map(() => ({ stake, verdict, points: PAYOFF[stake][verdict] })));
  assert.equal(all(3, "right").larp, 0);
  assert.equal(all(3, "wrong").larp, 100);
  assert.ok(all(1, "wrong").larp < all(2, "wrong").larp);
  assert.equal(summarize([]).larp, 0);
});

test("blind spots are claims that failed", () => {
  assert.equal(zoneOf({ stake: 3, verdict: "wrong" }), "blind");
  assert.equal(zoneOf({ stake: 3, verdict: "partial" }), "blind");
  assert.equal(zoneOf({ stake: 1, verdict: "wrong" }), "shaky");
  assert.equal(zoneOf({ stake: 1, verdict: "right" }), "shaky");
  assert.equal(zoneOf({ stake: 2, verdict: "right" }), "solid");
});

test("quotes must be in the notes", () => {
  const notes = "Water is split to replace\n the lost electrons \u2013 the plant\u2019s oxygen comes from here.";
  assert.ok(quoteIsReal("water is split to replace the lost electrons - the plant's oxygen", notes));
  assert.ok(!quoteIsReal("Water is split to release the lost electrons", notes));
  assert.ok(!quoteIsReal("Water", notes));
});

test("code decides the verdict from the evidence", () => {
  assert.equal(decideVerdict([true, true], false), "right");
  assert.equal(decideVerdict([true, false], false), "partial");
  assert.equal(decideVerdict([true, true], true), "partial");
  assert.equal(decideVerdict([true, false, false], true), "wrong");
  assert.equal(decideVerdict([false], false), "wrong");
  assert.equal(decideVerdict([], false), "wrong");
  assert.equal(afterProbe("right", false), "partial");
  assert.equal(afterProbe("partial", false), "wrong");
  assert.equal(afterProbe("partial", true), "right");
});

test("sealed keys hide the answer and reject tampering", () => {
  const token = seal(key);
  assert.deepEqual(unseal(token, "question"), key);
  assert.ok(!Buffer.from(token, "base64url").toString("utf8").includes("secret"));
  const raw = Buffer.from(token, "base64url");
  raw[raw.length - 1] ^= 1;
  assert.throws(() => unseal(raw.toString("base64url"), "question"), /expired/);
  assert.throws(() => unseal("garbage", "question"), /expired/);
  assert.throws(() => unseal(token, "probe"), /does not match/);
});

test("a new secret gives a new version, so a cached level is never locked with an old one", () => {
  const before = process.env.SEAL_SECRET;
  process.env.SEAL_SECRET = "one";
  const one = sealVersion();
  assert.equal(sealVersion(), one);
  process.env.SEAL_SECRET = "two";
  assert.notEqual(sealVersion(), one);
  if (before === undefined) delete process.env.SEAL_SECRET;
  else process.env.SEAL_SECRET = before;
});
