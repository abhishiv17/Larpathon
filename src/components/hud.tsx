"use client";

import type { HudProps } from "@/game/ui-types";
import { LOW_FOCUS } from "@/game/juice";
import { SLEEPS_ALLOWED } from "@/game/world";
import { Gauge, preventRepeatActivation } from "./game-ui";
import { Narrator } from "./narrator";

const pageLabels = {
  missing: "Missing",
  skimmed: "Skimmed",
  learned: "Learned",
  doubt: "Doubt",
} satisfies Record<HudProps["pages"][number]["state"], string>;

/** Focus is your health. Each eye is a time you can still nod off; lose the last and you sleep until the exam. */
export function FocusBar({ focus, sleepsLeft }: Pick<HudProps, "focus" | "sleepsLeft">) {
  const scale = { transform: `scaleX(${focus / 100})` };
  return (
    <div className="health" data-low={focus <= LOW_FOCUS || undefined}>
      <div className="health-label">
        <span id="hud-focus">Focus</span>
        <span className="health-eyes" role="img" aria-label={`You can fall asleep ${sleepsLeft} more ${sleepsLeft === 1 ? "time" : "times"} before you sleep until the exam`}>
          {Array.from({ length: SLEEPS_ALLOWED }, (_, i) => <i key={i} data-shut={i >= sleepsLeft || undefined} />)}
        </span>
        <strong className="mono">{focus}</strong>
      </div>
      <div className="health-track" role="meter" aria-labelledby="hud-focus" aria-valuemin={0} aria-valuemax={100} aria-valuenow={focus}>
        <span className="health-lost" style={scale} />
        <span className="health-fill" style={scale} />
      </div>
    </div>
  );
}

export function Roll({ count, left }: NonNullable<HudProps["roll"]>) {
  return (
    <div className="hud-roll">
      <p>On a roll <strong className="mono" key={count}>×{count}</strong></p>
      <span className="hud-roll-track" aria-hidden="true"><span style={{ transform: `scaleX(${left})` }} /></span>
    </div>
  );
}

export function Hud({ clock, late, rush, minutesLeft, sleepsLeft, roll, focus, feelsReady, pages, place, score, action, tikku, toast, muted, onAction, onMute, onPause }: HudProps) {
  return (
    <div className="hud" onKeyDown={preventRepeatActivation}>
      {(rush || late) && <div className="hud-alarm" data-late={late || undefined} aria-hidden="true" />}
      <div className="hud-top">
        <div className="hud-status">
          <div className="hud-clock-block">
            <p className={`hud-clock mono${late ? " is-late" : ""}`} aria-label={`Time: ${clock}`}>{clock}</p>
            <p className="hud-left" data-rush={rush || late || undefined}><strong className="mono">{minutesLeft}</strong> min left</p>
            <p className="hud-place">{place}</p>
          </div>
          <div className="hud-gauges">
            <FocusBar focus={focus} sleepsLeft={sleepsLeft} />
            <Gauge label="Feels ready" value={feelsReady} tone="claimed" />
          </div>
        </div>
        <div className="hud-controls">
          <p className="hud-score">Score <strong className="mono" key={score}>{score}</strong></p>
          {roll && <Roll {...roll} />}
          <div className="hud-buttons">
            <button type="button" className="button" aria-label={muted ? "Unmute sound" : "Mute sound"} onClick={onMute}>
              {muted ? "Unmute" : "Mute"}
            </button>
            <button type="button" className="button" onClick={onPause}>Pause</button>
          </div>
        </div>
      </div>
      <ul className="hud-pages" aria-label="Study pages">
        {pages.map(({ state, concept }, index) => (
          <li className={`page-slot page-${state}`} key={index} title={concept || undefined}>
            <span className="page-mark" aria-hidden="true" />
            <span>{pageLabels[state]}</span>
            {concept && <span className="sr-only"> — {concept}</span>}
          </li>
        ))}
      </ul>
      <Narrator size="small" live fuse={tikku.fuse} minutes={tikku.minutes} mood={toast?.mood ?? tikku.mood} text={toast?.text} lineKey={toast?.id} />
      {action && (
        <button className="button primary hud-action" type="button" onClick={onAction} aria-keyshortcuts="E">
          {action} <kbd aria-hidden="true">E</kbd>
        </button>
      )}
    </div>
  );
}
