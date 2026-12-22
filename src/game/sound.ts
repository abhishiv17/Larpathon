/** Small synthesised sounds, so there are no audio files to load. */
type Note = [frequency: number, at: number, length: number];

const SOUNDS = {
  page: [[520, 0, 0.08], [780, 0.07, 0.12]],
  learned: [[440, 0, 0.1], [554, 0.09, 0.1], [740, 0.18, 0.22]],
  wrong: [[220, 0, 0.16], [155, 0.14, 0.3]],
  touched: [[110, 0, 0.18], [92, 0.05, 0.22]],
  ping: [[1180, 0, 0.06], [1480, 0.07, 0.08]],
  green: [[660, 0, 0.07], [880, 0.06, 0.07], [1100, 0.12, 0.14]],
  stopped: [[1900, 0, 0.09], [1700, 0.08, 0.09], [1900, 0.16, 0.2]],
  barked: [[300, 0, 0.07], [190, 0.05, 0.1], [310, 0.2, 0.07], [180, 0.25, 0.12]],
  tick: [[196, 0, 0.05]],
  tock: [[147, 0, 0.05]],
  bell: [[660, 0, 0.5], [528, 0.35, 0.7]],
  heartbeat: [[62, 0, 0.1], [54, 0.16, 0.12]],
} satisfies Record<string, Note[]>;

let context: AudioContext | undefined;

export function play(name: keyof typeof SOUNDS, muted: boolean): void {
  if (muted) return;
  try {
    context ??= new AudioContext();
    void context.resume();
    const start = context.currentTime + 0.01;
    for (const [frequency, at, length] of SOUNDS[name]) {
      const tone = context.createOscillator();
      const gain = context.createGain();
      tone.type = frequency < 130 ? "sine" : "triangle";
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(frequency < 130 ? 0.35 : 0.12, start + at);
      gain.gain.exponentialRampToValueAtTime(0.001, start + at + length);
      tone.connect(gain).connect(context.destination);
      tone.start(start + at);
      tone.stop(start + at + length);
    }
  } catch {
    // Sound is optional; some browsers block or lack it.
  }
}
