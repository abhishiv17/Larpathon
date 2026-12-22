import assert from "node:assert/strict";
import test from "node:test";
import { challengePath, readChallenge, versus } from "../src/lib/challenge.ts";

const open = (path: string, today: string) => readChallenge(Object.fromEntries(new URL(path, "http://x").searchParams), today);

test("a challenge link carries the score, but only for the day it was made", () => {
  const link = challengePath("2026-12-22", 740);
  assert.deepEqual(open(link, "2026-12-22"), { score: 740 });
  assert.equal(open(link, "2026-12-23"), "over");
});

test("a broken or missing score is ignored", () => {
  for (const beat of [undefined, "", "-5", "1e9", "999999", "<b>", ["1", "2"]])
    assert.equal(readChallenge({ day: "2026-12-22", beat }, "2026-12-22"), null);
});

test("the verdict names the winner and the gap", () => {
  assert.match(versus(800, 740), /beat your friend's 740 by 60/);
  assert.match(versus(740, 740), /Dead even/);
  assert.match(versus(700, 740), /40 short/);
});
