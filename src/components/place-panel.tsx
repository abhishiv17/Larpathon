"use client";

import type { PauseProps, PlaceProps } from "@/game/ui-types";
import { ErrorNotice, Panel } from "./game-ui";

export function PlacePanel({ title, body, actions, error, onLeave }: PlaceProps) {
  return (
    <Panel title={title} onDismiss={onLeave}>
      <p>{body}</p>
      {actions.length > 0 && (
        <div className="action-grid">
          {actions.map(({ label, detail, disabled, onClick }, index) => (
            <button key={label} type="button" className={`button action-tile${index === 0 ? " primary" : ""}`}
              disabled={disabled} onClick={onClick}>
              <strong>{label}</strong>{detail && <small>{detail}</small>}
            </button>
          ))}
        </div>
      )}
      {error && <ErrorNotice message={error} />}
      <div className="actions"><button type="button" className="button" onClick={onLeave}>Leave</button></div>
    </Panel>
  );
}

export function PausePanel({ onResume, onQuit }: PauseProps) {
  return (
    <Panel title="Paused" onDismiss={onResume}>
      <div className="actions">
        <button type="button" className="button primary" data-panel-focus onClick={onResume}>Resume</button>
        <button type="button" className="button" onClick={onQuit}>Quit run</button>
      </div>
    </Panel>
  );
}
