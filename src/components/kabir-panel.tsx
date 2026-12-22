"use client";

import type { KabirProps } from "@/game/ui-types";
import { ErrorNotice, Panel } from "./game-ui";

export function KabirPanel({ concept, prompt, claim, result, busy, error, onTrust, onBluff, onLeave }: KabirProps) {
  return (
    <Panel title="Kabir" focusStep={result ? "result" : "claim"} onDismiss={onLeave}>
      <p className="eyebrow mono panel-kicker">{concept}</p>
      <p className="question">{prompt}</p>
      <p>Kabir sounds completely sure. He always does.</p>
      <blockquote className="kabir-claim">“{claim}”</blockquote>
      {result ? (
        <div className="verdict">
          <div className={`verdict-banner verdict-${result.correct ? "right" : "wrong"}`}>
            <strong>{result.correct ? "Good call." : "He got you."}</strong>
            <span>{result.wasBluff ? "Kabir was bluffing." : "Kabir had it right."}</span>
          </div>
          <p>{result.truth}</p>
          {result.consequence && <p className="consequence">{result.consequence}</p>}
          <button type="button" className="button primary" data-panel-focus onClick={onLeave}>Continue</button>
        </div>
      ) : (
        <div className="actions">
          <button type="button" className="button" disabled={busy} onClick={onTrust}>Trust him</button>
          <button type="button" className="button" disabled={busy} onClick={onBluff}>Call his bluff</button>
          <button type="button" className="button" onClick={onLeave}>Leave</button>
        </div>
      )}
      {busy && <p className="field-meta" role="status">Checking Kabir’s claim…</p>}
      {error && <ErrorNotice message={error} />}
    </Panel>
  );
}
