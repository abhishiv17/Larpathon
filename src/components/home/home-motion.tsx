"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** Even scrolling, so the night passes at a steady pace, and the guide's windows light up as you reach them. */
export function HomeMotion() {
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // A jump takes a second, however much of the night it skips.
      const lenis = new Lenis({ autoRaf: false, anchors: { duration: 1, easing: (t) => 1 - (1 - t) ** 3 } });
      const run = (seconds: number) => lenis.raf(seconds * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(run);

      const windows = ".guide-window canvas";
      gsap.set(windows, { opacity: 0.12 });
      ScrollTrigger.batch(windows, {
        start: "top 88%",
        once: true,
        onEnter: (lit) => gsap.to(lit, { opacity: 1, duration: 0.3, stagger: 0.07, ease: "power2.out" }),
      });
      return () => {
        gsap.ticker.remove(run);
        lenis.destroy();
      };
    });
  });
  return null;
}
