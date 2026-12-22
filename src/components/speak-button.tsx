"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { joinSpeech, keepListening, speechProblem } from "@/lib/dictation";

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
  /** True from "Say it" until the player stops, even while the browser is between two listens. */
  const wanted = useRef(false);
  const restart = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** When we last heard a word. */
  const heardAt = useRef(0);
  /** What this button wrote that the box has yet to move past, oldest first. Anything else in the box was typed. */
  const written = useRef<string[]>([]);
  const change = useRef(onChange);
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    change.current = onChange;
  });

  function drop() {
    wanted.current = false;
    clearTimeout(restart.current);
    const live = session.current;
    if (!live) return;
    session.current = null;
    live.onresult = live.onerror = live.onend = null; // Nothing heard late may change an answer already sent.
    live.abort();
  }
  useEffect(() => drop, []);

  // Submitting or typing takes over from the microphone.
  useEffect(() => {
    if (!wanted.current && !session.current) return;
    // Words can arrive faster than the box redraws, so it may show something we wrote a moment ago.
    const shown = written.current.indexOf(value);
    if (busy || shown < 0) {
      drop();
      setListening(false);
    } else {
      written.current.splice(0, shown);
    }
  }, [busy, value]);

  function finish(error: string | null) {
    wanted.current = false;
    setListening(false);
    setProblem(error && speechProblem(error));
  }

  function listen() {
    const Recognizer = recognizer();
    if (!Recognizer) return finish("failed");
    const live = new Recognizer();
    const before = written.current.at(-1) ?? "";
    let failure: string | null = null;
    live.lang = navigator.language || "en-US";
    live.interimResults = true;
    live.continuous = !/android/i.test(navigator.userAgent); // Android repeats every phrase in this mode.
    live.onresult = ({ results }) => {
      heardAt.current = Date.now();
      const text = joinSpeech(before, Array.from(results, (r) => r[0].transcript).join(" "), max);
      written.current.push(text);
      change.current(text);
    };
    live.onerror = ({ error }) => {
      failure = error;
    };
    live.onend = () => {
      session.current = null;
      if (!wanted.current) return finish(failure === "no-speech" ? null : failure);
      if (keepListening(failure, Date.now() - heardAt.current)) restart.current = setTimeout(listen, 250);
      else finish(failure ?? "no-speech");
    };
    try {
      live.start();
    } catch {
      return finish("failed");
    }
    session.current = live;
  }

  function toggle() {
    if (wanted.current || session.current) {
      wanted.current = false;
      clearTimeout(restart.current);
      if (session.current) session.current.stop(); // Keeps the last words, then ends by itself.
      else finish(null);
      return;
    }
    wanted.current = true;
    heardAt.current = Date.now();
    written.current = [value];
    setProblem(null);
    setListening(true);
    listen();
  }

  if (!supported) return null;
  return (
    <div className="speak">
      <button type="button" className="button speak-button" aria-pressed={listening} disabled={busy} onClick={toggle}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></svg>
        {listening ? "Stop" : "Say it"}
      </button>
      <p className="field-meta" role="status">{listening ? "Listening. Take your time, and press Stop when you're done." : problem}</p>
    </div>
  );
}
