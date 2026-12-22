"use client";

import type { KeyboardEvent } from "react";
import type { EncounterProps } from "@/game/ui-types";
import { PAYOFF, STAKES } from "@/lib/score";
import { AnswerField, ErrorNotice, Panel, RevealDetails, signed, verdictLabels } from "./game-ui";

const sourceLabels = { page: "Study page", doubt: "A Doubt", exam: "The exam" };

export function EncounterPanel({
  source, concept, progress, step, busy, error, onSkim, onExplain, onDraft, onStake, onProbe, onContinue, onLeave,
}: EncounterProps) {
  const examProgress = source === "exam" ? progress : null;
  const questionNumber = examProgress ? examProgress.index + 1 : null;

  function shortcut(event: KeyboardEvent<HTMLDialogElement>) {
    if (step.kind !== "answer" || (!event.ctrlKey && !event.metaKey) || event.altKey || event.shiftKey) return;
    const choice = STAKES.find(({ stake }) => String(stake) === event.key || event.code === `Digit${stake}`);
    if (!choice) return;
    event.preventDefault();
    if (!event.repeat && !busy && step.draft.trim()) onStake(choice.stake);
  }

  return (
    <Panel title={concept} tone={source} focusStep={step.kind} onDismiss={onLeave} onKeyDown={shortcut}>
      <p className="eyebrow mono panel-kicker">
        {sourceLabels[source]}{examProgress && ` · Question ${questionNumber} of ${examProgress.total}`}
      </p>
      {examProgress && questionNumber !== null && (
        <progress className="exam-progress" max={examProgress.total} value={questionNumber} aria-label="Exam progress" />
      )}
      {step.kind === "choose" && (
        <div className="action-grid">
          <button type="button" className="button action-tile" disabled={busy} onClick={onSkim}>
            <span><strong>Skim</strong><small>Quick, and it feels great.</small></span>
            <span className="action-cost mono">{step.skimMinutes} min</span>
          </button>
          <button type="button" className="button primary action-tile" disabled={busy} onClick={onExplain}>
            <span><strong>Explain</strong><small>Slower. Put it in your own words.</small></span>
            <span className="action-cost mono">{step.explainMinutes} min</span>
          </button>
        </div>
      )}
      {step.kind === "skimmed" && (
        <>
          <blockquote className="passage skim-passage">{step.quote}</blockquote>
          <p className="consequence">Yep. Makes sense. You feel readier already.</p>
          <div className="actions">
            <button type="button" className="button primary" data-panel-focus disabled={busy} onClick={onContinue}>Continue</button>
          </div>
        </>
      )}
      {step.kind === "answer" && (
        <>
          <p className="question">{step.prompt}</p>
          <AnswerField label="Your answer" value={step.draft} busy={busy} onChange={onDraft} />
          <fieldset className="stakes">
            <legend>How sure are you?</legend>
            <div className="stake-grid">
              {STAKES.map(({ stake, label }) => {
                const payoff = PAYOFF[stake];
                return (
                  <button key={stake} type="button" className={`button stake stake-${stake}`}
                    disabled={busy || !step.draft.trim()} onClick={() => onStake(stake)}
                    aria-keyshortcuts={`Control+${stake} Meta+${stake}`}>
                    <span><strong>{label}</strong> <kbd className="for-mouse">{stake}</kbd></span>
                    <small>{signed(payoff.right)} right · {signed(payoff.partial)} partial · {signed(payoff.wrong)} wrong</small>
                  </button>
                );
              })}
            </div>
            <p className="field-meta for-mouse">Ctrl / Cmd + 1, 2, or 3 to submit.</p>
          </fieldset>
        </>
      )}
      {step.kind === "probe" && (
        <>
          <div className="submitted"><h3>{step.prompt}</h3><p>{step.firstAnswer}</p></div>
          <div className="probe">
            <h3>You said certain. Prove it.</h3>
            <p className="question">{step.probe}</p>
            <AnswerField label="Your follow-up answer" value={step.draft} busy={busy} onChange={onDraft} />
            <div className="actions">
              <button type="button" className="button primary" disabled={busy || !step.draft.trim()} onClick={onProbe}>Submit follow-up</button>
            </div>
          </div>
        </>
      )}
      {step.kind === "verdict" && (
        <div className="verdict">
          <div className={`verdict-banner verdict-${step.outcome.verdict}`} data-heavy={step.outcome.points <= -6 || undefined}>
            <strong>{verdictLabels[step.outcome.verdict]}</strong>
            <strong className="point-impact mono">{signed(step.outcome.points)} <small>pts</small></strong>
          </div>
          {step.outcome.feedback && <p>{step.outcome.feedback}</p>}
          <RevealDetails outcome={step.outcome} />
          {step.consequence && <p className="consequence">{step.consequence}</p>}
          <button type="button" className="button primary" data-panel-focus disabled={busy} onClick={onContinue}>Continue</button>
        </div>
      )}
      {busy && <p className="field-meta" role="status">{step.kind === "choose" ? "Turning the page…" : "Checking your answer…"}</p>}
      {error && <ErrorNotice message={error} />}
      {onLeave && <div className="actions"><button type="button" className="button" onClick={onLeave}>Leave</button></div>}
    </Panel>
  );
}
