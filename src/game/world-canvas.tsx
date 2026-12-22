"use client";

import { useEffect, useRef } from "react";
import { cameraAt, drawMap, drawWorld, STICK, type Stick, type View } from "./draw";
import { createJuice, react } from "./juice";
import { STATIONS } from "./map";
import { planWalk, steer, type Point } from "./path";
import { nearest, step, type World, type WorldEvent } from "./world";

const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

/** Shorter than this is a click or a tap; longer is holding on. */
const TAP_MS = 400;

/** The spot of whatever E would use now. */
function targetSpot(world: World): Point | undefined {
  const target = nearest(world);
  if (!target) return;
  if (target.kind === "station") return STATIONS[target.station];
  return target.kind === "page" ? world.pages[target.page] : world.doubts.find((d) => d.page === target.page);
}

/** Runs the world and draws it. Stops the clock, but keeps drawing, while paused. */
export function WorldCanvas({ world, paused, small = false, scoreOf, onEvents, onTick, onAction, onPause }: {
  world: World;
  paused: boolean;
  /** Part of a page instead of the whole screen: zoom to about one room. */
  small?: boolean;
  /** The score the HUD shows, so the numbers that pop up always add up to it. */
  scoreOf: (world: World) => number;
  onEvents: (events: WorldEvent[]) => void;
  /** Several times a second, for the HUD. */
  onTick: () => void;
  onAction: () => void;
  onPause?: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ paused, scoreOf, onEvents, onTick, onAction, onPause });
  useEffect(() => {
    live.current = { paused, scoreOf, onEvents, onTick, onAction, onPause };
  });

  useEffect(() => {
    const el = canvas.current!;
    const c = el.getContext("2d")!;
    const map = drawMap();
    const dark = document.createElement("canvas");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const held = new Set<string>();
    const juice = createJuice();
    const view: View = { width: 1, height: 1, dpr: 1 };
    const thumbs = window.matchMedia("(pointer: coarse)");
    let stick: (NonNullable<Stick> & { id: number }) | null = null;
    /** The mouse button or finger that is down, where it is now, and whether it landed on something you can use. */
    let press: { id: number; mouse: boolean; at: number; from: Point; x: number; y: number; moved: boolean; use: boolean } | null = null;
    let path: Point[] = [];
    let frame = 0, last = performance.now(), ticked = 0;

    const resize = () => {
      const r = el.getBoundingClientRect();
      Object.assign(view, { width: r.width, height: r.height, dpr: Math.min(2, window.devicePixelRatio || 1) });
      if (small) view.tile = Math.max(28, Math.min(54, r.width / 11, r.height / 9));
      el.width = Math.round(r.width * view.dpr);
      el.height = Math.round(r.height * view.dpr);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();

    const toCampus = (at: Point): Point => {
      const { s, cx, cy } = cameraAt(view, world.player);
      return { x: (at.x + cx) / s, y: (at.y + cy) / s };
    };
    const overTarget = (at: Point) => {
      const spot = targetSpot(world), p = toCampus(at);
      return spot !== undefined && Math.hypot(spot.x - p.x, spot.y - p.y) < 0.9;
    };
    /** On phones the joystick waits in the corner. Drag anywhere else and it comes to your thumb. */
    const restingStick = () => ({ x: STICK + 22, y: view.height - STICK - 26, dx: 0, dy: 0 });

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      let events: WorldEvent[] = [];
      if (live.current.paused) {
        held.clear();
        stick = press = null;
        path = [];
      } else {
        if (held.size || stick) path = [];
        else if (press?.mouse && !press.use && now - press.at > TAP_MS) path = planWalk(world.player, toCampus(press)); // Follow the cursor.
        const input = stick ? { x: stick.dx, y: stick.dy } : steer(path, world.player);
        const { x } = world.player;
        for (const code of held) {
          input.x += KEYS[code][0];
          input.y += KEYS[code][1];
        }
        events = step(world, input, dt);
        // A guard sent you back: stop, or the walk would march you into the same red light again.
        if (Math.abs(world.player.x - x) > 0.5) {
          path = [];
          press = null;
        }
        if (events.length) live.current.onEvents(events);
      }
      // Runs while paused too: a page you skim in a panel bursts the moment the panel closes.
      react(juice, world, live.current.scoreOf(world), events, dt, calm.matches, live.current.paused);
      drawWorld(c, view, map, dark, world, stick ?? (thumbs.matches && !live.current.paused ? restingStick() : null), calm.matches, juice, path.at(-1));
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
      } else if (e.code === "Escape" && !e.repeat && live.current.onPause) {
        e.preventDefault(); // Or the browser uses the same press to close the panel this opens.
        live.current.onPause();
      }
    };
    const up = (e: KeyboardEvent) => held.delete(e.code);
    const blur = () => {
      held.clear();
      stick = press = null;
      path = [];
    };
    const place = (e: PointerEvent): Point => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const tilt = (to: Point) => {
      if (!stick) return;
      const dx = (to.x - stick.x) / STICK, dy = (to.y - stick.y) / STICK;
      const scale = Math.max(1, Math.hypot(dx, dy));
      stick.dx = dx / scale;
      stick.dy = dy / scale;
    };
    const pointerDown = (e: PointerEvent) => {
      if (press || live.current.paused || e.button !== 0) return;
      const at = place(e), mouse = e.pointerType !== "touch";
      press = { id: e.pointerId, mouse, at: performance.now(), from: at, ...at, moved: false, use: overTarget(at) };
      el.setPointerCapture(e.pointerId);
      if (mouse) {
        path = press.use ? [] : planWalk(world.player, toCampus(at));
        return;
      }
      const rest = restingStick();
      const onStick = Math.hypot(at.x - rest.x, at.y - rest.y) < STICK + 14;
      stick = { ...(onStick ? rest : at), id: e.pointerId, dx: 0, dy: 0 };
      if (onStick) {
        press.use = false;
        tilt(at);
      }
    };
    const pointerMove = (e: PointerEvent) => {
      const at = place(e);
      if (press?.id === e.pointerId) {
        press.moved ||= Math.hypot(at.x - press.from.x, at.y - press.from.y) > 10;
        if (press.mouse) Object.assign(press, at);
      } else if (e.pointerType !== "touch") el.style.cursor = !live.current.paused && overTarget(at) ? "pointer" : "";
      if (stick?.id === e.pointerId) tilt(at);
    };
    const pointerUp = (e: PointerEvent) => {
      if (press?.id === e.pointerId) {
        const tap = e.type === "pointerup" && !press.moved && performance.now() - press.at <= TAP_MS;
        if (!tap && press.mouse) path = []; // You were leading the way, so letting go stops you.
        const use = press.use && !live.current.paused && e.type === "pointerup" && !press.moved;
        press = null;
        if (use) live.current.onAction();
      }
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
  }, [world, small]);

  return <canvas ref={canvas} className="world" role="img" aria-label="The campus at night, seen from above" />;
}
