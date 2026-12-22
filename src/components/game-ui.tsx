"use client";

import { useId, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import type { Outcome } from "@/lib/types";
import { MAX_ANSWER } from "./game-data";
import { SpeakButton } from "./speak-button";

export function signed(points: number) {
  return points > 0 ? `+${points}` : points < 0 ? `−${Math.abs(points)}` : "0";
}

export function preventRepeatActivation(event: KeyboardEvent) {
  if (event.repeat && (event.key === "Enter" || (event.key === " " && event.target instanceof HTMLButtonElement))
    && !(event.target instanceof HTMLTextAreaElement)) {
    event.preventDefault();
  }
}

export function Panel({ title, tone, focusStep, onDismiss, onKeyDown, children }: {
  title: string;
  tone?: "page" | "doubt" | "exam";
  focusStep?: string;
  onDismiss?: (() => void) | null;
  onKeyDown?: (event: KeyboardEvent<HTMLDialogElement>) => void;
  children: ReactNode;
}) {
  const heading = useId();
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const node = dialog.current;
    if (!node) return;
    node.showModal();
    return () => node.close();
  }, []);

  useLayoutEffect(() => {
    const node = dialog.current;
    if (!node) return;
    (node.querySelector<HTMLElement>("[data-panel-focus]:not(:disabled)") ?? node.querySelector("h2"))?.focus();
  }, [focusStep, title]);

  function handleKey(event: KeyboardEvent<HTMLDialogElement>) {
    event.stopPropagation();
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      if (!event.repeat) onDismiss?.();
      return;
    }

    preventRepeatActivation(event);
    if (event.key === "Tab") {
      const targets = [...event.currentTarget.querySelectorAll<HTMLElement>(
        "button:not(:disabled), textarea:not(:disabled)",
      )];
      const first = targets[0];
      const last = targets.at(-1);
      const active = event.currentTarget.ownerDocument.activeElement;
      if (!first || !last) {
        event.preventDefault();
      } else if (event.shiftKey && (active === first || !targets.some((target) => target === active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    onKeyDown?.(event);
  }

  return (
    <dialog className={`card panel${tone ? ` panel-${tone}` : ""}`} ref={dialog} role="dialog" aria-modal="true"
      aria-labelledby={heading} onKeyDown={handleKey} onCancel={(event) => {
        event.preventDefault();
        onDismiss?.();
      }}>
      <div className="panel-content">
        <h2 id={heading} tabIndex={-1}>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}

export function ErrorNotice({ message }: { message: string }) {
  return <p className="error" role="alert">{message}</p>;
}

export function AnswerField({ label, value, busy, onChange }: {
  label: string;
  value: string;
  busy: boolean;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="answer-field">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} value={value} maxLength={MAX_ANSWER} readOnly={busy} data-panel-focus
        aria-describedby={`${id}-length`} onChange={(event) => onChange(event.target.value)} />
      <p className="field-meta mono" id={`${id}-length`}>{value.length.toLocaleString("en-US")} / {MAX_ANSWER.toLocaleString("en-US")}</p>
      <SpeakButton value={value} max={MAX_ANSWER} busy={busy} onChange={onChange} />
    </div>
  );
}

export function Gauge({ label, value, tone }: { label: string; value: number; tone: "focus" | "claimed" | "proven" }) {
  const id = useId();
  return (
    <div className={`gauge gauge-${tone}`}>
      <label htmlFor={id}>{label} <strong className="mono">{value}%</strong></label>
      <meter id={id} min={0} max={100} value={value} />
    </div>
  );
}

export const verdictLabels = {
  right: "Right",
  partial: "Partly right",
  wrong: "Wrong",
} satisfies Record<Outcome["verdict"], string>;

export function RevealDetails({ outcome }: { outcome: Outcome }) {
  return (
    <div className="reveal">
      {outcome.reveal.idealAnswer && <div><h3>Ideal answer</h3><p>{outcome.reveal.idealAnswer}</p></div>}
      {outcome.reveal.quote && <div><h3>From the notes</h3><blockquote className="passage">{outcome.reveal.quote}</blockquote></div>}
    </div>
  );
}
