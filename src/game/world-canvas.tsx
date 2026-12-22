"use client";

import { useEffect, useRef } from "react";
import { drawMap, drawWorld, type Stick } from "./draw";
import { createJuice, react } from "./juice";
import { step, type World, type WorldEvent } from "./world";

const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

/** Runs the world and draws it. Stops the clock, but keeps drawing, while paused. */
export function WorldCanvas({ world, paused, scoreOf, onEvents, onTick, onAction }: {
  world: World;
  paused: boolean;
  /** The score the HUD shows, so the numbers that pop up always add up to it. */
  scoreOf: (world: World) => number;
  onEvents: (events: WorldEvent[]) => void;
  /** Several times a second, for the HUD. */
  onTick: () => void;
  onAction: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ paused, scoreOf, onEvents, onTick, onAction });
  useEffect(() => {
    live.current = { paused, scoreOf, onEvents, onTick, onAction };
  });

  useEffect(() => {
    const el = canvas.current!;
    const c = el.getContext("2d")!;
    const map = drawMap();
    const dark = document.createElement("canvas");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const held = new Set<string>();
    const juice = createJuice();
    const view = { width: 1, height: 1, dpr: 1 };
    let stick: (NonNullable<Stick> & { id: number }) | null = null;
    let frame = 0, last = performance.now(), ticked = 0;

    const resize = () => {
      const r = el.getBoundingClientRect();
      Object.assign(view, { width: r.width, height: r.height, dpr: Math.min(2, window.devicePixelRatio || 1) });
      el.width = Math.round(r.width * view.dpr);
      el.height = Math.round(r.height * view.dpr);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      let events: WorldEvent[] = [];
      if (live.current.paused) {
        held.clear();
        stick = null;
      } else {
        const input = { x: stick?.dx ?? 0, y: stick?.dy ?? 0 };
        for (const code of held) {
          input.x += KEYS[code][0];
          input.y += KEYS[code][1];
        }
        events = step(world, input, dt);
        if (events.length) live.current.onEvents(events);
      }
      // Runs while paused too: a page you skim in a panel bursts the moment the panel closes.
      react(juice, world, live.current.scoreOf(world), events, dt, calm.matches, live.current.paused);
      drawWorld(c, view, map, dark, world, stick, calm.matches, juice);
      if (now - ticked > 120) {
        ticked = now;
        live.current.onTick();
      }
    };
    frame = requestAnimationFrame(loop);

    const down = (e: KeyboardEvent) => {
      if (live.current.paused || e.ctrlKey || e.metaKey || e.altKey) return;
      if (KEYS[e.code]) {
        e.preventDefault();
        held.add(e.code);
      } else if (e.code === "KeyE" && !e.repeat) {
        e.preventDefault();
        live.current.onAction();
      }
    };
    const up = (e: KeyboardEvent) => held.delete(e.code);
    const blur = () => held.clear();
    const pointerDown = (e: PointerEvent) => {
      if (stick || live.current.paused) return;
      const r = el.getBoundingClientRect();
      stick = { id: e.pointerId, x: e.clientX - r.left, y: e.clientY - r.top, dx: 0, dy: 0 };
      el.setPointerCapture(e.pointerId);
    };
    const pointerMove = (e: PointerEvent) => {
      if (stick?.id !== e.pointerId) return;
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - r.left - stick.x) / 46, dy = (e.clientY - r.top - stick.y) / 46;
      const scale = Math.max(1, Math.hypot(dx, dy));
      stick.dx = dx / scale;
      stick.dy = dy / scale;
    };
    const pointerUp = (e: PointerEvent) => {
      if (stick?.id === e.pointerId) stick = null;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    el.addEventListener("pointerdown", pointerDown);
    el.addEventListener("pointermove", pointerMove);
    el.addEventListener("pointerup", pointerUp);
    el.addEventListener("pointercancel", pointerUp);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      el.removeEventListener("pointerdown", pointerDown);
      el.removeEventListener("pointermove", pointerMove);
      el.removeEventListener("pointerup", pointerUp);
      el.removeEventListener("pointercancel", pointerUp);
    };
  }, [world]);

  return <canvas ref={canvas} className="world" role="img" aria-label="The campus at night, seen from above" />;
}
