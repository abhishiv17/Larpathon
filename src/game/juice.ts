import type { PageState, World, WorldEvent } from "./world.ts";

/**
 * Game feel that the rules never see: screen shake and bits of paper.
 * It only watches the world, so it cannot change how a run plays out.
 */

type Bit = { x: number; y: number; vx: number; vy: number; spin: number; turn: number; life: number; ttl: number; color: string };

export type Juice = {
  /** How hard the screen is shaking, 0 to 1. Fades on its own. */
  shake: number;
  bits: Bit[];
  /** Each page's state last frame, to notice the moment one changes. */
  seen: PageState[];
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
  return { shake: 0, bits: [], seen: [] };
}

function burst(j: Juice, x: number, y: number, color: string, count: number, speed: number) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.6;
    const v = speed * (0.6 + Math.random() * 0.6);
    const ttl = 0.55 + Math.random() * 0.35;
    j.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, spin: Math.random() * 6, turn: (Math.random() - 0.5) * 14, life: ttl, ttl, color });
  }
}

/**
 * Call once a frame, after the world steps. While paused it only lets the bits settle,
 * so a page you skimmed in a panel bursts once the panel closes and you can see it.
 */
export function react(j: Juice, w: World, events: WorldEvent[], dt: number, calm: boolean, paused: boolean) {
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
