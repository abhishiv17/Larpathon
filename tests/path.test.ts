import assert from "node:assert/strict";
import { test } from "node:test";
import { isSolid, MAP_H, MAP_W, START, STATIONS } from "../src/game/map.ts";
import { planWalk, steer, type Point } from "../src/game/path.ts";
import { canStand, createWorld, step } from "../src/game/world.ts";

/** Walk there under the real rules, with nobody in the way and every light green. */
function walk(from: Point, to: Point, dt: number): Point {
  const w = createWorld("night", "path", 3);
  Object.assign(w, { pings: [], dogs: [], doubts: [], greenUntil: Infinity });
  Object.assign(w.player, from);
  const path = planWalk(from, to);
  for (let t = 0; t < 40 && path.length; t += dt) {
    w.crowd = [];
    w.focus = 100;
    step(w, steer(path, w.player), dt);
  }
  assert.equal(path.length, 0, `never got from ${from.x},${from.y} to ${to.x},${to.y} at ${Math.round(1 / dt)} fps`);
  return w.player;
}

test("a click walks you to every station and back, on fast and slow screens", () => {
  for (const dt of [1 / 144, 1 / 60, 1 / 30, 0.05])
    for (const station of Object.values(STATIONS)) {
      const there = walk(START, station, dt);
      assert.ok(Math.hypot(there.x - station.x, there.y - station.y) < 0.2);
      walk(there, START, dt);
    }
});

test("clicking anywhere, walls and tables included, ends on open floor", () => {
  for (let y = 0.5; y < MAP_H; y += 1)
    for (let x = 0.5; x < MAP_W; x += 1) {
      const end = planWalk(START, { x, y }).at(-1)!;
      assert.ok(canStand(end.x, end.y), `${x},${y} ends inside something`);
      if (!isSolid(x, y)) assert.deepEqual(end, { x, y });
    }
  assert.ok(canStand(planWalk(START, { x: -50, y: 900 }).at(-1)!.x, planWalk(START, { x: -50, y: 900 }).at(-1)!.y));
});
