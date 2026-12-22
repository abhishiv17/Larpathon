import assert from "node:assert/strict";
import { test } from "node:test";
import { isSolid, MAP_H, MAP_W, SHORTCUTS, SIGNALS, START, STATIONS } from "../src/game/map.ts";
import { lightAt, REGULARS, WALK } from "../src/game/rush.ts";
import { askArjun, askMeera, clockText, createWorld, examPages, explained, EXAM_AT, feelsReady, judgedKabir, nearest, rapidCall, rapidPages, rapidSeconds, ROLL_SECONDS, skim, startRapid, step } from "../src/game/world.ts";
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

/** A quiet corridor, so a test only meets what it is about. */
function corridor(x: number) {
  const w = createWorld("hour", "a", 3);
  Object.assign(w, { crowd: [], pings: [], rules: { ...w.rules, crowd: [0, 0] } });
  Object.assign(w.player, { x, y: 13.5 });
  return w;
}
const untilLight = (signal: number, light: string, from = 0) => {
  let t = from;
  while (lightAt(signal, t) !== light) t += 0.05;
  return t;
};

test("running a red light costs time and sends you back; green lets you through", () => {
  const w = corridor(SIGNALS[1] - 0.05);
  w.time = untilLight(1, "red") + 0.1;
  const before = w.minutes;
  assert.ok(step(w, { x: 1, y: 0 }, 0.03).includes("stopped"));
  assert.ok(w.player.x < SIGNALS[1] && w.minutes - before >= w.rules.cost.stopped);
  const g = corridor(SIGNALS[1] - 0.05);
  g.time = untilLight(1, "green", 6) + 0.1;
  assert.deepEqual(step(g, { x: 1, y: 0 }, 0.03), []);
  assert.ok(g.player.x > SIGNALS[1]);
});

test("one clean walk towards the exam hall catches every green", () => {
  const w = corridor(SIGNALS[0] - 1);
  w.time = 6 - 1 / WALK + 0.3;
  let greens = 0;
  for (let i = 0; i < 60 * 9 && w.player.x < 40; i++)
    for (const e of step(w, { x: 1, y: 0 }, 1 / 60)) {
      assert.notEqual(e, "stopped");
      if (e === "green") greens++;
    }
  assert.equal(w.bestWave, SIGNALS.length);
  assert.equal(greens, SIGNALS.length - 1);
});

test("pacing under one light is not a streak", () => {
  const w = corridor(SIGNALS[1] - 0.1);
  w.time = untilLight(1, "green", 6) + 0.1;
  for (let i = 0; i < 40; i++) step(w, { x: i % 2 ? -1 : 1, y: 0 }, 0.04);
  assert.equal(w.bestWave, 1);
});

test("in rush hour everyone pours out and heads for the hall", () => {
  const w = createWorld("hour", "a", 3);
  const early = w.crowd.length;
  w.minutes = w.rules.rushAt;
  const events = new Set<string>();
  for (let i = 0; i < 30 * 20; i++) step(w, still, 1 / 30).forEach((e) => events.add(e));
  assert.ok(events.has("rush") && w.crowd.length > early * 2);
  assert.ok(w.crowd.filter((s) => s.dir === 1).length > w.crowd.length * 0.6);
  // Nobody walks through a wall.
  for (const s of w.crowd) assert.ok(!isSolid(s.x, s.y), `student at ${s.x},${s.y}`);
  for (const s of REGULARS) assert.ok(!isSolid(s.x, s.y), s.line);
});

test("being stuck in the crowd slows you and drains focus", () => {
  const clear = corridor(15), stuck = corridor(15);
  stuck.crowd = [{ x: 15.2, y: 13.5, dir: 1, pace: 0, look: 0, phase: "walk", lane: 13.5, exit: { x: 41, y: 10 } }];
  step(clear, { x: 1, y: 0 }, 0.05);
  const events = step(stuck, { x: 1, y: 0 }, 0.05);
  assert.ok(events.includes("jammed") && stuck.player.x < clear.player.x && stuck.focus < clear.focus);
});

