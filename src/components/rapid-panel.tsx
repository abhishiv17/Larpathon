"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { LINES } from "@/game/tikku";
import type { RapidProps } from "@/game/ui-types";
import { ErrorNotice, Panel } from "./game-ui";
import { Narrator } from "./narrator";

export function RapidPanel(props: RapidProps) {
  const { card, index, total, bestCombo, right, minutes, onLeave } = props;
  return (
    <Panel title="Rapid fire with Meera" focusStep={card ? `${index}-${props.result ? "result" : "card"}` : "done"} onDismiss={onLeave}
      onKeyDown={(event) => {
        if (!card || props.result || props.busy || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key === "1" || event.key === "ArrowLeft") props.onCall(true);
        if (event.key === "2" || event.key === "ArrowRight") props.onCall(false);
      }}>
      {card ? <Card key={index} {...props} card={card} /> : (
        <>
          <Narrator size="large" {...LINES.rapidDone(right, total)} fuse={1} minutes={minutes} live />
          <p className="rapid-total"><strong className="mono">{right}/{total}</strong> right, best streak {bestCombo}</p>
          <button type="button" className="button primary" data-panel-focus onClick={onLeave}>Back to campus</button>
        </>
      )}
    </Panel>
  );
}

function Card({ card, index, total, combo, seconds, minutes, result, busy, error, onCall, onNext }: RapidProps & { card: NonNullable<RapidProps["card"]> }) {
  // Tikku's fuse is the timer. It stops the moment you choose, so a slow network never costs you.
  const [fuse, setFuse] = useState(1);
  const [chosen, setChosen] = useState(false);
  const running = !chosen && !busy && !result;
  const late = useEffectEvent(() => call(null));
  const next = useEffectEvent(onNext);

  function call(trust: boolean | null) {
    setChosen(true);
    onCall(trust);
  }

  useEffect(() => {
    if (!running) return;
    const start = performance.now();
    const timer = setInterval(() => {
      const left = 1 - (performance.now() - start) / (seconds * 1000);
      setFuse(Math.max(0, left));
      if (left <= 0) {
        clearInterval(timer);
        late();
      }
    }, 80);
    return () => clearInterval(timer);
  }, [running, seconds]);

  const correct = result?.correct ?? false;
  useEffect(() => {
    if (!correct) return;
    const timer = setTimeout(() => next(), 900);
    return () => clearTimeout(timer);
  }, [correct]);

  const said = !result ? null : result.late ? LINES.rapidLate : result.correct ? LINES.rapid(combo) : LINES.rapidWrong;
  return (
    <>
      <p className="eyebrow mono panel-kicker">Card {index + 1} of {total}{combo > 1 && `, ${combo} in a row`}</p>
      <Narrator size="large" live minutes={minutes} fuse={fuse} mood={said?.mood ?? (fuse < 0.35 ? "frantic" : "calm")}
        text={said?.text ?? (index === 0 ? "True or bluff? Call it before my fuse runs out." : undefined)} lineKey={result ? 1 : 0} />
      <p className="question">{card.prompt}</p>
      <blockquote className="kabir-claim rapid-claim">“{card.claim}”</blockquote>
      {result && !result.correct ? (
        <div className="verdict">
          <div className="verdict-banner verdict-wrong"><strong>{result.wasBluff ? "It was a bluff." : "It was true."}</strong></div>
          {result.wasBluff && <p>{result.truth}</p>}
          <button type="button" className="button primary" data-panel-focus onClick={onNext}>Next</button>
        </div>
      ) : (
        <div className="rapid-calls">
          <button type="button" className="button" disabled={busy || result !== null} onClick={() => call(true)}>True <kbd aria-hidden="true">1</kbd></button>
          <button type="button" className="button" disabled={busy || result !== null} onClick={() => call(false)}>Bluff <kbd aria-hidden="true">2</kbd></button>
        </div>
      )}
      {error && <ErrorNotice message={error} />}
    </>
  );
}
