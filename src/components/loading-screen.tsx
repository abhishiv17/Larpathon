"use client";

import { useEffect, useState } from "react";
import type { LoadingProps } from "@/game/ui-types";
import type { Stage } from "@/lib/types";
import { ErrorNotice, preventRepeatActivation } from "./game-ui";

const stages: { id: Stage; title: string; detail: string }[] = [
  { id: "draft", title: "Draft", detail: "AI writes questions from the study material." },
  { id: "quote", title: "Quote check", detail: "Each supporting quote is checked against the notes." },
  { id: "blind", title: "Blind test", detail: "A second AI tries the questions using only the notes." },
];

const tips = [
  "Move with WASD, the arrow keys, or by dragging. Press E to act.",
  "Skimming feels great. Explaining shows what you can recall.",
  "Need focus? Get chai at the canteen or nap in your room.",
];

export function LoadingScreen({ scene, stage, stats, message, concepts, error, onRetry, onBack }: LoadingProps) {
  const [tip, setTip] = useState(0);

  useEffect(() => {
    if (scene !== "campus" || error) return;
    const timer = window.setInterval(() => setTip((value) => (value + 1) % tips.length), 6_000);
    return () => window.clearInterval(timer);
  }, [scene, error]);

  const current = stages.findIndex(({ id }) => id === stage);
  const exam = scene === "exam";

  return (
    <section className="screen loading-screen" aria-labelledby="loading-heading" onKeyDown={preventRepeatActivation}>
      <div className={`card screen-sheet${exam ? " exam-sheet" : ""}`}>
        <h1 id="loading-heading" tabIndex={-1} data-focus>
          {exam ? "The professor is writing your paper." : "Preparing the campus"}
        </h1>
        <p role="status">{error ? "Preparation paused." : message || (exam ? "The clock has reached exam time." : "Waiting for the draft…")}</p>
        {exam ? (
          <>
            <h2 className="eyebrow mono">The professor noticed</h2>
            {concepts.length > 0 ? <ul className="noticed">{concepts.map((concept, index) => <li key={index}>{concept}</li>)}</ul>
              : <p>Every concept is fair game.</p>}
          </>
        ) : (
          <>
            <ol className="pipeline" aria-label="Campus preparation">
              {stages.map(({ id, title, detail }, index) => {
                const done = Boolean(stats) || index < current;
                const active = !done && index === current;
                return (
                  <li key={id} className="pipeline-step" data-state={done ? "done" : active ? "active" : undefined}
                    aria-current={active ? "step" : undefined}>
                    <div><strong>{title}</strong><p>{detail}</p></div>
                    <span className="mono">{done ? "Done" : active ? (error ? "Paused" : "In progress") : "Waiting"}</span>
                  </li>
                );
              })}
            </ol>
            <dl className="stat-grid" aria-label="Live question counts" aria-live="polite">
              {([
                ["Drafted", stats?.drafted], ["Quotes rejected", stats?.quoteRejected],
                ["Blind test rejected", stats?.blindRejected], ["Kept", stats?.kept],
              ] as const).map(([label, count]) => (
                <div key={label}><dt>{label}</dt><dd className="mono">{count ?? "—"}</dd></div>
              ))}
            </dl>
            <p className="loading-tip">{tips[tip]}</p>
          </>
        )}
        {error && (
          <>
            <ErrorNotice message={error} />
            <div className="actions">
              <button type="button" className="button primary" onClick={onRetry}>Try again</button>
              <button type="button" className="button" onClick={onBack}>Go back</button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
