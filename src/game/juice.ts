import type { PageState, World, WorldEvent } from "./world.ts";

/**
 * Game feel that the rules never see: screen shake, bits of paper, and numbers that pop up.
 * It only watches the world, so it cannot change how a run plays out.
 */

type Bit = { x: number; y: number; vx: number; vy: number; spin: number; turn: number; life: number; ttl: number; color: string };

/** A number that floats up from the player: points, focus or minutes, won or lost. */
type Pop = { text: string; good: boolean; row: number; life: number };
type Totals = { score: number; focus: number; minutes: number; sleeps: number };

export type Juice = {
  /** How hard the screen is shaking, 0 to 1. Fades on its own. */
  shake: number;
  bits: Bit[];
  /** Each page's state last frame, to notice the moment one changes. */
  seen: PageState[];
  pops: Pop[];
  /** Last frame's numbers, to notice a jump. */
  totals: Totals | null;
  /** Seconds the focus bar stays over the player's head after a hit. */
  hurt: number;
};

/** How hard each event shakes the screen. Bigger means it hurt more. */
const SHAKE: Partial<Record<WorldEvent, number>> = {
  touched: 0.9, // a Doubt got you
  stopped: 0.6, // ran a red light
  barked: 0.5, // the dog at the back door
  jammed: 0.25, // stuck in the rush-hour crowd
};

const PAPER = "#fffdfa", ORANGE = "#f26532", LIME = "#b8e86b";

export function createJuice(): Juice {
  return { shake: 0, bits: [], seen: [], pops: [], totals: null, hurt: 0 };
}

function burst(j: Juice, x: number, y: number, color: string, count: number, speed: number) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.6;
    const v = speed * (0.6 + Math.random() * 0.6);
    const ttl = 0.55 + Math.random() * 0.35;
    j.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, spin: Math.random() * 6, turn: (Math.random() - 0.5) * 14, life: ttl, ttl, color });
  }
}

const POP_SECONDS = 1.6;
const signed = (n: number) => `${n > 0 ? "+" : "−"}${Math.abs(Math.round(n))}`;

/** Jumps become numbers. Slow drains, like the clock itself, are too small per frame to count. */
function notice(j: Juice, now: Totals) {
  const was = j.totals;
  if (!was) return;
  const fresh: Omit<Pop, "row" | "life">[] = [];
  const score = now.score - was.score, focus = now.focus - was.focus, minutes = now.minutes - was.minutes;
  if (score !== 0) fresh.push({ text: signed(score), good: score > 0 });
  // Falling asleep refills some focus, which is not a prize.
  if (Math.abs(focus) >= 3 && now.sleeps === was.sleeps) fresh.push({ text: `${signed(focus)} focus`, good: focus > 0 });
  if (minutes >= 0.9) fresh.push({ text: `${signed(-minutes)} min`, good: false });
  if (focus <= -3) j.hurt = 2;
  if (!fresh.length) return;
  // New numbers push older ones down, so they never overlap.
  for (const p of j.pops) p.row += fresh.length;
  fresh.forEach((p, row) => j.pops.push({ ...p, row, life: POP_SECONDS }));
}

/**
 * Call once a frame, after the world steps. While paused it only lets the bits settle,
 * so a page you skimmed in a panel bursts once the panel closes and you can see it.
 */
