import assert from "node:assert/strict";
import { test } from "node:test";
import { isSolid, MAP_H, MAP_W, START, STATIONS } from "../src/game/map.ts";
import { clockText, createWorld, examPages, explained, EXAM_AT, feelsReady, judgedKabir, nearest, skim, step } from "../src/game/world.ts";
import type { Mode } from "../src/game/ui-types.ts";

const still = { x: 0, y: 0 };

function reachable() {
  const seen = new Set<string>();
  const queue = [[START.x, START.y]];
  while (queue.length) {
    const [x, y] = queue.pop()!;
    const key = `${x},${y}`;
    if (seen.has(key) || isSolid(x, y)) continue;
    seen.add(key);
    queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return seen;
}

test("every open tile and every station can be reached", () => {
  const seen = reachable();
  for (let y = 0; y < MAP_H; y++)
    for (let x = 0; x < MAP_W; x++) if (!isSolid(x, y)) assert.ok(seen.has(`${x},${y}`), `tile ${x},${y} is cut off`);
  for (const [id, s] of Object.entries(STATIONS)) assert.ok(!isSolid(s.x, s.y), `${id} is inside furniture`);
});

test("levels are valid and repeat exactly for the same seed", () => {
  for (const mode of ["night", "hour", "daily"] as Mode[])
    for (let i = 0; i < 200; i++) {
      const n = mode === "hour" ? 3 : 6;
      const a = createWorld(mode, `s${i}`, n);
      assert.deepEqual(a.pages, createWorld(mode, `s${i}`, n).pages);
      a.pages.forEach((p) => assert.ok(!isSolid(p.x, p.y)));
      assert.equal(new Set(a.pages.map((p) => `${p.x},${p.y}`)).size, n);
    }
});

test("skimming feels as good as learning but leaves a Doubt", () => {
  const w = createWorld("hour", "a", 3);
  skim(w, 0);
  explained(w, 1, true);
  assert.equal(feelsReady(w), 67);
  assert.deepEqual(w.doubts.map((d) => d.page), [0]);
  assert.deepEqual(examPages(w), [0, 2]);
  explained(w, 0, true);
  assert.equal(w.doubts.length, 0);
  assert.equal(w.banished, 1);
});

test("a wrong explanation haunts you, once", () => {
  const w = createWorld("hour", "a", 3);
  explained(w, 0, false);
  explained(w, 0, false);
  assert.equal(w.doubts.length, 1);
  assert.equal(w.pages[0].state, "doubt");
});

test("Kabir only hurts when you believe a bluff", () => {
  const w = createWorld("hour", "a", 3);
  judgedKabir(w, 0, true, false);
  assert.equal(w.doubts.length, 0);
  judgedKabir(w, 1, false, false);
  assert.equal(w.doubts.length, 0);
  judgedKabir(w, 2, false, true);
  assert.equal(w.pages[2].state, "doubt");
});

test("doubts catch a player who stands still, and sleep costs time", () => {
  const w = createWorld("hour", "a", 3);
  skim(w, 0);
  const before = w.minutes;
  const seen = new Set<string>();
  for (let i = 0; i < 60 * 60 && !seen.has("asleep"); i++) step(w, still, 1 / 60).forEach((e) => seen.add(e));
  assert.ok(seen.has("touched") && seen.has("asleep"));
  assert.ok(w.minutes - before >= w.rules.cost.asleep);
  assert.equal(w.focus, 50);
});

test("the exam always comes", () => {
  for (const mode of ["night", "hour"] as Mode[]) {
    const w = createWorld(mode, "a", mode === "hour" ? 3 : 6);
    let seconds = 0;
    while (!step(w, still, 1 / 30).includes("exam")) assert.ok((seconds += 1 / 30) < 500);
    assert.equal(w.minutes, EXAM_AT);
  }
});

test("walls stop the player, and E finds what is near", () => {
  const w = createWorld("hour", "a", 3);
  for (let i = 0; i < 600; i++) step(w, { x: -1, y: -1 }, 1 / 60);
  assert.ok(!isSolid(w.player.x, w.player.y));
  Object.assign(w.player, STATIONS.chai);
  assert.deepEqual(nearest(w), { kind: "station", station: "chai" });
});

test("the clock reads correctly around midnight", () => {
  assert.equal(clockText(-60), "11:00 PM");
  assert.equal(clockText(0), "12:00 AM");
  assert.equal(clockText(EXAM_AT), "9:00 AM");
});
