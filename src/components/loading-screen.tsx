"use client";

import { useEffect, useState } from "react";
import type { LoadingProps } from "@/game/ui-types";
import type { Stage } from "@/lib/types";
import { LINES } from "@/game/tikku";
import { EXAM_AT } from "@/game/world";
import { ErrorNotice, preventRepeatActivation } from "./game-ui";
import { Narrator } from "./narrator";

const stages: { id: Stage; title: string; detail: string }[] = [
  { id: "draft", title: "Draft", detail: "AI writes questions from the study material." },
  { id: "quote", title: "Quote check", detail: "Each supporting quote is checked against the notes." },
  { id: "blind", title: "Blind test", detail: "A second AI tries the questions using only the notes." },
];

const tips = [
  "Move with the keys, the mouse or the joystick. The orange button acts.",
  "Skimming feels great. Explaining shows what you can recall.",
  "Need focus? Get chai at the canteen or nap in your room.",
];

export function LoadingScreen({ scene, stage, stats, message, concepts, minutes, error, onRetry, onBack }: LoadingProps) {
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
        <p role="status">{error ? "Preparation paused." : message || (exam ? "Nobody is talking." : "Waiting for the draft…")}</p>
        {exam ? (
          <>
            <h2 className="eyebrow mono">The professor noticed</h2>
            {concepts.length > 0 ? <ul className="noticed">{concepts.map((concept, index) => <li key={index}>{concept}</li>)}</ul>
              : <p>Every concept is fair game.</p>}
            <div className="loading-say"><Narrator size="small" {...(minutes < EXAM_AT ? LINES.early : LINES.time)} fuse={0} minutes={minutes} /></div>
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
            <div className="loading-say"><Narrator size="small" mood="calm" fuse={1} minutes={minutes} text={tips[tip]} lineKey={tip} /></div>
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
