/** The campus, in tiles. Rooms are carved out of solid wall, then joined by doors. */
export const MAP_W = 46;
export const MAP_H = 30;

export type PlaceId = "room" | "kabir" | "library" | "hall" | "corridor" | "canteen" | "courtyard" | "lab";
export type Rect = { x: number; y: number; w: number; h: number };
export type FurnitureKind = "bed" | "desk" | "shelf" | "table" | "counter" | "tree" | "bench" | "screen";
export type StationId = "bed" | "kabir" | "meera" | "arjun" | "chai" | "hall";

export const PLACES: Record<PlaceId, Rect & { name: string }> = {
  room: { x: 1, y: 1, w: 9, h: 10, name: "Your room" },
  kabir: { x: 11, y: 1, w: 9, h: 10, name: "Kabir's room" },
  library: { x: 21, y: 1, w: 15, h: 10, name: "Library" },
  hall: { x: 37, y: 1, w: 8, h: 10, name: "Exam hall" },
  corridor: { x: 1, y: 12, w: 44, h: 3, name: "Corridor" },
  canteen: { x: 1, y: 16, w: 12, h: 13, name: "Canteen" },
  courtyard: { x: 14, y: 16, w: 17, h: 13, name: "Courtyard" },
  lab: { x: 32, y: 16, w: 13, h: 13, name: "Computer lab" },
};

export const DOORS: Rect[] = [
  { x: 5, y: 11, w: 2, h: 1 },
  { x: 14, y: 11, w: 2, h: 1 },
  { x: 24, y: 11, w: 2, h: 1 },
  { x: 32, y: 11, w: 2, h: 1 },
  { x: 40, y: 11, w: 2, h: 1 },
  { x: 6, y: 15, w: 2, h: 1 },
  { x: 17, y: 15, w: 3, h: 1 },
  { x: 25, y: 15, w: 3, h: 1 },
  { x: 38, y: 15, w: 2, h: 1 },
  { x: 13, y: 21, w: 1, h: 2 },
  { x: 31, y: 23, w: 1, h: 2 },
];

/** Back doors: one tile wide, straight from room to room, so you never touch the corridor. */
export const SHORTCUTS: Rect[] = [
  { x: 10, y: 8, w: 1, h: 1 },
  { x: 20, y: 5, w: 1, h: 1 },
  { x: 36, y: 9, w: 1, h: 1 },
];

/** Where the guards' lights cross the corridor. */
export const SIGNALS = [10.5, 21.5, 29.5, 36.5];

const f = (kind: FurnitureKind, x: number, y: number, w: number, h: number) => ({ kind, x, y, w, h });
export const FURNITURE: (Rect & { kind: FurnitureKind })[] = [
  f("bed", 1, 1, 2, 3), f("desk", 7, 1, 3, 1), f("shelf", 1, 7, 1, 3),
  f("bed", 18, 1, 2, 3), f("desk", 11, 1, 3, 1), f("shelf", 19, 7, 1, 3),
  f("shelf", 23, 2, 1, 6), f("shelf", 26, 2, 1, 6), f("shelf", 30, 2, 1, 6), f("shelf", 33, 2, 1, 6), f("table", 28, 4, 1, 2),
  f("desk", 39, 1, 4, 1),
  ...[4, 6, 8].flatMap((y) => [38, 40, 43].map((x) => f("table", x, y, 1, 1))),
  f("counter", 1, 27, 7, 1), f("table", 3, 18, 2, 2), f("table", 9, 18, 2, 2), f("table", 3, 22, 2, 2), f("table", 9, 24, 2, 2),
  f("tree", 16, 18, 2, 2), f("tree", 22, 17, 2, 2), f("tree", 28, 19, 2, 2), f("tree", 17, 25, 2, 2), f("tree", 26, 25, 2, 2),
  f("bench", 21, 23, 3, 1),
  ...[18, 21, 26].flatMap((y) => [34, 40].map((x) => f("screen", x, y, 3, 1))),
];

/** Where the player stands to use something, and who or what is there. */
export const STATIONS: Record<StationId, { x: number; y: number }> = {
  bed: { x: 3.6, y: 2.5 },
  kabir: { x: 15.5, y: 4.5 },
  meera: { x: 28.5, y: 7 },
  arjun: { x: 22.5, y: 24.6 },
  chai: { x: 4.5, y: 26.4 },
  hall: { x: 41, y: 2.6 },
};

export const START = { x: 6, y: 6 };

function build(): boolean[] {
  const solid = Array<boolean>(MAP_W * MAP_H).fill(true);
  const paint = (r: Rect, value: boolean) => {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) solid[y * MAP_W + x] = value;
  };
  Object.values(PLACES).forEach((r) => paint(r, false));
  [...DOORS, ...SHORTCUTS].forEach((r) => paint(r, false));
  FURNITURE.forEach((r) => paint(r, true));
  return solid;
}

const SOLID = build();

export function isSolid(x: number, y: number): boolean {
  const tx = Math.floor(x), ty = Math.floor(y);
  if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return true;
  return SOLID[ty * MAP_W + tx];
}

export function placeAt(x: number, y: number): PlaceId {
  for (const id of Object.keys(PLACES) as PlaceId[]) {
    const r = PLACES[id];
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return id;
  }
  return "corridor";
}
