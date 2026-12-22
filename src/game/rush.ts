import { PLACES, SIGNALS } from "./map.ts";

/** The way to the exam: guards' lights, the crowd that builds up by them, and the dogs in the back doors. */

export const WALK = 5.2;
/** How much faster you go after two greens in a row. */
export const BOOST = 1.35;

export type Light = "green" | "amber" | "red";
const CYCLE = 6;
const GREEN = 3.2;
const AMBER = 0.6;

/** Each light runs behind the last by the time it takes to get there: walking to the second, boosted after that. */
const BEHIND = SIGNALS.map((_, i) =>
  SIGNALS.slice(1, i + 1).reduce((sum, x, j) => sum + (x - SIGNALS[j]) / (WALK * (j === 0 ? 1 : BOOST)), 0),
);

export function lightAt(signal: number, time: number): Light {
  const t = (((time - BEHIND[signal]) % CYCLE) + CYCLE) % CYCLE;
  return t < GREEN ? "green" : t < GREEN + AMBER ? "amber" : "red";
}

const HALL = PLACES.corridor;
const inCorridor = (y: number) => y >= HALL.y && y < HALL.y + HALL.h;

/** Which light lies between two points on a walk along the corridor. */
export function crossed(fromX: number, toX: number, y: number): number | null {
  if (!inCorridor(y)) return null;
  const i = SIGNALS.findIndex((x) => (fromX < x && toX >= x) || (fromX > x && toX <= x));
  return i === -1 ? null : i;
}

export type Student = {
  x: number;
  y: number;
  dir: 1 | -1;
  pace: number;
  look: number;
  /** Coming out of a door, walking the corridor, or going in at the other end. */
  phase: "in" | "walk" | "out";
  lane: number;
  exit: { x: number; y: number };
};

const LANES = { right: [12.6, 13.45], left: [14.4] };
const DOORWAYS = [{ x: 6, y: 11 }, { x: 15, y: 11 }, { x: 25, y: 11 }, { x: 7, y: 15.6 }, { x: 18.3, y: 15.6 }, { x: 26.3, y: 15.6 }];
const HALL_DOOR = { x: 41, y: 10.4 };
const CANTEEN_DOOR = { x: 6.6, y: 15.8 };
const LAB_DOOR = { x: 39, y: 15.6 };

export function newStudent(random: () => number, rush: boolean, alreadyWalking = false): Student {
  const toHall = random() < (rush ? 0.88 : 0.6);
  const dir = toHall ? 1 : -1;
  const lanes = toHall ? LANES.right : LANES.left;
  const lane = lanes[Math.floor(random() * lanes.length)];
  const door = toHall ? DOORWAYS[Math.floor(random() * DOORWAYS.length)] : LAB_DOOR;
  const late = rush && random() < 0.3; // Someone is always sprinting.
  return {
    x: alreadyWalking ? 3 + random() * 34 : door.x + (random() - 0.5) * 0.8,
    y: alreadyWalking ? lane : door.y,
    dir,
    pace: late ? 4.2 : (rush ? 2.3 : 1.7) + random() * 0.9,
    look: Math.floor(random() * 1000),
    phase: alreadyWalking ? "walk" : "in",
    lane,
    exit: toHall ? { x: HALL_DOOR.x + (random() - 0.5) * 0.8, y: HALL_DOOR.y } : CANTEEN_DOOR,
  };
}

/** Everyone walks at once, stops at red, and queues behind whoever stopped first. */
export function moveCrowd(crowd: Student[], light: (signal: number) => Light, dt: number, next: () => Student): void {
  crowd.forEach((s, i) => {
    const go = s.pace * dt;
    if (s.phase === "in") {
      s.y += Math.sign(s.lane - s.y) * Math.min(go, Math.abs(s.lane - s.y));
      if (s.y === s.lane) s.phase = "walk";
    } else if (s.phase === "walk") {
      const ahead = (x: number) => (x - s.x) * s.dir;
      const stopped =
        SIGNALS.some((x, n) => ahead(x) > 0 && ahead(x) < 0.7 && light(n) !== "green") ||
        crowd.some((o) => o !== s && o.phase === "walk" && o.lane === s.lane && ahead(o.x) > 0 && ahead(o.x) < 0.72);
      if (!stopped) s.x += s.dir * go;
      if (ahead(s.exit.x) <= 0) s.phase = "out";
    } else {
      s.y += Math.sign(s.exit.y - s.y) * go;
      if (Math.abs(s.exit.y - s.y) <= go) crowd[i] = next();
    }
  });
}

const CHATTER = [
  "is chapter 4 in syllabus??", "bro I’ve studied nothing", "who has a spare pen", "what’s the exam even on",
  "just write anything", "I slept at 5", "don’t talk to me, I’ll forget", "it was in the PDF??", "sir said it’s easy",
  "one more read, one more read", "where’s my ID card", "open book, right? RIGHT?",
];
const RUSH_CHATTER = ["MOVE MOVE MOVE", "we’re so late", "doors close at 9!", "excuse me, EXCUSE ME", "who is pushing", "run now, cry later"];

/** What a student is saying, if anything. Only a few talk at once. */
export function chatter(s: Student, time: number, rush: boolean): string | null {
  const turn = Math.floor(time / 3) + s.look;
  if (turn % 6 !== 0) return null;
  const lines = rush ? [...RUSH_CHATTER, ...CHATTER.slice(0, 4)] : CHATTER;
  return lines[(s.look + Math.floor(turn / 6)) % lines.length];
}

/** People who are just there. They make the campus feel awake and do nothing else. */
export const REGULARS: { x: number; y: number; look: number; facing: 1 | -1; line: string }[] = [
  { x: 5.6, y: 19, look: 1, facing: -1, line: "maggi first, then study" },
  { x: 2.5, y: 19, look: 3, facing: 1, line: "nobody has finished the syllabus" },
  { x: 8.5, y: 25, look: 2, facing: 1, line: "third chai. don’t ask" },
  { x: 24.7, y: 6.5, look: 4, facing: 1, line: "zzz" },
  { x: 34.5, y: 3.5, look: 0, facing: -1, line: "shhh!" },
  { x: 35.5, y: 19.4, look: 1, facing: 1, line: "it compiles. nobody touch it" },
  { x: 41.5, y: 22.4, look: 3, facing: -1, line: "ctrl+F, ctrl+F…" },
  { x: 25, y: 22.4, look: 2, facing: -1, line: "I come here to not study" },
];

export type Dog = { x: number; y: number; from: number; to: number; dir: 1 | -1 };

/** Each dog walks up and down just inside a back door. */
export function newDogs(): Dog[] {
  return [
    { x: 11.5, y: 6.5, from: 5.5, to: 10.4, dir: 1 },
    { x: 21.5, y: 4, from: 2.5, to: 8.5, dir: 1 },
    { x: 37.5, y: 7, from: 6, to: 10.4, dir: 1 },
  ];
}

export function moveDogs(dogs: Dog[], dt: number): void {
  for (const d of dogs) {
    d.y += d.dir * 1.7 * dt;
    if (d.y > d.to) d.dir = -1;
    if (d.y < d.from) d.dir = 1;
  }
}
