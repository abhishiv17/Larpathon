import { isSolid, PLACES, placeAt, SIGNALS, START, STATIONS, type PlaceId, type StationId } from "./map.ts";
import { BOOST, crossed, lightAt, moveCrowd, moveDogs, newDogs, newStudent, WALK, type Dog, type Light, type Student } from "./rush.ts";
import type { Mode } from "./ui-types.ts";

/** The rules of the night. No drawing, no React, no AI: everything here is testable. */

export type Rules = {
  startsAt: number;
  pages: 3 | 6;
  examQuestions: number;
  minutesPerSecond: number;
  doubtSpeed: number;
  /** Students in the corridor when the run starts, and at 9 AM. */
  crowd: [number, number];
  /** Minutes past midnight when everyone heads for the hall at once. */
  rushAt: number;
  cost: { skim: number; explain: number; explainInLibrary: number; chai: number; nap: number; kabir: number; asleep: number; ping: number; stopped: number; friend: number };
};

export const EXAM_AT = 9 * 60;

const NIGHT: Rules = {
  startsAt: -60,
  pages: 6,
  examQuestions: 3,
  minutesPerSecond: 1.6,
  doubtSpeed: 2.4,
  crowd: [4, 30],
  rushAt: 7 * 60 + 15,
  cost: { skim: 10, explain: 35, explainInLibrary: 20, chai: 10, nap: 60, kabir: 15, asleep: 90, ping: 8, stopped: 12, friend: 15 },
};

export const RULES: Record<Mode, Rules> = {
  night: NIGHT,
  daily: NIGHT,
  hour: {
    startsAt: 8 * 60,
    pages: 3,
    examQuestions: 2,
    minutesPerSecond: 0.4,
    doubtSpeed: 2.9,
    crowd: [8, 30],
    rushAt: 8 * 60 + 30,
    cost: { skim: 2, explain: 7, explainInLibrary: 4, chai: 2, nap: 10, kabir: 3, asleep: 15, ping: 1, stopped: 2, friend: 3 },
  },
};

export type PageState = "missing" | "skimmed" | "learned" | "doubt";
export type Page = { index: number; x: number; y: number; state: PageState };
/** A page you only think you know. It walks through walls. */
export type Doubt = { page: number; x: number; y: number; calmUntil: number };
export type Ping = { x: number; y: number; vx: number; vy: number };

export type World = {
  rules: Rules;
  random: () => number;
  /** Seconds of play. */
  time: number;
  /** Minutes past midnight; negative is before midnight. */
  minutes: number;
  player: { x: number; y: number; facing: 1 | -1; moving: boolean; safeUntil: number };
  focus: number;
  /** Extra confidence from Kabir. It is worth nothing. */
  borrowed: number;
  pages: Page[];
  doubts: Doubt[];
  pings: Ping[];
  crowd: Student[];
  dogs: Dog[];
  /** Stuck among other students right now. */
  jammed: boolean;
  /** Green lights caught in a row, the best such run, and the last light crossed. */
  wave: number;
  bestWave: number;
  lastSignal: number | null;
  fastUntil: number;
  sleeps: number;
  rush: boolean;
  /** Meera, while she walks with you. Doubts keep their distance from two people. */
  buddy: { x: number; y: number; until: number } | null;
  /** Arjun has the guards holding every light green until then. */
  greenUntil: number;
  meeraLeft: number;
  /** Rapid Fire with Meera: rounds left, right calls in a row, the best such run, and points won. */
  rapidLeft: number;
  combo: number;
  bestCombo: number;
  rapidPoints: number;
  arjunLeft: number;
  chaiLeft: number;
  kabirLeft: number;
  banished: number;
  kabirWins: number;
  /** Until then the guard only holds you back: one red light, one telling-off. */
  toldOffUntil: number;
  /** On a roll: useful things done close together, when the roll runs out, and the points it has earned. */
  roll: number;
  rollUntil: number;
  bonus: number;
};

export type WorldEvent = "exam" | "asleep" | "touched" | "ping" | "jammed" | "stopped" | "green" | "barked" | "rush" | "alone";

