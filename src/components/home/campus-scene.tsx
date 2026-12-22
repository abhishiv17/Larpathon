"use client";

import { useEffect, useRef } from "react";
import { drawMap, drawWorld, type View } from "@/game/draw";
import { lightAt } from "@/game/rush";
import { SIGNALS } from "@/game/map";
import { createWorld, feelsReady, skim, step, type World } from "@/game/world";

type SceneName = "night" | "skim" | "doubt" | "kabir" | "rush";

/** A lap of the corridor and courtyard, with a page on three of its sides. */
const LAP = [{ x: 26.5, y: 13.5 }, { x: 26.5, y: 20.5 }, { x: 19.3, y: 20.5 }, { x: 19.3, y: 13.5 }];
const PAGES = [{ x: 26.5, y: 17.5 }, { x: 22.5, y: 20.5 }, { x: 19.3, y: 17.5 }];
const PACE = 0.56; // A tired walk: Doubts keep up but rarely catch you.
const REPLAY_AFTER = 14;

/** The map is large and never changes, so every scene shares one. */
let campus: HTMLCanvasElement | undefined;

function setUp(scene: SceneName): World {
  const w = createWorld("night", "homepage", 3);
  w.pings = [];
  w.pages.forEach((p, i) => Object.assign(p, PAGES[i]));
  w.time = 1;
  const doubtAt = (page: number, x: number, y: number) => w.doubts.push({ page, x, y, calmUntil: 0 });
  if (scene === "night") Object.assign(w.player, LAP[0]);
  // The stills show one moment, without arrows to pages elsewhere.
  else w.pages.forEach((p) => (p.state = "skimmed"));
  if (scene === "skim") {
    Object.assign(w.player, { x: 28, y: 8.6 });
    Object.assign(w.pages[0], { x: 29, y: 8.4, state: "missing" });
  }
  if (scene === "doubt") {
    w.minutes = 75;
    Object.assign(w.player, { x: 22, y: 13.6, facing: -1, moving: true });
    doubtAt(0, 24, 13.1);
    doubtAt(1, 25.4, 14.6);
    doubtAt(2, 23.6, 11.4);
  }
  if (scene === "rush") {
    Object.assign(w.player, { x: 1, y: 13.5 });
    w.minutes = w.rules.rushAt;
    for (let i = 0; i < 30 * 13; i++) step(w, { x: 0, y: 0 }, 1 / 30); // Let the corridor fill up.
    Object.assign(w.player, { x: 27.6, y: 13.9, safeUntil: 0 });
    w.minutes = w.rules.rushAt + 60;
  }
  if (scene === "kabir") {
    w.minutes = 210;
    Object.assign(w.player, { x: 14.2, y: 4.9 });
  }
  return w;
}

/** The real game renderer. "night" and "rush" move; the others are single moments. */
export function CampusScene({ scene, label, onFeelsReady }: {
  scene: SceneName;
  label: string;
  onFeelsReady?: (percent: number) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const report = useRef(onFeelsReady);
  useEffect(() => {
    report.current = onFeelsReady;
  });

  useEffect(() => {
    const el = canvas.current!;
    const c = el.getContext("2d")!;
    const map = (campus ??= drawMap());
    const dark = document.createElement("canvas");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const view: View = { width: 1, height: 1, dpr: 1 };
    const moving = (scene === "night" || scene === "rush") && !calm;
    let world = setUp(scene);
    let corner = 1, doneAt = 0, felt = -1, frame = 0, last = 0;

    const draw = () => drawWorld(c, view, map, dark, world, null, !moving);
    const tell = () => {
      const now = feelsReady(world);
      if (now !== felt) report.current?.((felt = now));
    };

    if (scene === "night" && calm) {
      // One still that tells the same story: everything skimmed, everything following.
      world = setUp("doubt");
      Object.assign(world.player, { x: 23, y: 15.8 });
      tell();
    }

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (scene === "rush") {
        step(world, { x: 0, y: 0 }, dt);
        world.focus = 100;
        world.minutes = world.rules.rushAt + 60;
        return draw();
      }
      const p = world.player;
      const to = LAP[corner];
      const dx = to.x - p.x, dy = to.y - p.y, gap = Math.hypot(dx, dy);
      // The hero student is careful: they wait for the green.
      const light = SIGNALS.findIndex((x) => p.y < 15 && to.x > p.x && x > p.x && x - p.x < 0.6);
      const waiting = light !== -1 && lightAt(light, world.time) !== "green";
      if (gap < 0.15) corner = (corner + 1) % LAP.length;
      else step(world, waiting ? { x: 0, y: 0 } : { x: (dx / gap) * PACE, y: (dy / gap) * PACE }, dt);
      const page = world.pages.find((q) => q.state === "missing" && Math.hypot(q.x - p.x, q.y - p.y) < 0.4);
      if (page) skim(world, page.index);
      world.focus = 100;
      world.minutes = world.rules.startsAt;
      if (!doneAt && world.pages.every((q) => q.state !== "missing")) doneAt = world.time;
      if (doneAt && world.time - doneAt > REPLAY_AFTER) {
        world = setUp(scene);
        corner = 1;
        doneAt = 0;
      }
      tell();
      draw();
    };

    const resize = () => {
      const r = el.getBoundingClientRect();
      Object.assign(view, { width: r.width, height: r.height, dpr: Math.min(2, window.devicePixelRatio || 1) });
      view.tile = scene === "night" ? Math.max(r.width / 34, r.height / 22) : scene === "rush" ? Math.max(r.width / 30, r.height / 8) : Math.max(r.width / 13, r.height / 9);
      el.width = Math.round(r.width * view.dpr);
      el.height = Math.round(r.height * view.dpr);
      draw();
    };
    const sizes = new ResizeObserver(resize);
    sizes.observe(el);

    // Nothing runs while the scene is off screen.
    const sight = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (!entry.isIntersecting || !moving) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    });
    sight.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
    };
  }, [scene]);

  return <canvas ref={canvas} role="img" aria-label={label} />;
}
