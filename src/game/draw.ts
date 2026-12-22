import { DOORS, FURNITURE, MAP_H, MAP_W, PLACES, placeAt, STATIONS, type FurnitureKind, type PlaceId } from "./map.ts";
import { EXAM_AT, nearest, type World } from "./world.ts";

const INK = "#14110f";
const PAPER = "#efe6d8";
const ORANGE = "#f26532";
const LIME = "#b8e86b";

const FLOOR: Record<PlaceId, [string, string]> = {
  room: ["#6e5846", "#675241"],
  kabir: ["#6d4a44", "#66453f"],
  library: ["#5d6047", "#575a42"],
  hall: ["#74503f", "#6d4a3a"],
  corridor: ["#7b6d5d", "#746656"],
  canteen: ["#7d6439", "#755d34"],
  courtyard: ["#47593e", "#425339"],
  lab: ["#515a5e", "#4b5458"],
};

const FURNITURE_COLOR: Record<FurnitureKind, string> = {
  bed: "#c9b79f", desk: "#a4713f", shelf: "#8a5a35", table: "#b98a52",
  counter: "#d29a4a", tree: "#6f8d4f", bench: "#a4713f", screen: "#8b9498",
};

const T = 32; // size of a tile on the pre-drawn map

function box(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) {
  c.fillStyle = INK;
  c.beginPath();
  c.roundRect(x + 2, y + 3, w, h, r);
  c.fill();
  c.fillStyle = fill;
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
  c.stroke();
}

/** Floors, walls and furniture never change, so they are drawn once. */
export function drawMap(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = MAP_W * T * 2;
  canvas.height = MAP_H * T * 2;
  const c = canvas.getContext("2d")!;
  c.scale(2, 2);
  c.fillStyle = "#1d1a17";
  c.fillRect(0, 0, MAP_W * T, MAP_H * T);

  const inside = new Set<string>();
  for (const r of [...Object.values(PLACES), ...DOORS])
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) inside.add(`${x},${y}`);

  for (let y = 0; y < MAP_H; y++)
    for (let x = 0; x < MAP_W; x++) {
      if (inside.has(`${x},${y}`)) {
        const tones = FLOOR[placeAt(x, y)];
        c.fillStyle = tones[(x + y) % 2];
        c.fillRect(x * T, y * T, T, T);
      } else {
        const nearFloor = [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => inside.has(`${x + dx},${y + dy}`)));
        if (!nearFloor) continue;
        c.fillStyle = "#d9cdb9";
        c.fillRect(x * T, y * T, T, T);
        if (inside.has(`${x},${y + 1}`)) {
          c.fillStyle = "#a89880";
          c.fillRect(x * T, y * T + T * 0.6, T, T * 0.4);
        }
      }
    }
  // Ink line wherever wall meets floor.
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.beginPath();
  for (const key of inside) {
    const [x, y] = key.split(",").map(Number);
    if (!inside.has(`${x},${y - 1}`)) { c.moveTo(x * T, y * T); c.lineTo((x + 1) * T, y * T); }
    if (!inside.has(`${x},${y + 1}`)) { c.moveTo(x * T, (y + 1) * T); c.lineTo((x + 1) * T, (y + 1) * T); }
    if (!inside.has(`${x - 1},${y}`)) { c.moveTo(x * T, y * T); c.lineTo(x * T, (y + 1) * T); }
    if (!inside.has(`${x + 1},${y}`)) { c.moveTo((x + 1) * T, y * T); c.lineTo((x + 1) * T, (y + 1) * T); }
  }
  c.stroke();

  c.font = "700 20px sans-serif";
  c.textAlign = "center";
  c.fillStyle = "rgb(239 230 216 / 0.22)";
  for (const [id, r] of Object.entries(PLACES)) {
    if (id === "corridor") continue;
    c.fillText(r.name.toUpperCase(), (r.x + r.w / 2) * T, (r.y + r.h - 1.4) * T);
  }

  for (const { kind, x, y, w, h } of FURNITURE) {
    const px = x * T + 3, py = y * T + 3, pw = w * T - 6, ph = h * T - 6;
    if (kind === "tree") {
      c.fillStyle = INK;
      c.beginPath();
      c.arc(px + pw / 2 + 2, py + ph / 2 + 3, pw / 2, 0, 7);
      c.fill();
      c.fillStyle = FURNITURE_COLOR.tree;
      c.strokeStyle = INK;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(px + pw / 2, py + ph / 2, pw / 2, 0, 7);
      c.fill();
      c.stroke();
      c.fillStyle = "#87a663";
      c.beginPath();
      c.arc(px + pw * 0.4, py + ph * 0.38, pw * 0.2, 0, 7);
      c.fill();
      continue;
    }
    box(c, px, py, pw, ph, 5, FURNITURE_COLOR[kind]);
    if (kind === "bed") {
      box(c, px + 6, py + 5, pw - 12, 18, 4, PAPER);
      c.fillStyle = "#7f94a0";
      c.fillRect(px + 2, py + ph * 0.42, pw - 4, ph * 0.56);
    }
    if (kind === "shelf") {
      const books = [ORANGE, "#e4d3a8", LIME, "#8fa6b0", "#d08a5c"];
      for (let i = 0; i < Math.floor(ph / 11); i++) {
        c.fillStyle = books[(i * 3 + x) % books.length];
        c.fillRect(px + 4, py + 4 + i * 11, pw - 8, 8);
      }
    }
    if (kind === "screen")
      for (let i = 0; i < w; i++) {
        c.fillStyle = "#26302f";
        c.fillRect(px + 5 + i * T, py + 4, T - 14, ph - 12);
        c.fillStyle = LIME;
        c.fillRect(px + 8 + i * T, py + 8, 8, 2);
      }
  }
  // The chai pot on the canteen counter.
  box(c, 4 * T + 6, 27 * T + 5, 20, 16, 6, ORANGE);
  return canvas;
}

