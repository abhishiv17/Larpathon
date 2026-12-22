import { PAYOFF, STAKES, summarize } from "@/lib/score";
import type { Stake } from "@/lib/types";
import type { Play } from "./game-data";
import { AnswerField, ErrorNotice, RevealDetails, signed } from "./game-ui";

export function PlayScreen({ play, busy, error, onDraft, onAnswer, onProbe, onRetry, onNext }: {
  play: Play;
  busy: boolean;
  error: string;
  onDraft: (draft: string) => void;
  onAnswer: (stake: Stake) => void;
  onProbe: () => void;
  onRetry?: () => void;
  onNext: () => void;
}) {
  const { round, outcomes, turn } = play;
  if (turn.kind === "result") return null;
  const review = turn.kind === "verdict" ? outcomes.at(-1) : undefined;
  const index = outcomes.length - (review ? 1 : 0);
  const question = round.questions[index];
  const total = round.questions.length;
  const score = summarize(outcomes).points;

  return (
    <div className="play">
      <div className="round-head">
        <div><p className="round-title">{round.title}</p><p className="mono">Question {index + 1} of {total}</p></div>
        <p className="score-chip mono">{signed(score)} pts</p>
        <progress value={outcomes.length} max={total} aria-label="Questions completed" />
      </div>
      <section className="card screen-card question-card" aria-labelledby="question-prompt">
        <p className="concept mono">{question.concept}</p>
        <h1 id="question-prompt" data-focus={turn.kind === "question" ? "" : undefined} tabIndex={-1}>{question.prompt}</h1>
        {turn.kind === "question" && (
          <>
            <AnswerField id="answer" label="Your answer" value={turn.draft} busy={busy} onChange={onDraft} />
            <fieldset className="stakes">
              <legend>How sure are you?</legend>
              <div className="stake-grid">
                {STAKES.map(({ stake, label }) => (
                  <button key={stake} type="button" className={`stake stake-${stake}`} disabled={busy}
                    aria-keyshortcuts={`Control+${stake} Meta+${stake}`} onClick={() => onAnswer(stake)}>
                    <span className="stake-label"><strong>{label}</strong><kbd aria-hidden="true">{stake}</kbd></span>
                    <span className="stake-payoff mono">
                      <span>{signed(PAYOFF[stake].right)} right</span>
                      <span>{signed(PAYOFF[stake].partial)} partial</span>
                      <span>{signed(PAYOFF[stake].wrong)} wrong</span>
                    </span>
                  </button>
                ))}
              </div>
              <p className="shortcut">Keyboard shortcut <kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>1</kbd>, <kbd>2</kbd>, or <kbd>3</kbd></p>
            </fieldset>
          </>
        )}
        {turn.kind === "probe" && (
          <>
            <div className="submitted"><h2>Your first answer</h2><p>{turn.firstAnswer}</p></div>
            <form className="probe" onSubmit={(event) => { event.preventDefault(); onProbe(); }}>
              <p className="concept mono">Cross-examination</p>
              <h2>You said certain. Prove it.</h2>
              <p className="probe-prompt" id="probe-prompt">{turn.probe.prompt}</p>
              <AnswerField id="probe-answer" label="Your follow-up answer" value={turn.draft} busy={busy} onChange={onDraft} descriptionId="probe-prompt" focus />
              <button className="button primary" disabled={busy}>Submit follow-up <span aria-hidden="true">→</span></button>
            </form>
          </>
        )}
        {busy && <p className="pending" role="status">{turn.kind === "probe" ? "Checking your follow-up…" : "Checking your answer…"}</p>}
        {error && <ErrorNotice message={error} />}
        {error && onRetry && <button className="button secondary" onClick={onRetry}>Retry verdict</button>}
        {review && (
          <div className="verdict">
            <div className={`verdict-banner verdict-${review.verdict} ${review.points <= -6 ? "heavy-loss" : ""}`}>
              <div><p className="concept mono">Verdict</p><h2>{review.verdict === "right" ? "Right" : review.verdict === "partial" ? "Partly right" : "Wrong"}</h2></div>
              <strong className="point-impact mono">{signed(review.points)} <span>pts</span></strong>
            </div>
            {review.feedback && <p>{review.feedback}</p>}
            <RevealDetails outcome={review} />
            <button className="button primary" data-focus onClick={onNext}>
              {outcomes.length === total ? "See results" : "Next question"} <span aria-hidden="true">→</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

