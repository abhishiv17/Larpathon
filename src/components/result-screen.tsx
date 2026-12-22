"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import type { Mode, ResultProps } from "@/game/ui-types";
import { versus } from "@/lib/challenge";
import { STAKES } from "@/lib/score";
import type { Outcome } from "@/lib/types";
import { resultLine, resultSound } from "@/game/tikku";
import { EXAM_AT } from "@/game/world";
import { Gauge, preventRepeatActivation, RevealDetails, signed, verdictLabels } from "./game-ui";
import { Narrator } from "./narrator";

const modeLabels: Record<Mode, string> = {
  night: "The Night Before",
  hour: "Last Hour",
  daily: "Daily Campus",
};

/** Seconds between "Felt ready" filling up and "Actually ready" starting. The silence is the twist. */
const HOLD = 0.7;

/** Rolls a gauge from 0 to its value. Writes to the DOM, so React's own value is where it ends. */
function countUp(tl: gsap.core.Timeline, gauge: Element | null, to: number, duration: number, ease: string, at: number | string) {
  const meter = gauge?.querySelector("meter");
  const label = gauge?.querySelector("strong");
  if (!meter || !label) return;
  // React renders `{value}%` as two text nodes; change only the number so React keeps its node.
  const digits = label.firstChild?.nodeType === Node.TEXT_NODE ? label.firstChild : null;
  const show = (v: number) => {
    meter.value = v;
    if (digits) digits.nodeValue = String(Math.round(v));
  };
  const n = { v: 0 };
  show(0);
  tl.to(n, { v: to, duration, ease, onUpdate: () => show(n.v) }, at);
}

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

export function ResultScreen({ mode, topic, result, best, isBest, challengePath, rival, onReveal, onAgain, onHome }: ResultProps) {
  const { feltReady, actuallyReady, grade, larp, larpTitle, score, learned, total, banished, exam, outcomes } = result;
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "manual">("idle");
  const [copying, setCopying] = useState<"result" | "challenge">("result");
  const shareField = useRef<HTMLTextAreaElement>(null);
  const root = useRef<HTMLElement>(null);

  const reveal = () => onReveal(resultSound(feltReady, actuallyReady));

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: reduce)", reveal);
    // With reduced motion the screen simply shows the result.
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const q = gsap.utils.selector(root);
      const tl = gsap.timeline({ delay: 0.25 });
      gsap.set(q(".grade, .result-stats > div, .result-actions, .versus"), { autoAlpha: 0 });
      gsap.set(q(".result-truth, .narrator"), { opacity: 0 }); // Not autoAlpha: screen readers read the whole headline at once.
      countUp(tl, q(".gauge-claimed")[0], feltReady, 0.9, "power3.out", 0); // confident and quick
      countUp(tl, q(".gauge-proven")[0], actuallyReady, 1.6, "power1.inOut", `>+${HOLD}`); // slow, honest
      tl.call(reveal, [], ">-0.1")
        .to(q(".result-truth, .narrator"), { opacity: 1, duration: 0.4 }, "<")
        .fromTo(q(".grade"), { autoAlpha: 0, scale: 1.7, rotate: -8 },
          { autoAlpha: 1, scale: 1, rotate: 0, duration: 0.45, ease: "back.out(2.4)" }, "<")
        .fromTo(q(".result-stats > div"), { y: 12 }, { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.07, ease: "power2.out" }, ">-0.1")
        .to(q(".result-actions, .versus"), { autoAlpha: 1, duration: 0.3 }, "<0.15");
      // Any click or key skips to the end, but not a key still held from the last answer.
      const el = root.current;
      const skip = (e: Event) => {
        if (!(e instanceof KeyboardEvent && e.repeat)) tl.progress(1);
      };
      el?.addEventListener("pointerdown", skip);
      el?.addEventListener("keydown", skip);
      return () => {
        el?.removeEventListener("pointerdown", skip);
        el?.removeEventListener("keydown", skip);
      };
    });
  }, { scope: root });
  const resultText = [
    `9 AM | ${modeLabels[mode]} | ${topic}`,
    `Felt ready ${feltReady}% | Actually ready ${actuallyReady}% | Grade ${grade}`,
    `LARP score ${larp}/100 (${larpTitle}) | Run score ${score} | Best ${best}`,
    `Pages learned ${learned}/${total} | Doubts faced ${banished}`,
  ].join("\n");
  const shareText = copying === "result" ? resultText : challengeText();

  function challengeText() {
    return `I scored ${score} on today’s 9 AM campus. Same map, same pages. Beat me: ${window.location.origin}${challengePath}`;
  }

  useEffect(() => {
    if (copyStatus === "manual") {
      shareField.current?.focus();
      shareField.current?.select();
    }
  }, [copyStatus, copying]);

  async function copy(what: "result" | "challenge") {
    setCopying(what);
    if (copyStatus === "manual") {
      shareField.current?.focus();
      shareField.current?.select();
      return;
    }
    try {
      await navigator.clipboard.writeText(what === "result" ? resultText : challengeText());
      setCopyStatus("copied");
    } catch {
      setCopyStatus("manual");
    }
  }

  return (
    <section ref={root} className="screen result-screen" aria-labelledby="result-heading" onKeyDown={preventRepeatActivation}>
      <header className="result-heading">
        <p className="eyebrow mono">{modeLabels[mode]} · {topic}</p>
        <h1 id="result-heading" tabIndex={-1} data-focus>
          You felt {feltReady}% ready. <span className="result-truth">You were {actuallyReady}%.</span>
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
      {rival !== null && <p className="versus" data-won={score > rival || undefined}>{versus(score, rival)}</p>}
      <div className="actions result-actions">
        <button type="button" className="button primary" onClick={onAgain}>Play again</button>
        {challengePath && (
          <button type="button" className="button" onClick={() => copy("challenge")}>
            {copying === "challenge" && copyStatus === "copied" ? "Link copied" : "Challenge a friend"}
          </button>
        )}
        <button type="button" className="button" onClick={() => copy("result")}>
          {copyStatus === "manual" ? "Select result text" : copying === "result" && copyStatus === "copied" ? "Copied" : "Copy result"}
        </button>
        <button type="button" className="button" onClick={onHome}>Home</button>
      </div>
      <p className="sr-only" role="status">{copyStatus !== "copied" ? "" : copying === "result" ? "Result copied." : "Challenge link copied."}</p>
      {copyStatus === "manual" && (
        <div className="card screen-sheet answer-field">
          <label htmlFor="share-text">Copy the text from this box.</label>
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
