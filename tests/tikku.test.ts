import assert from "node:assert/strict";
import { test } from "node:test";
import { fuseLeft, LINES, restingMood, resultLine } from "../src/game/tikku.ts";
import { createWorld, EXAM_AT, explained, skim } from "../src/game/world.ts";

test("Tikku keeps to its own rules: 12 words at most, and never threatening", () => {
  const { ping, asleep, stopped, green, rapid, rapidDone, ...fixed } = LINES;
  const spoken = [
    ...Object.values(fixed),
    ...[0, 0.3, 0.6, 0.99].map(ping),
    asleep(90), stopped(12), green(4), rapid(1), rapid(8),
    rapidDone(8, 8), rapidDone(5, 8), rapidDone(1, 8),
  ];
  for (const felt of [0, 33, 67, 100]) for (const actual of [0, 33, 67, 100]) spoken.push(resultLine(felt, actual));
  for (const { text } of spoken) {
    assert.ok(text.split(/\s+/).length <= 12, text);
    assert.doesNotMatch(text, /boom|explode|blow up|undefined|NaN/i);
  }
});

test("Tikku doubts you when the meter runs ahead of what you know", () => {
  const w = createWorld("hour", "a", 3);
  Object.assign(w.player, { x: 6, y: 6 });
  assert.equal(restingMood(w), "calm");
  skim(w, 0);
  w.doubts[0].x = 40; // Far away, so this is about the meter and not the Doubt.
  assert.equal(restingMood(w), "suspicious");
  explained(w, 0, true);
  assert.equal(restingMood(w), "calm");
  explained(w, 1, true);
  assert.equal(restingMood(w), "proud");
  w.rush = true;
  assert.equal(restingMood(w), "frantic");
});

test("the fuse is the time left", () => {
  const w = createWorld("night", "a", 6);
  assert.equal(fuseLeft(w), 1);
  w.minutes = EXAM_AT;
  assert.equal(fuseLeft(w), 0);
});