export function react(j: Juice, w: World, score: number, events: WorldEvent[], dt: number, calm: boolean, paused: boolean) {
  if (calm) {
    j.shake = 0;
    j.bits.length = 0;
  } else if (paused) {
    // Keep `seen` as it was before the panel opened.
  } else {
    for (const e of events) j.shake = Math.max(j.shake, SHAKE[e] ?? 0);
    // Pages that just changed: paper flies when you pick one up, orange smoke when it turns into a Doubt.
    w.pages.forEach((p, i) => {
      const was = j.seen[i];
      if (was === undefined || was === p.state) return;
      if (was === "missing") burst(j, p.x, p.y, p.state === "learned" ? LIME : PAPER, 10, 3.2);
      if (p.state === "doubt") burst(j, p.x, p.y, ORANGE, 14, 4);
    });
  }
  if (!paused || calm) j.seen = w.pages.map((p) => p.state);

  // Numbers are information, so they appear with reduced motion too; they just hold still.
  if (!paused) {
    const now = { score, focus: w.focus, minutes: w.minutes, sleeps: w.sleeps };
    notice(j, now);
    j.totals = now;
    j.hurt = Math.max(0, j.hurt - dt);
    for (const p of j.pops) p.life -= dt;
    j.pops = j.pops.filter((p) => p.life > 0);
  }

  j.shake = Math.max(0, j.shake - dt * 2.6);
  for (const b of j.bits) {
    b.life -= dt;
    b.vy += dt * 7; // gravity, in tiles per second squared
    b.vx *= 1 - dt * 2;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.spin += b.turn * dt;
  }
  j.bits = j.bits.filter((b) => b.life > 0);
}

/** How far to nudge the camera this frame, in pixels. Squared so small shakes stay small. */
export function shakeOffset(j: Juice, s: number, time: number): [number, number] {
  const k = j.shake * j.shake * s * 0.28;
  return [Math.sin(time * 71) * k, Math.cos(time * 53) * k];
}

/** Below this, you are close to falling asleep. */
export const LOW_FOCUS = 30;

/** Your focus, over your head, where you are already looking: after a hit, or when it is nearly gone. */
export function drawFocus(c: CanvasRenderingContext2D, j: Juice, focus: number, x: number, y: number, s: number) {
  if (j.hurt <= 0 && focus > LOW_FOCUS) return;
  const w = s * 0.9, h = s * 0.15, left = x - w / 2, top = y - s * 0.78;
  c.fillStyle = "#14110f";
  c.fillRect(left - 2, top - 2, w + 4, h + 4);
  c.fillStyle = "#4f4339";
  c.fillRect(left, top, w, h);
  c.fillStyle = focus <= LOW_FOCUS ? ORANGE : PAPER;
  c.fillRect(left, top, (w * Math.max(0, focus)) / 100, h);
}

/** Beside the player, not above: the clock and Tikku's speech bubble cover the top of the screen. */
export function drawPops(c: CanvasRenderingContext2D, j: Juice, x: number, y: number, s: number, width: number, calm: boolean) {
  const size = Math.max(15, s * 0.4);
  c.save();
  c.font = `800 ${size}px sans-serif`;
  const flip = x + s * 0.6 + size * 5.5 > width; // no room on the right
  c.textAlign = flip ? "right" : "left";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.lineWidth = size * 0.32;
  c.strokeStyle = "#14110f";
  for (const p of j.pops) {
    const age = POP_SECONDS - p.life;
    const top = y - s * 0.3 + p.row * size * 1.15 - (calm ? 0 : age * s * 0.35);
    const scale = calm ? 1 : 1 + Math.max(0, 0.16 - age) * 3; // lands big, then settles
    c.globalAlpha = Math.min(1, p.life * 2.5);
    c.save();
    c.translate(x + (flip ? -0.6 : 0.6) * s, top);
    c.scale(scale, scale);
    c.strokeText(p.text, 0, 0);
    c.fillStyle = p.good ? LIME : "#ff9d77";
    c.fillText(p.text, 0, 0);
    c.restore();
  }
  c.restore();
}

export function drawBits(c: CanvasRenderingContext2D, j: Juice, sx: (x: number) => number, sy: (y: number) => number, s: number) {
  for (const b of j.bits) {
    c.save();
    c.globalAlpha = Math.min(1, (b.life / b.ttl) * 1.6);
    c.translate(sx(b.x), sy(b.y));
    c.rotate(b.spin);
    c.fillStyle = b.color;
    c.strokeStyle = "#14110f";
    c.lineWidth = 1.5;
    c.beginPath();
    c.rect(-s * 0.07, -s * 0.09, s * 0.14, s * 0.18);
    c.fill();
    c.stroke();
    c.restore();
  }
}