/** Fall asleep this often and you sleep right up to the bell. */
export const SLEEPS_ALLOWED = 3;

export type Target =
  | { kind: "doubt"; page: number }
  | { kind: "page"; page: number }
  | { kind: "station"; station: StationId };

export function seededRandom(seed: string): () => number {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** A spot in a place with elbow room, away from anything else you can use. */
function openSpot(place: PlaceId, random: () => number, avoid: { x: number; y: number }[]) {
  const r = PLACES[place];
  const spots: { x: number; y: number }[] = [];
  for (let y = r.y; y < r.y + r.h; y++)
    for (let x = r.x; x < r.x + r.w; x++) {
      const spot = { x: x + 0.5, y: y + 0.5 };
      if (!isSolid(x, y) && avoid.every((a) => distance(a, spot) > 2.5)) spots.push(spot);
    }
  return spots[Math.floor(random() * spots.length)];
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function createWorld(mode: Mode, seed: string, pageCount: number): World {
  const random = seededRandom(seed);
  const rules = RULES[mode];
  const dogs = newDogs();
  const avoid = [...Object.values(STATIONS), START, ...dogs, ...SIGNALS.map((x) => ({ x, y: 13.5 }))];
  // Last Hour keeps its first page next door, so the opening seconds have a goal.
  const order: PlaceId[] =
    mode === "hour"
      ? ["corridor", ...shuffle<PlaceId>(["library", "canteen", "courtyard"], random)]
      : shuffle<PlaceId>(["library", "canteen", "courtyard", "lab", "corridor", "kabir"], random);
  return {
    rules,
    random,
    time: 0,
    minutes: rules.startsAt,
    player: { ...START, facing: 1, moving: false, safeUntil: 0 },
    focus: 100,
    borrowed: 0,
    pages: Array.from({ length: pageCount }, (_, index) => ({
      index,
      ...openSpot(order[index % order.length], random, avoid),
      state: "missing" as const,
    })),
    doubts: [],
    pings: (["corridor", "corridor", "courtyard", "lab"] as PlaceId[]).map((p) => newPing(p, random)),
    crowd: Array.from({ length: rules.crowd[0] }, () => newStudent(random, false, true)),
    dogs,
    jammed: false,
    wave: 0,
    bestWave: 0,
    lastSignal: null,
    fastUntil: 0,
    sleeps: 0,
    rush: false,
    buddy: null,
    greenUntil: 0,
    rapidLeft: mode === "hour" ? 1 : 2,
    combo: 0,
    bestCombo: 0,
    rapidPoints: 0,
    meeraLeft: mode === "hour" ? 1 : 2,
    arjunLeft: mode === "hour" ? 1 : 2,
    chaiLeft: 3,
    kabirLeft: 2,
    banished: 0,
    kabirWins: 0,
    toldOffUntil: 0,
    roll: 0,
    rollUntil: 0,
    bonus: 0,
  };
}

/** Seconds of walking before a roll runs out. Panels stop the clock, so thinking never costs you a roll. */
export const ROLL_SECONDS = 20;
const FOUND_POINTS = 10;

/** You did something useful. Each one in a row pays 10 more, up to 40: hurry between things, not through them. */
function keepRolling(w: World): void {
  w.roll = w.time < w.rollUntil ? Math.min(5, w.roll + 1) : 1;
  w.rollUntil = w.time + ROLL_SECONDS;
  w.bonus += 10 * (w.roll - 1);
}

function foundPage(w: World): void {
  w.bonus += FOUND_POINTS;
  keepRolling(w);
}

function newPing(place: PlaceId, random: () => number): Ping {
  const angle = random() * Math.PI * 2;
  return { ...openSpot(place, random, [START]), vx: Math.cos(angle) * 1.8, vy: Math.sin(angle) * 1.8 };
}

const RADIUS = 0.3;
/** Is there room for the player here? */
export const canStand = (x: number, y: number) =>
  !isSolid(x - RADIUS, y - RADIUS) && !isSolid(x + RADIUS, y - RADIUS) &&
  !isSolid(x - RADIUS, y + RADIUS) && !isSolid(x + RADIUS, y + RADIUS);

/** Advance by dt seconds. Input is a direction with length up to 1. */
export function step(w: World, input: { x: number; y: number }, dt: number): WorldEvent[] {
  const events: WorldEvent[] = [];
  const p = w.player;
  w.time += dt;

  if (!w.rush && w.minutes >= w.rules.rushAt) {
    w.rush = true;
    events.push("rush");
  }
  // They come out of the doors a few at a time, not all in one frame.
  if (w.crowd.length < w.rules.crowd[w.rush ? 1 : 0] && w.random() < dt * 4) w.crowd.push(newStudent(w.random, w.rush));
  moveCrowd(w.crowd, (i) => lightNow(w, i), dt, () => newStudent(w.random, w.rush));
  moveDogs(w.dogs, dt);

  const wasJammed = w.jammed;
  w.jammed = w.crowd.some((s) => distance(s, p) < 0.62);
  if (w.jammed) {
    w.focus = Math.max(0, w.focus - 3.5 * dt);
    if (!wasJammed) events.push("jammed");
  }

  const length = Math.hypot(input.x, input.y);
  p.moving = length > 0.1;
  if (p.moving) {
    const speed = (WALK * (w.jammed ? 0.45 : w.time < w.fastUntil ? BOOST : 1) * dt) / Math.max(1, length);
    const nx = p.x + input.x * speed, ny = p.y + input.y * speed;
    const signal = crossed(p.x, nx, p.y);
    if (canStand(nx, p.y)) p.x = nx;
    if (signal !== null && p.x === nx) events.push(...passSignal(w, signal, Math.sign(input.x)));
    if (canStand(p.x, ny)) p.y = ny;
    if (Math.abs(input.x) > 0.1) p.facing = input.x > 0 ? 1 : -1;
  }

  w.focus = Math.max(0, w.focus - 0.35 * dt);

  if (w.buddy) {
    const gap = distance(w.buddy, p);
    if (gap > 0.9) {
      const move = Math.min(gap - 0.9, WALK * 1.3 * dt);
      w.buddy.x += ((p.x - w.buddy.x) / gap) * move;
      w.buddy.y += ((p.y - w.buddy.y) / gap) * move;
    }
    if (w.time > w.buddy.until) {
      w.buddy = null;
      events.push("alone");
    }
  }

  const place = placeAt(p.x, p.y);
  const pace = place === "library" ? 0.55 : place === "courtyard" ? 1.25 : 1;
  for (const d of w.doubts) {
    const gap = distance(d, p);
    const held = w.buddy !== null && gap < 2.4;
    if (w.time > d.calmUntil && gap > 0.01 && !held) {
      const move = Math.min(gap, w.rules.doubtSpeed * pace * (gap > 10 ? 0.5 : 1) * dt);
      d.x += ((p.x - d.x) / gap) * move;
      d.y += ((p.y - d.y) / gap) * move;
    }
    if (gap < 0.8 && !held && w.time > p.safeUntil && w.time > d.calmUntil) {
      w.focus = Math.max(0, w.focus - 14);
      p.safeUntil = w.time + 1.5;
      retreat(w, d);
      events.push("touched");
    }
  }

  if (w.time > p.safeUntil && w.dogs.some((d) => distance(d, p) < 0.75)) {
    w.focus = Math.max(0, w.focus - 10);
    p.safeUntil = w.time + 2;
    w.doubts.forEach((d) => (d.calmUntil = 0)); // Everything heard that.
    events.push("barked");
  }

  w.pings.forEach((n, i) => {
    if (isSolid(n.x + n.vx * dt, n.y)) n.vx *= -1;
    else n.x += n.vx * dt;
    if (isSolid(n.x, n.y + n.vy * dt)) n.vy *= -1;
    else n.y += n.vy * dt;
    if (distance(n, p) < 0.7 && w.time > p.safeUntil) {
      w.focus = Math.max(0, w.focus - 5);
      p.safeUntil = w.time + 1;
      w.pings[i] = newPing(place === "courtyard" ? "corridor" : "courtyard", w.random);
      events.push("ping");
      spend(w, w.rules.cost.ping);
    }
  });

  if (w.focus <= 0) {
    fallAsleep(w);
    events.push("asleep");
  }
  spend(w, w.rules.minutesPerSecond * dt);
  if (w.minutes >= EXAM_AT) events.push("exam");
  return events;
}

export function lightNow(w: World, signal: number): Light {
  return w.time < w.greenUntil ? "green" : lightAt(signal, w.time);
}

const HELP_SECONDS = 25;

/** Meera walks with you for a while. */
export function askMeera(w: World): void {
  w.meeraLeft--;
  spend(w, w.rules.cost.friend);
  w.buddy = { ...STATIONS.meera, until: w.time + HELP_SECONDS };
}

/** Only pages already found: rapid fire practises what you have read, it does not give away what you have not. */
export function rapidPages(w: World): number[] {
  return w.pages.filter((p) => p.state !== "missing").map((p) => p.index);
}
export const RAPID_NEEDS = 2;

export function startRapid(w: World): void {
  w.rapidLeft--;
  w.combo = 0;
  w.bestCombo = 0;
  spend(w, w.rules.cost.friend);
}

/** Each right call in a row is worth more, up to five. */
export function rapidCall(w: World, right: boolean): void {
  w.combo = right ? w.combo + 1 : 0;
  w.bestCombo = Math.max(w.bestCombo, w.combo);
  if (!right) return;
  w.rapidPoints += 5 * Math.min(5, w.combo);
  changeFocus(w, 5);
}

/** Seconds to call a card. A streak makes Meera deal faster, but there is always time to read. */
export function rapidSeconds(combo: number): number {
  return Math.max(9, 14 - combo);
}

/** Arjun knows the guards. */
export function askArjun(w: World): void {
  w.arjunLeft--;
  spend(w, w.rules.cost.friend);
  w.greenUntil = w.time + HELP_SECONDS;
}

/** Green in a row makes you faster. Red gets you stopped and sent back. */
function passSignal(w: World, signal: number, dir: number): WorldEvent[] {
  const light = lightNow(w, signal);
  if (light === "red") {
    w.player.x -= dir * 0.9;
    if (w.time < w.toldOffUntil) return [];
    w.toldOffUntil = w.time + 2;
    w.focus = Math.max(0, w.focus - 6);
    w.wave = 0;
    w.lastSignal = null;
    spend(w, w.rules.cost.stopped);
    return ["stopped"];
  }
  // Pacing back and forth under one light is not a streak.
  if (light !== "green" || signal === w.lastSignal) return [];
  w.lastSignal = signal;
  w.wave++;
  w.bestWave = Math.max(w.bestWave, w.wave);
  if (w.wave < 2) return [];
  // Greens keep a roll alive but pay nothing, so walking in circles earns nothing.
  if (w.time < w.rollUntil) w.rollUntil = w.time + ROLL_SECONDS;
  w.fastUntil = w.time + 3;
  return ["green"];
}

export function spend(w: World, minutes: number): void {
  w.minutes = Math.min(EXAM_AT, w.minutes + minutes);
}

/** Real minutes on the clock before 9 AM, rounded up so it never says 0 while you can still move. */
export function minutesLeft(w: World): number {
  return Math.max(0, Math.ceil(EXAM_AT - w.minutes));
}

/** Two long explanations from the bell. */
export function isLate(w: World): boolean {
  return EXAM_AT - w.minutes < w.rules.cost.explain * 2;
}

export function changeFocus(w: World, by: number): void {
  w.focus = clamp(w.focus + by, 0, 100);
}

function fallAsleep(w: World): void {
  w.sleeps++;
  spend(w, w.sleeps >= SLEEPS_ALLOWED ? EXAM_AT - w.minutes : w.rules.cost.asleep);
  w.focus = 50;
  w.wave = 0;
  w.lastSignal = null;
  w.player.x = START.x;
  w.player.y = START.y;
  w.player.safeUntil = w.time + 3;
  w.doubts.forEach((d) => (d.calmUntil = w.time + 4));
}

/** Throw a Doubt back and stun it, so one touch is never a chain of hits. */
function retreat(w: World, d: Doubt): void {
  const angle = w.random() * Math.PI * 2;
  d.x = clamp(w.player.x + Math.cos(angle) * 5, 1, 44);
  d.y = clamp(w.player.y + Math.sin(angle) * 5, 1, 28);
  d.calmUntil = w.time + 2;
}

/** What E would do here. Doubts come first: they are the urgent thing. */
export function nearest(w: World): Target | null {
  const within = <T extends { x: number; y: number }>(items: T[], range: number) =>
    items
      .map((item) => ({ item, gap: distance(item, w.player) }))
      .filter(({ gap }) => gap < range)
      .sort((a, b) => a.gap - b.gap)[0]?.item;
  const doubt = within(w.doubts, 2.6);
  if (doubt) return { kind: "doubt", page: doubt.page };
  const page = within(w.pages.filter((pg) => pg.state === "missing"), 1.3);
  if (page) return { kind: "page", page: page.index };
  const stations = (Object.keys(STATIONS) as StationId[]).map((id) => ({ id, ...STATIONS[id] }));
  const station = within(stations, 1.7);
  return station ? { kind: "station", station: station.id } : null;
}

export function explainCost(w: World): number {
  return placeAt(w.player.x, w.player.y) === "library" ? w.rules.cost.explainInLibrary : w.rules.cost.explain;
}

/** The idea now follows you around, starting a few steps away. */
function haunt(w: World, page: number): void {
  let doubt = w.doubts.find((d) => d.page === page);
  if (!doubt) {
    doubt = { page, x: w.player.x, y: w.player.y, calmUntil: 0 };
    w.doubts.push(doubt);
  }
  retreat(w, doubt);
}

export function skim(w: World, page: number): void {
  if (w.pages[page].state === "missing") foundPage(w);
  w.pages[page].state = "skimmed";
  spend(w, w.rules.cost.skim);
  haunt(w, page);
}

/** You explained a page and were marked. Only a right answer lays it to rest. */
export function explained(w: World, page: number, right: boolean): void {
  spend(w, explainCost(w));
  const hadDoubt = w.doubts.some((d) => d.page === page);
  if (w.pages[page].state === "missing") foundPage(w);
  else if (right) keepRolling(w);
  if (right) {
    w.pages[page].state = "learned";
    w.doubts = w.doubts.filter((d) => d.page !== page);
    if (hadDoubt) w.banished++;
    changeFocus(w, 15);
  } else {
    w.pages[page].state = "doubt";
    changeFocus(w, -10);
    haunt(w, page);
  }
  resume(w);
}

/** Judging Kabir. Believing something false plants it in your head as a Doubt. */
export function judgedKabir(w: World, page: number, correct: boolean, trusted: boolean): void {
  if (trusted) w.borrowed += 10;
  if (correct) {
    w.kabirWins++;
    keepRolling(w);
    changeFocus(w, 15);
  } else {
    changeFocus(w, -10);
    if (trusted) {
      w.pages[page].state = "doubt";
      haunt(w, page);
    }
  }
}

/** A breath of safety after any panel closes. */
export function resume(w: World): void {
  w.player.safeUntil = Math.max(w.player.safeUntil, w.time + 1.5);
}

/** How ready you feel. Skimmed, bluffed or learned: it all feels the same. */
export function feelsReady(w: World): number {
  const seen = w.pages.filter((p) => p.state !== "missing").length;
  return Math.min(100, Math.round((seen / w.pages.length) * 100) + w.borrowed);
}

/** The professor goes for the weakest pages first. */
export function examPages(w: World): number[] {
  const weakness: PageState[] = ["doubt", "skimmed", "missing", "learned"];
  return [...w.pages]
    .sort((a, b) => weakness.indexOf(a.state) - weakness.indexOf(b.state))
    .slice(0, w.rules.examQuestions)
    .map((p) => p.index);
}

export function clockText(minutes: number): string {
  const m = (Math.floor(minutes) + 1440) % 1440;
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