export type View = { width: number; height: number; dpr: number; /** Pixels per tile, when the default does not suit. */ tile?: number };
export type Stick = { x: number; y: number; dx: number; dy: number } | null;

export function tileSize(view: View): number {
  return view.tile ?? Math.max(30, Math.min(54, view.width / 15, view.height / 11));
}

function figure(c: CanvasRenderingContext2D, x: number, y: number, s: number, hoodie: string, facing: number, bob: number) {
  c.save();
  c.translate(x, y);
  c.fillStyle = "rgb(20 17 15 / 0.45)";
  c.beginPath();
  c.ellipse(0, s * 0.34, s * 0.3, s * 0.11, 0, 0, 7);
  c.fill();
  c.translate(0, -Math.abs(bob) * s * 0.07);
  c.scale(facing, 1);
  c.strokeStyle = INK;
  c.lineWidth = Math.max(1.5, s * 0.05);
  c.fillStyle = "#8a5a35"; // backpack
  c.beginPath();
  c.roundRect(-s * 0.36, -s * 0.08, s * 0.22, s * 0.34, s * 0.07);
  c.fill();
  c.stroke();
  c.fillStyle = hoodie;
  c.beginPath();
  c.roundRect(-s * 0.23, -s * 0.13, s * 0.46, s * 0.46, s * 0.15);
  c.fill();
  c.stroke();
  c.fillStyle = "#c98f63";
  c.beginPath();
  c.arc(0, -s * 0.29, s * 0.22, 0, 7);
  c.fill();
  c.stroke();
  c.fillStyle = INK; // hair, then eyes
  c.beginPath();
  c.arc(0, -s * 0.33, s * 0.21, Math.PI * 0.95, Math.PI * 2.02);
  c.fill();
  c.fillRect(s * 0.02, -s * 0.28, s * 0.045, s * 0.07);
  c.fillRect(s * 0.13, -s * 0.28, s * 0.045, s * 0.07);
  c.restore();
}

