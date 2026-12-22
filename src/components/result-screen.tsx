"use client";

import { useEffect, useRef, useState } from "react";
import type { Mode, ResultProps } from "@/game/ui-types";
import { STAKES } from "@/lib/score";
import type { Outcome } from "@/lib/types";
import { resultLine } from "@/game/tikku";
import { EXAM_AT } from "@/game/world";
import { Gauge, preventRepeatActivation, RevealDetails, signed, verdictLabels } from "./game-ui";
import { Narrator } from "./narrator";

const modeLabels: Record<Mode, string> = {
  night: "The Night Before",
  hour: "Last Hour",
  daily: "Daily Campus",
};

function ReviewGroup({ label, outcomes }: { label: string; outcomes: Outcome[] }) {
  if (!outcomes.length) return null;

  return (
    <div className="review-group">
      <h3>{label}</h3>
      {outcomes.map((outcome, index) => (
        <details key={`${outcome.question.id}-${index}`}>
          <summary>
            <span className="review-label"><strong>{outcome.question.concept}</strong>
              <span className="mono">{signed(outcome.points)} pts</span></span>
          </summary>
          <div className="review-detail">
            <p className="question">{outcome.question.prompt}</p>
            <p className="field-meta">{verdictLabels[outcome.verdict]} · {STAKES.find(({ stake }) => stake === outcome.stake)?.label}</p>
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
    </div>
  );
}

export function ResultScreen({ mode, topic, result, best, isBest, onAgain, onHome }: ResultProps) {
  const { feltReady, actuallyReady, grade, larp, larpTitle, score, learned, total, banished, exam, outcomes } = result;
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "manual">("idle");
  const shareField = useRef<HTMLTextAreaElement>(null);
  const shareText = [
    `9 AM | ${modeLabels[mode]} | ${topic}`,
    `Felt ready ${feltReady}% | Actually ready ${actuallyReady}% | Grade ${grade}`,
    `LARP score ${larp}/100 (${larpTitle}) | Run score ${score} | Best ${best}`,
    `Pages learned ${learned}/${total} | Doubts faced ${banished}`,
  ].join("\n");

  useEffect(() => {
    if (copyStatus === "manual") {
      shareField.current?.focus();
      shareField.current?.select();
    }
  }, [copyStatus]);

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
    <section className="screen result-screen" aria-labelledby="result-heading" onKeyDown={preventRepeatActivation}>
      <header className="result-heading">
        <p className="eyebrow mono">{modeLabels[mode]} · {topic}</p>
        <h1 id="result-heading" tabIndex={-1} data-focus>
          You felt {feltReady}% ready. You were {actuallyReady}%.
        </h1>
        <Narrator size="large" {...resultLine(feltReady, actuallyReady)} fuse={0} minutes={EXAM_AT} />
      </header>
      <div className="card screen-sheet">
        <div className="readiness">
          <div className="result-gauges">
            <Gauge label="Felt ready" value={feltReady} tone="claimed" />
            <Gauge label="Actually ready" value={actuallyReady} tone="proven" />
          </div>
          <div className="grade"><span>Grade</span><strong className="mono">{grade}</strong></div>
        </div>
        <dl className="stat-grid result-stats">
          <div><dt>LARP score</dt><dd><strong className="mono">{larp}/100</strong><small>{larpTitle}</small></dd></div>
          <div><dt>Run score</dt><dd><strong className="mono">{score}</strong><small>{isBest ? "New best" : "Best"} {best}</small></dd></div>
          <div><dt>Pages learned</dt><dd><strong className="mono">{learned}/{total}</strong></dd></div>
          <div><dt>Doubts faced</dt><dd><strong className="mono">{banished}</strong></dd></div>
        </dl>
      </div>
      <div className="actions result-actions">
        <button type="button" className="button primary" onClick={onAgain}>Play again</button>
        <button type="button" className="button" onClick={copyResult}>
          {copyStatus === "manual" ? "Select result text" : copyStatus === "copied" ? "Copied" : "Copy result"}
        </button>
        <button type="button" className="button" onClick={onHome}>Home</button>
      </div>
      <p className="sr-only" role="status">{copyStatus === "copied" ? "Result copied." : ""}</p>
      {copyStatus === "manual" && (
        <div className="card screen-sheet answer-field">
          <label htmlFor="share-text">Copy your result from this box.</label>
          <textarea id="share-text" ref={shareField} readOnly value={shareText} rows={4} />
        </div>
      )}
      <section className="card screen-sheet answer-review" aria-labelledby="review-heading">
        <h2 id="review-heading">Answer review</h2>
        <ReviewGroup label="Exam" outcomes={exam} />
        <ReviewGroup label="On campus" outcomes={outcomes} />
        {!exam.length && !outcomes.length && <p>No answers to review.</p>}
      </section>
    </section>
  );
}
