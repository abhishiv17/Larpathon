"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FocusBar } from "@/components/hud";
import { Gauge } from "@/components/game-ui";
import { Narrator } from "@/components/narrator";
import { liveScore } from "@/game/result";
import { LINES } from "@/game/tikku";
import { createWorld, explained, feelsReady, nearest, resume, RULES, skim, SLEEPS_ALLOWED, type World } from "@/game/world";
import { WorldCanvas } from "@/game/world-canvas";

/** One page on your own floor, under the real rules, with nothing at stake. */
function newRoom(): World {
  const w = createWorld("hour", "practice", 1);
  w.pings = [];
  w.dogs = [];
  Object.assign(w.pages[0], { x: 7.6, y: 8.4 });
  return w;
}

/** Practice never ends in sleep, rush hour or an exam. Focus comes back too slowly to pop up as a prize. */
function keepGoing(w: World) {
  if (w.focus < 20) w.focus += 2;
  w.minutes = Math.min(w.minutes, RULES.hour.rushAt - 10);
}

const QUESTION = "Why does the Calvin cycle stop soon after dark?"; // From the built-in photosynthesis notes.
const { skim: skimMinutes, explain: explainMinutes } = RULES.hour.cost;

function read(w: World) {
  const target = nearest(w);
  return {
    focus: Math.round(w.focus),
    feels: feelsReady(w),
    page: w.pages[0].state,
    near: target?.kind === "page" || target?.kind === "doubt" ? target.kind : null,
  };
}

export function Practice() {
  const [world, setWorld] = useState(newRoom);
  const [now, setNow] = useState(() => read(world));
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const [card, setCard] = useState<"choose" | "explain" | null>(null);
  const [reached, setReached] = useState(false);
  const [haunted, setHaunted] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const learned = now.page === "learned";

  // Off screen, nothing runs and the keys go back to the page.
  useEffect(() => {
    const sight = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (!entry.isIntersecting) setPlaying(false);
    });
    sight.observe(stage.current!);
    return () => sight.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    const stop = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !stage.current?.contains(e.target as Node)) setPlaying(false);
    };
    window.addEventListener("keydown", stop);
    window.addEventListener("pointerdown", stop);
    window.addEventListener("focusin", stop);
    return () => {
      window.removeEventListener("keydown", stop);
      window.removeEventListener("pointerdown", stop);
      window.removeEventListener("focusin", stop);
    };
  }, [playing]);

  // The button you pressed is gone, so keep focus inside the room.
  useEffect(() => {
    if (playing) (stage.current?.querySelector<HTMLElement>(".practice-card") ?? stage.current)?.focus({ preventScroll: true });
  }, [playing, card, learned]);

  function tick() {
    keepGoing(world);
    const next = read(world);
    if (next.near === "page") setReached(true);
    setNow(next);
  }

  function act() {
    if (!playing || card) return;
    const target = nearest(world);
    if (target?.kind === "page") setCard("choose");
    if (target?.kind === "doubt") setCard("explain");
  }

  function finish() {
    resume(world);
    setCard(null);
    setNow(read(world));
  }

  function doSkim() {
    skim(world, 0);
    setHaunted(true);
    finish();
  }

  function answer(right: boolean) {
    explained(world, 0, right);
    if (!right) setHaunted(true);
    finish();
  }

  function again() {
    const fresh = newRoom();
    setWorld(fresh);
    setNow(read(fresh));
    setCard(null);
    setReached(false);
    setHaunted(false);
    setPlaying(true);
  }

  const line = learned ? (haunted ? LINES.practiceBeaten : LINES.practiceLearned)
    : card === "choose" ? LINES.practiceChoose
    : card === "explain" ? LINES.practiceExplain
    : now.page === "skimmed" ? LINES.practiceSkimmed
    : now.page === "doubt" ? LINES.practiceWrong
    : !playing ? LINES.practice
    : now.near ? LINES.practiceNear : LINES.practiceWalk;

  const steps = [
    { text: "Walk to the page", done: reached },
    { text: "Pick it up", done: card !== null || now.page !== "missing" },
    { text: "Skim it or explain it", done: now.page !== "missing" },
    { text: learned && !haunted ? "No Doubt to clear: you explained it" : "Clear the Doubt that follows you", done: learned },
  ];
  const current = steps.findIndex((s) => !s.done);

  return (
    <>
      <div className="practice-stage" ref={stage} tabIndex={-1} role="group" aria-label="Practice room" data-on={playing || undefined}>
        {visible && (
          <WorldCanvas small world={world} paused={!playing || card !== null || learned} scoreOf={(w) => liveScore(w, [])}
            onEvents={() => {}} onTick={tick} onAction={act} />
        )}
        <div className="practice-meters">
          <FocusBar focus={now.focus} sleepsLeft={SLEEPS_ALLOWED} />
          <Gauge label="Feels ready" value={now.feels} tone="claimed" />
        </div>
        {!playing && !learned && (
          <button type="button" className="button primary practice-start" onClick={() => setPlaying(true)}>
            {reached ? "Carry on" : "Start practising"}
          </button>
        )}
        {playing && !card && now.near && !learned && (
          <button type="button" className="button primary practice-start practice-act" onClick={act} aria-keyshortcuts="E">
            {now.near === "page" ? "Pick up the page" : "Face the Doubt"} <kbd aria-hidden="true">E</kbd>
          </button>
        )}
        {playing && card && (
          <div className="card practice-card" tabIndex={-1} role="group" aria-label={card === "choose" ? "You found a page" : "Explain it"}>
            {card === "choose" ? (
              <>
                <h3>You found a page</h3>
                <div className="practice-options">
                  <button type="button" className="button" onClick={doSkim}>Skim it <span>{skimMinutes} minutes</span></button>
                  <button type="button" className="button" onClick={() => setCard("explain")}>Explain it <span>{explainMinutes} minutes</span></button>
                </div>
              </>
            ) : (
              <>
                <h3>{QUESTION}</h3>
                <div className="practice-options">
                  <button type="button" className="button" onClick={() => answer(false)}>“I’ve read this one. Something about chloroplasts?”</button>
                  <button type="button" className="button" onClick={() => answer(true)}>“It runs on ATP and NADPH, and making those takes light.”</button>
                </div>
              </>
            )}
          </div>
        )}
        {learned && (
          <div className="practice-start practice-done">
            <Link className="button primary" href="/play">Play for real</Link>
            <button type="button" className="button" onClick={again}>Practise again</button>
          </div>
        )}
      </div>
      <div className="practice-side">
        <dl className="practice-keys for-mouse">
          <div>
            <dt>Walk</dt>
            <dd><span className="keys"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span> or arrow keys, or click where to go</dd>
          </div>
          <div><dt>Use</dt><dd><span className="keys"><kbd>E</kbd></span> or click it</dd></div>
        </dl>
        <dl className="practice-keys for-touch">
          <div><dt>Walk</dt><dd><span className="mini-stick" aria-hidden="true" /> Push the joystick</dd></div>
          <div><dt>Use</dt><dd>Tap the orange button</dd></div>
        </dl>
        <ol className="practice-steps">
          {steps.map(({ text, done }, i) => (
            <li key={i} data-done={done || undefined} aria-current={i === current ? "step" : undefined}>
              <span className="practice-mark" aria-hidden="true">{done ? null : i + 1}</span>
              <span>{text}{done && <span className="sr-only"> (done)</span>}</span>
            </li>
          ))}
        </ol>
        <Narrator size="small" live {...line} fuse={learned ? 0.9 : 0.75} minutes={480} />
      </div>
    </>
  );
}