function doubt(c: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, calm: boolean) {
  c.save();
  c.translate(x, y + Math.sin(t * 2.4) * s * 0.06);
  c.globalAlpha = calm ? 0.5 : 1;
  c.fillStyle = "#0b0908";
  c.strokeStyle = ORANGE;
  c.lineWidth = Math.max(1.5, s * 0.05);
  c.beginPath();
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const r = s * (0.44 + Math.sin(a * 5 + t * 5) * 0.045 + Math.sin(a * 3 - t * 3.2) * 0.04);
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r * 1.12);
  }
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = PAPER;
  c.font = `700 ${s * 0.5}px sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText("?", 0, s * 0.03);
  c.restore();
}

/** Draw one frame. `dark` is a spare canvas for the night. */
export function drawWorld(
  c: CanvasRenderingContext2D,
  view: View,
  map: HTMLCanvasElement,
  dark: HTMLCanvasElement,
  w: World,
  stick: Stick,
  calmMotion: boolean,
) {
  const { width, height, dpr } = view;
  if (width < 1 || height < 1) return; // Next hides pages you leave, which shrinks them to nothing.
  const s = tileSize(view);
  const camera = (at: number, size: number, limit: number) =>
    limit * s <= size ? (limit * s - size) / 2 : Math.max(0, Math.min(limit * s - size, at * s - size / 2));
  const cx = camera(w.player.x, width, MAP_W), cy = camera(w.player.y, height, MAP_H);
  const sx = (x: number) => x * s - cx, sy = (y: number) => y * s - cy;
  const t = calmMotion ? 0 : w.time;

  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = "#1d1a17";
  c.fillRect(0, 0, width, height);
  c.drawImage(map, -cx, -cy, MAP_W * s, MAP_H * s);

  const target = nearest(w);
  const ring = (x: number, y: number, r: number, color: string) => {
    c.strokeStyle = color;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(sx(x), sy(y), s * r, 0, 7);
    c.stroke();
  };

  for (const p of w.pages) {
    if (p.state !== "missing") continue;
    const lift = Math.sin(t * 3 + p.index) * s * 0.06;
    c.save();
    c.translate(sx(p.x), sy(p.y) + lift);
    c.rotate(-0.12);
    box(c, -s * 0.24, -s * 0.31, s * 0.48, s * 0.62, 3, "#fffdfa");
    c.fillStyle = INK;
    for (let i = 0; i < 4; i++) c.fillRect(-s * 0.15, -s * 0.18 + i * s * 0.11, s * (i === 3 ? 0.16 : 0.3), Math.max(1.5, s * 0.035));
    c.restore();
    if (target?.kind === "page" && target.page === p.index) ring(p.x, p.y, 0.56, LIME);
  }

  figure(c, sx(STATIONS.kabir.x), sy(STATIONS.kabir.y), s, "#8fa6b0", -1, 0);
  if (target?.kind === "station") ring(STATIONS[target.station].x, STATIONS[target.station].y, 0.62, LIME);

  for (const n of w.pings) {
    const x = sx(n.x), y = sy(n.y);
    box(c, x - s * 0.24, y - s * 0.2, s * 0.48, s * 0.34, s * 0.09, PAPER);
    c.fillStyle = ORANGE;
    c.beginPath();
    c.arc(x + s * 0.24, y - s * 0.2, s * 0.1, 0, 7);
    c.fill();
    c.fillStyle = INK;
    for (let i = -1; i <= 1; i++) c.fillRect(x + i * s * 0.12 - 2, y - s * 0.05, 3.5, 3.5);
  }

  const blink = w.time < w.player.safeUntil && !calmMotion && Math.floor(w.time * 10) % 2 === 0;
  c.globalAlpha = blink ? 0.55 : 1;
  figure(c, sx(w.player.x), sy(w.player.y), s, ORANGE, w.player.facing, w.player.moving ? Math.sin(w.time * 14) : 0);
  c.globalAlpha = 1;

  // Night: three hard-edged rings of lamplight, growing with what you have really learned.
  const learned = w.pages.filter((p) => p.state === "learned").length;
  const place = placeAt(w.player.x, w.player.y);
  const night = Math.max(0, Math.min(1, (EXAM_AT - 60 - w.minutes) / 240));
  const lamp = (place === "courtyard" ? 3.9 : 5) + learned * 0.7;
  const pw = Math.ceil(width * dpr), ph = Math.ceil(height * dpr);
  if (dark.width !== pw || dark.height !== ph) {
    dark.width = pw;
    dark.height = ph;
  }
  const d = dark.getContext("2d")!;
  d.setTransform(dpr, 0, 0, dpr, 0, 0);
  d.globalCompositeOperation = "source-over";
  d.clearRect(0, 0, width, height);
  d.fillStyle = `rgb(18 15 13 / ${0.74 + night * 0.16})`;
  d.fillRect(0, 0, width, height);
  d.globalCompositeOperation = "destination-out";
  const light = (x: number, y: number, r: number, strength: number) => {
    d.fillStyle = `rgb(0 0 0 / ${strength})`;
    d.beginPath();
    d.arc(sx(x), sy(y), r * s, 0, 7);
    d.fill();
  };
  for (const [size, strength] of [[1, 0.42], [0.8, 0.5], [0.58, 0.85]]) light(w.player.x, w.player.y, lamp * size, strength);
  for (const p of w.pages) if (p.state === "missing") light(p.x, p.y, 0.95, 0.75);
  light(STATIONS.chai.x, STATIONS.chai.y + 0.6, 2.2, 0.45);
  light(STATIONS.kabir.x, STATIONS.kabir.y, 2, 0.45);
  c.drawImage(dark, 0, 0, width, height);

  // Doubts are drawn over the dark: you always see them coming.
  for (const q of w.doubts) {
    doubt(c, sx(q.x), sy(q.y), s, t + q.page, w.time < q.calmUntil);
    if (target?.kind === "doubt" && target.page === q.page) ring(q.x, q.y, 0.68, LIME);
  }

  // Arrows at the edge point to pages and Doubts off screen.
  const edge = 26;
  const arrow = (x: number, y: number, color: string) => {
    const px = sx(x), py = sy(y);
    if (px > 0 && px < width && py > 0 && py < height) return;
    const ax = Math.max(edge, Math.min(width - edge, px));
    const ay = Math.max(edge + 84, Math.min(height - edge - 84, py));
    c.save();
    c.translate(ax, ay);
    c.rotate(Math.atan2(py - ay, px - ax));
    c.fillStyle = color;
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(12, 0);
    c.lineTo(-7, -9);
    c.lineTo(-7, 9);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
  };
  w.pages.filter((p) => p.state === "missing").forEach((p) => arrow(p.x, p.y, "#fffdfa"));
  w.doubts.forEach((q) => arrow(q.x, q.y, ORANGE));
  if (w.pages.every((p) => p.state === "learned")) arrow(STATIONS.hall.x, STATIONS.hall.y, LIME);

  if (stick) {
    c.strokeStyle = "rgb(239 230 216 / 0.6)";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(stick.x, stick.y, 46, 0, 7);
    c.stroke();
    c.fillStyle = "rgb(239 230 216 / 0.75)";
    c.beginPath();
    c.arc(stick.x + stick.dx * 46, stick.y + stick.dy * 46, 19, 0, 7);
    c.fill();
  }
}

