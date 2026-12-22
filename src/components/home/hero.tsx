"use client";

import Link from "next/link";
import { useState } from "react";
import { Narrator } from "@/components/narrator";
import { LINES } from "@/game/tikku";
import { CampusScene } from "./campus-scene";

export function Hero() {
  const [felt, setFelt] = useState(0);
  return (
    <section className="home-hero" data-minutes={-60}>
      <div className="home-hero-scene">
        <CampusScene scene="night" onFeelsReady={setFelt}
          label="The game: a student walks a dark campus by lamplight, skimming pages while Doubts gather behind them." />
      </div>
      <div className="home-hero-text">
        <h1>The exam is at 9 AM.</h1>
        <p>
          You reread your notes, feel ready, then go blank. In this game, everything you only think you know
          comes back to hunt you.
        </p>
        <div className="actions">
          <Link className="button primary home-play" href="/play">Play now</Link>
          <a className="button home-quiet" href="#how">How to play</a>
        </div>
        <Narrator size="large" {...(felt > 0 ? LINES.skimmed : LINES.intro)} fuse={1} minutes={-60} lineKey={felt > 0 ? 1 : 0} />
        <div className="gauge gauge-claimed home-felt">
          <label htmlFor="home-felt"><span>Feels ready</span><span className="mono">{felt}%</span></label>
          <meter id="home-felt" min={0} max={100} value={felt} />
        </div>
      </div>
    </section>
  );
}
