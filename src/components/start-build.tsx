import { PAYOFF, STAKES } from "@/lib/score";
import type { PipelineStats, RoundRequest, Stage } from "@/lib/types";
import { MAX_NOTES, MIN_NOTES } from "./game-data";
import { ErrorNotice, signed } from "./game-ui";

type TopicCard = { id: string; title: string; subject: string };

export function StartScreen({ notes, topics, onNotes, onBuild }: {
  notes: string;
  topics: TopicCard[];
  onNotes: (notes: string) => void;
  onBuild: (request: RoundRequest) => void;
}) {
  const count = notes.trim().length;

  return (
    <div className="start">
      <div className="intro">
        <h1 data-focus tabIndex={-1}>You know it. <em>Sure?</em></h1>
        <p>Turn your notes into a quiz and put your confidence on the line.</p>
      </div>
      <div className="start-grid">
        <form className="card notes-card" onSubmit={(event) => {
          event.preventDefault();
          if (count >= MIN_NOTES) onBuild({ kind: "notes", notes: notes.trim() });
        }}>
          <label className="section-title" htmlFor="notes">Your notes</label>
          <textarea id="notes" value={notes} maxLength={MAX_NOTES}
            aria-describedby="notes-hint notes-count"
            placeholder="Paste a page of notes, a textbook excerpt, or your study guide…"
            onChange={(event) => onNotes(event.target.value)} />
          <div className="field-meta">
            <span id="notes-hint">At least 200 characters</span>
            <span id="notes-count" className="mono">{count.toLocaleString("en-US")} / 20,000</span>
          </div>
          <button className="button primary" disabled={count < MIN_NOTES}>
            Build my round <span aria-hidden="true">→</span>
          </button>
        </form>
        <aside className="card rules-card" aria-labelledby="rules-heading">
          <h2 id="rules-heading">Pick your stake.</h2>
          <p>Answer in your own words. Bet more when you’re sure.</p>
          <table>
            <caption className="sr-only">Points by stake and verdict</caption>
            <thead>
              <tr><th scope="col">Stake</th><th scope="col">Right</th><th scope="col">Partial</th><th scope="col">Wrong</th></tr>
            </thead>
            <tbody>
              {STAKES.map(({ stake, label }) => (
                <tr key={stake}>
                  <th scope="row">{label}</th>
                  <td className="right-payoff">{signed(PAYOFF[stake].right)}</td>
                  <td>{signed(PAYOFF[stake].partial)}</td>
                  <td className={PAYOFF[stake].wrong < 0 ? "wrong-payoff" : undefined}>{signed(PAYOFF[stake].wrong)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="rule-note"><span aria-hidden="true">!</span> Bet “Certain” and a follow-up may call your bluff.</p>
        </aside>
      </div>
      <section className="topics" aria-labelledby="topics-title">
        <h2 id="topics-title">Try a ready-made topic</h2>
        {topics.length ? (
          <div className="topic-grid">
            {topics.map(({ id, title, subject }) => (
              <button key={id} className="topic-card" onClick={() => onBuild({ kind: "topic", topicId: id })}>
                <span className="topic-subject mono">{subject}</span>
                <strong>{title}</strong>
                <span className="topic-arrow" aria-hidden="true">↗</span>
              </button>
            ))}
          </div>
        ) : <p>No ready-made topics yet. You can still play with your own notes.</p>}
      </section>
    </div>
  );
}

const stages: { id: Stage; title: string; hint: string }[] = [
  { id: "draft", title: "Draft questions", hint: "Find concepts worth testing." },
  { id: "quote", title: "Check quotes", hint: "Verify the evidence against the notes." },
  { id: "blind", title: "Blind test", hint: "Have a second AI try the questions from the notes alone." },
];

export function BuildScreen({ stage, message, stats, busy, error, onRetry, onBack }: {
  stage: Stage | null;
  message: string;
  stats: PipelineStats | null;
  busy: boolean;
  error: string;
  onRetry: () => void;
  onBack: () => void;
}) {
  const current = stages.findIndex(({ id }) => id === stage);
  const numbers = [
    ["Drafted", stats?.drafted],
    ["Quotes rejected", stats?.quoteRejected],
    ["Blind test rejected", stats?.blindRejected],
    ["Kept", stats?.kept],
  ] as const;

  return (
    <section className="card screen-card" aria-labelledby="build-title">
      <h1 id="build-title" data-focus tabIndex={-1}>Building your round</h1>
      <p role="status">{error ? "Round paused." : message || "Waiting for the first update…"}</p>
      <ol className="pipeline" aria-label="Round building stages">
        {stages.map(({ id, title, hint }, index) => (
          <li key={id} aria-current={index === current ? "step" : undefined}
            className={index < current ? "stage done" : index === current ? "stage active" : "stage"}>
            <span className="stage-marker mono" aria-hidden="true">{index < current ? "✓" : index + 1}</span>
            <div><strong>{title}</strong><p>{hint}</p></div>
            <span className="stage-state mono">
              {index < current ? "Done" : index === current ? (busy ? "Checking…" : "Paused") : "Waiting"}
            </span>
          </li>
        ))}
      </ol>
      <dl className="stats" aria-label="Live question counts" aria-live="polite" aria-atomic="true">
        {numbers.map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd className="mono">{value ?? "—"}</dd></div>
        ))}
      </dl>
      {error && <ErrorNotice message={error} />}
      {!busy && (
        <div className="actions">
          <button className="button primary" onClick={onRetry}>{error ? "Try again" : "Restart build"}</button>
          <button className="button secondary" onClick={onBack}>Go back</button>
        </div>
      )}
    </section>
  );
}

