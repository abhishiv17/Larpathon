"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { joinSpeech, speechProblem } from "@/lib/dictation";

/** The parts of the browser's speech recognition we use. TypeScript does not ship these. */
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

const recognizer = () => (window as SpeechWindow).SpeechRecognition ?? (window as SpeechWindow).webkitSpeechRecognition;
const noSubscription = () => () => {};

/** Say the answer instead of typing it. Only fills in the box: the player still checks it and submits. */
export function SpeakButton({ value, max, busy, onChange }: {
  value: string;
  max: number;
  busy: boolean;
  onChange: (value: string) => void;
}) {
  const supported = useSyncExternalStore(noSubscription, () => Boolean(recognizer()), () => false);
  const session = useRef<Recognition | null>(null);
  /** The text this button wrote last. Anything else in the box means the player typed. */
  const written = useRef(value);
  const change = useRef(onChange);
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    change.current = onChange;
  });

  function drop() {
    const live = session.current;
    if (!live) return;
    session.current = null;
    live.onresult = live.onerror = live.onend = null; // Nothing heard late may change an answer already sent.
    live.abort();
  }
  useEffect(() => drop, []);

  // Submitting or typing takes over from the microphone.
  useEffect(() => {
    if (session.current && (busy || value !== written.current)) {
      drop();
      setListening(false);
    }
  }, [busy, value]);

  function toggle() {
    if (session.current) {
      session.current.stop(); // Keeps the last words, then ends by itself.
      return;
    }
    const Recognizer = recognizer();
    if (!Recognizer) return;
    const live = new Recognizer();
    const before = value;
    live.lang = navigator.language || "en-US";
    live.interimResults = true;
    live.continuous = !/android/i.test(navigator.userAgent); // Android repeats every phrase in this mode.
    live.onresult = ({ results }) => {
      written.current = joinSpeech(before, Array.from(results, (r) => r[0].transcript).join(" "), max);
      change.current(written.current);
    };
    live.onerror = ({ error }) => setProblem(speechProblem(error));
    live.onend = () => {
      session.current = null;
      setListening(false);
    };
    written.current = value;
    setProblem(null);
    try {
      live.start();
    } catch {
      setProblem(speechProblem("failed"));
      return;
    }
    session.current = live;
    setListening(true);
  }

  if (!supported) return null;
  return (
    <div className="speak">
      <button type="button" className="button speak-button" aria-pressed={listening} disabled={busy} onClick={toggle}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></svg>
        {listening ? "Stop" : "Say it"}
      </button>
      <p className="field-meta" role="status">{listening ? "Listening. Explain it out loud." : problem}</p>
    </div>
  );
}
