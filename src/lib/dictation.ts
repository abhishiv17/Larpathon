/** Puts what was said after what was already written, tidied up to read like typing. */
export function joinSpeech(written: string, heard: string, max: number): string {
  const said = heard.replace(/\s+/g, " ").trim();
  if (!said) return written.slice(0, max);
  const before = written.trimEnd();
  const starts = before === "" || /[.!?]$/.test(before);
  return `${before}${before ? " " : ""}${starts ? said[0].toUpperCase() + said.slice(1) : said}`.slice(0, max);
}

/** What to tell the player when the browser stops listening with an error. Null when nothing went wrong. */
export function speechProblem(code: string): string | null {
  if (code === "aborted") return null;
  if (code === "no-speech") return "I didn't hear anything. Try again, or type it.";
  if (code === "not-allowed") return "The microphone is blocked. Allow it in your browser, or type your answer.";
  if (code === "audio-capture") return "No microphone found. Type your answer instead.";
  return "Voice isn't working in this browser right now. Type your answer instead.";
}

/** How long the microphone waits through silence before it turns itself off. */
export const QUIET_LIMIT = 60_000;

/** Browsers stop listening after every pause. True when we should start again, because the player is only thinking. */
export function keepListening(error: string | null, quietFor: number): boolean {
  return (error === null || error === "no-speech") && quietFor < QUIET_LIMIT;
}
