"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { clockText } from "@/game/world";

/** The page is one night. Each section says what time it is; scrolling moves the clock between them. */
export function NightClock() {
  const [minutes, setMinutes] = useState(-60);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const line = window.innerHeight * 0.45;
      const stops = [...document.querySelectorAll<HTMLElement>("[data-minutes]")].map((el) => ({
        top: el.getBoundingClientRect().top,
        at: Number(el.dataset.minutes),
      }));
      if (!stops.length) return;
      stops[0].top = line - window.scrollY; // The night starts at the very top of the page.
      const next = stops.findIndex((s) => s.top > line);
      if (next < 1) return setMinutes(next === 0 ? stops[0].at : stops[stops.length - 1].at);
      const from = stops[next - 1], to = stops[next];
      setMinutes(Math.round(from.at + ((to.at - from.at) * (line - from.top)) / (to.top - from.top)));
    };
    const queue = () => {
      frame ||= requestAnimationFrame(read);
    };
    queue();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, []);

  return (
    <header className="home-bar">
      <span className="home-clock mono" aria-hidden="true">{clockText(minutes)}</span>
      <Link className="button primary" href="/play">Play</Link>
    </header>
  );
}
