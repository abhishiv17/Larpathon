"use client";

import { useEffect, useRef } from "react";
import { type Actor, drawMap, drawWindow } from "@/game/draw";

const SIZE = 88;
let campus: HTMLCanvasElement | undefined;

/** Drawn by the game itself, so the guide always looks like the thing you will meet. */
export function GuideWindow({ x, y, tiles = 2.4, actor }: { x: number; y: number; tiles?: number; actor?: Actor }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    el.width = el.height = SIZE * dpr;
    const c = el.getContext("2d")!;
    c.scale(dpr, dpr);
    drawWindow(c, (campus ??= drawMap()), { x, y }, SIZE, tiles, actor);
  }, [x, y, tiles, actor]);
  return <span className="guide-window" aria-hidden="true"><canvas ref={canvas} /></span>;
}
