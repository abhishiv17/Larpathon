"use client";

import type { HudProps } from "@/game/ui-types";
import { Gauge, preventRepeatActivation } from "./game-ui";

const pageLabels = {
  missing: "Missing",
  skimmed: "Skimmed",
  learned: "Learned",
  doubt: "Doubt",
} satisfies Record<HudProps["pages"][number]["state"], string>;

export function Hud({ clock, late, focus, feelsReady, pages, place, score, action, toast, muted, onAction, onMute, onPause }: HudProps) {
  return (
    <div className="hud" onKeyDown={preventRepeatActivation}>
      <div className="hud-top">
        <div className="hud-status">
          <div className="hud-clock-block">
            <p className={`hud-clock mono${late ? " is-late" : ""}`} aria-label={`Time: ${clock}`}>{clock}</p>
            <p className="hud-place">{place}</p>
          </div>
          <div className="hud-gauges">
            <Gauge label="Focus" value={focus} tone="focus" />
            <Gauge label="Feels ready" value={feelsReady} tone="claimed" />
          </div>
        </div>
        <div className="hud-controls">
          <p className="hud-score mono">Score {score}</p>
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
      <div className="hud-toast" role="status" aria-live="polite" aria-atomic="true">
        {toast && <p key={toast.id} data-tone={toast.tone}>{toast.text}</p>}
      </div>
      {action && (
        <button className="button primary hud-action" type="button" onClick={onAction} aria-keyshortcuts="E">
          {action} <kbd aria-hidden="true">E</kbd>
        </button>
      )}
    </div>
  );
}
