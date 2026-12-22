import { useRef, useState } from "react";
import { STAKES, summarize, zoneOf, type Zone } from "@/lib/score";
import type { Outcome } from "@/lib/types";
import { RevealDetails, signed } from "./game-ui";

const zones: { id: Zone; label: string; empty: string }[] = [
  { id: "blind", label: "Blind spots", empty: "No blind spots this round." },
  { id: "shaky", label: "Shaky", empty: "Nothing landed in the shaky zone." },
  { id: "solid", label: "Solid", empty: "No solid answers this round." },
];

export function ResultScreen({ title, outcomes, onRematch, onNew }: {
  title: string;
  outcomes: Outcome[];
  onRematch: (sealed: string[]) => void;
  onNew: () => void;
}) {
  const result = summarize(outcomes);
  const blind = outcomes.filter((outcome) => zoneOf(outcome) === "blind");
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "manual">("idle");
  const shareField = useRef<HTMLTextAreaElement>(null);
  const shareText = `Sure? — ${title}\nLARP score: ${result.larp}/100 — ${result.title}\nClaimed ${result.claimed}% / Proved ${result.proven}%\nPoints: ${signed(result.points)}/${result.maxPoints}`;

  async function copyResult() {
    if (copyStatus === "manual") {
      shareField.current?.focus();
      shareField.current?.select();
      return;
    }
    try {
      await navigator.clipboard.writeText(shareText);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("manual");
    }
  }

  return (
    <div className="results">
      <section className="card screen-card result-card" aria-labelledby="result-title">
        <div className="result-lead">
          <p className="concept mono">LARP score</p>
          <p className="larp mono">{result.larp}<span>/100</span></p>
          <h1 id="result-title" tabIndex={-1} data-focus>{result.title}</h1>
          <p className="result-topic">{title}</p>
        </div>
        <div className="result-meters">
          <label htmlFor="claimed">Claimed <strong className="mono">{result.claimed}%</strong></label>
          <meter id="claimed" className="claimed" min={0} max={100} value={result.claimed}>{result.claimed}%</meter>
          <label htmlFor="proved">Proved <strong className="mono">{result.proven}%</strong></label>
          <meter id="proved" min={0} max={100} value={result.proven}>{result.proven}%</meter>
          <p className="total-points">Points <strong className="mono">{signed(result.points)} / {result.maxPoints}</strong></p>
        </div>
      </section>
      <div className="actions result-actions">
        {blind.length > 0 && (
          <button className="button primary" onClick={() => onRematch(blind.map(({ question }) => question.sealed))}>
            Rematch your blind spots <span aria-hidden="true">→</span>
          </button>
        )}
        <button className={`button ${blind.length ? "secondary" : "primary"}`} onClick={onNew}>New round</button>
        <button className="button secondary" onClick={copyResult}>{copyStatus === "manual" ? "Select result text" : "Copy result"}</button>
      </div>
      <span className="sr-only" role="status">{copyStatus === "copied" ? "Result copied." : ""}</span>
      {copyStatus === "copied" && <p className="copy-feedback" aria-hidden="true">Result copied.</p>}
      {copyStatus === "manual" && (
        <div className="copy-feedback">
          <label htmlFor="share-text">Copy your result from this box.</label>
          <textarea id="share-text" ref={shareField} readOnly value={shareText} rows={4} />
        </div>
      )}
      <div className="zone-list">
        {zones.map(({ id, label, empty }) => {
          const group = outcomes.filter((outcome) => zoneOf(outcome) === id);
          return (
            <section key={id} className={`card zone zone-${id}`} aria-labelledby={`zone-${id}`}>
              <h2 id={`zone-${id}`}>{label} <span className="mono">{group.length}</span></h2>
              {group.length === 0 && <p className="zone-empty">{empty}</p>}
              {group.map((outcome, index) => (
                <details key={`${outcome.question.id}-${index}`}>
                  <summary><span>{outcome.question.concept}</span><strong className="mono">{signed(outcome.points)} pts</strong></summary>
                  <div className="outcome-detail">
                    <p><strong>{outcome.question.prompt}</strong></p>
                    <p>{STAKES.find(({ stake }) => stake === outcome.stake)?.label} · {outcome.verdict}</p>
                    <div className="submitted"><h3>Your answer</h3><p>{outcome.answer}</p></div>
                    {outcome.probe && (
                      <div className="submitted">
                        <h3>{outcome.probe.held ? "Follow-up held" : "Follow-up fell short"}</h3>
                        <p>{outcome.probe.prompt}</p><p>{outcome.probe.answer}</p>
                      </div>
                    )}
                    {outcome.feedback && <p>{outcome.feedback}</p>}
                    <RevealDetails outcome={outcome} />
                  </div>
                </details>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}

