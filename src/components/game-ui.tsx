import { MAX_ANSWER } from "./game-data";
import type { Outcome } from "@/lib/types";

export function signed(points: number) {
  return points > 0 ? `+${points}` : points < 0 ? `−${Math.abs(points)}` : "0";
}

export function ErrorNotice({ message }: { message: string }) {
  return <p className="error" role="alert">{message}</p>;
}

export function AnswerField({ id, label, value, busy, onChange, focus, descriptionId }: {
  id: string;
  label: string;
  value: string;
  busy: boolean;
  onChange: (value: string) => void;
  focus?: boolean;
  descriptionId?: string;
}) {
  return (
    <div className="answer-field">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} value={value} maxLength={MAX_ANSWER} readOnly={busy}
        data-focus={focus ? "" : undefined} aria-describedby={[descriptionId, `${id}-count`].filter(Boolean).join(" ")}
        placeholder="Explain it in your own words…"
        onChange={(event) => onChange(event.target.value)} />
      <span className="field-meta mono" id={`${id}-count`}>{value.length.toLocaleString("en-US")} / 1,500</span>
    </div>
  );
}

export function RevealDetails({ outcome }: { outcome: Outcome }) {
  return (
    <div className="reveal">
      <div><h3>Ideal answer</h3><p>{outcome.reveal.idealAnswer || "No ideal answer was returned."}</p></div>
      <div>
        <h3>From the notes</h3>
        {outcome.reveal.quote
          ? <blockquote>{outcome.reveal.quote}</blockquote>
          : <p>No supporting quote was returned.</p>}
      </div>
    </div>
  );
}