test("back doors join rooms without touching the corridor, and dogs guard them", () => {
  for (const r of SHORTCUTS) {
    assert.ok(!isSolid(r.x - 1, r.y) && !isSolid(r.x, r.y) && !isSolid(r.x + 1, r.y));
    assert.ok(isSolid(r.x, r.y - 1) && isSolid(r.x, r.y + 1), "one tile wide");
  }
  const w = createWorld("hour", "a", 3);
  for (const d of w.dogs) for (let y = d.from; y <= d.to; y += 0.5) assert.ok(!isSolid(d.x, y));
  Object.assign(w.player, { x: w.dogs[0].x, y: w.dogs[0].y });
  assert.ok(step(w, still, 0.02).includes("barked"));
  assert.ok(w.focus <= 90);
});

test("falling asleep a third time means waking at the bell", () => {
  const w = corridor(3);
  w.minutes = EXAM_AT - 55;
  for (let i = 1; i <= 3; i++) {
    w.focus = 0;
    const events = step(w, still, 0.02);
    assert.equal(events.includes("exam"), i === 3);
  }
});

test("Meera keeps Doubts off you, for a while", () => {
  const w = corridor(3);
  askMeera(w);
  w.doubts.push({ page: 0, x: 6, y: 13.5, calmUntil: 0 });
  const seen = new Set<string>();
  for (let i = 0; i < 30 * 24; i++) step(w, still, 1 / 30).forEach((e) => seen.add(e));
  assert.ok(!seen.has("touched"));
  for (let i = 0; i < 30 * 6; i++) step(w, still, 1 / 30).forEach((e) => seen.add(e));
  assert.ok(seen.has("alone") && seen.has("touched"));
});

test("Arjun turns every light green, for a price", () => {
  const w = corridor(SIGNALS[1] - 0.05);
  w.time = untilLight(1, "red") + 0.1;
  const before = w.minutes;
  askArjun(w);
  assert.equal(w.minutes - before, w.rules.cost.friend);
  assert.ok(!step(w, { x: 1, y: 0 }, 0.03).includes("stopped"));
});

test("rapid fire only covers pages you found, pays streaks, and stays readable", () => {
  const w = createWorld("hour", "a", 3);
  assert.deepEqual(rapidPages(w), []);
  skim(w, 1);
  explained(w, 2, true);
  assert.deepEqual(rapidPages(w), [1, 2]);
  const before = w.minutes;
  startRapid(w);
  assert.equal(w.minutes - before, w.rules.cost.friend);
  w.focus = 50;
  [true, true, false, true].forEach((right) => rapidCall(w, right));
  assert.equal(w.rapidPoints, 5 + 10 + 5);
  assert.equal(w.bestCombo, 2);
  assert.equal(w.focus, 65);
  assert.ok(rapidSeconds(0) > rapidSeconds(3) && rapidSeconds(99) === 9);
});

test("a roll pays more for each useful thing, and stops paying once it runs out", () => {
  const w = createWorld("night", "a", 6);
  skim(w, 0);
  assert.equal(w.bonus, 10); // found a page
  explained(w, 1, true);
  assert.equal(w.bonus, 30); // found another, on a roll of 2
  explained(w, 0, true);
  assert.equal(w.bonus, 50); // already found, on a roll of 3
  w.time += ROLL_SECONDS;
  explained(w, 2, true);
  assert.equal(w.roll, 1);
  assert.equal(w.bonus, 60);
});

test("getting it wrong over and over earns nothing", () => {
  const w = createWorld("night", "a", 6);
  skim(w, 0);
  const { bonus, roll } = w;
  for (let i = 0; i < 5; i++) explained(w, 0, false);
  assert.deepEqual([w.bonus, w.roll], [bonus, roll]);
});

test("leaning on a red light costs you once, not every step", () => {
  let checked = 0;
  for (let start = 0; start < 12; start++) {
    const w = createWorld("hour", "a", 3);
    Object.assign(w, { time: start, crowd: [], dogs: [], pings: [] });
    Object.assign(w.player, { x: 9.7, y: 13.5 });
    let stops = 0;
    for (let i = 0; i < 60; i++) stops += step(w, { x: 1, y: 0 }, 1 / 60).filter((e) => e === "stopped").length;
    assert.ok(stops <= 1, `stopped ${stops} times in a second`);
    checked += stops;
  }
  assert.ok(checked > 0, "never met a red light");
});
