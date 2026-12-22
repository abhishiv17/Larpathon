import { RATE, render, renderVoice, SILLY, type Silly, type Synth } from "./silly.ts";
import type { Mood } from "./tikku.ts";

/** Every sound is synthesised, so there are no audio files to load. These quiet ones are safe to study to. */
type Note = [frequency: number, at: number, length: number];

const SOUNDS = {
  page: [[520, 0, 0.08], [780, 0.07, 0.12]],
  learned: [[440, 0, 0.1], [554, 0.09, 0.1], [740, 0.18, 0.22]],
  wrong: [[220, 0, 0.16], [155, 0.14, 0.3]],
  ping: [[1180, 0, 0.06], [1480, 0.07, 0.08]],
  green: [[660, 0, 0.07], [880, 0.06, 0.07], [1100, 0.12, 0.14]],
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

let synth: Synth | undefined;
const waves = new Map<Silly, Float32Array>();

/**
 * Loads ZzFX and draws every joke sound ahead of time. Call it from a click: phones only allow
 * sound that a tap unlocked. ZzFX opens an audio device on import, so it never loads on the server.
 */
export async function warmUp(): Promise<void> {
  try {
    context ??= new AudioContext();
    void context.resume();
    if (synth) return;
    const { ZZFX } = await import("zzfx");
    synth = ZZFX.buildSamples.bind(ZZFX);
    for (const name of SILLY) waves.set(name, render(synth, name));
  } catch {
    // The game is fine without jokes.
  }
}

function playWave(wave: Float32Array | null | undefined, delay: number, rate: number): void {
  if (!wave) return;
  try {
    context ??= new AudioContext();
    void context.resume();
    const buffer = context.createBuffer(1, wave.length, RATE);
    buffer.getChannelData(0).set(wave);
    const source = context.createBufferSource();
    const gain = context.createGain();
    gain.gain.value = 0.5;
    source.buffer = buffer;
    source.playbackRate.value = rate;
    source.connect(gain).connect(context.destination);
    source.start(context.currentTime + 0.01 + delay);
  } catch {
    // As above: sound is optional.
  }
}

export function playSilly(name: Silly, muted: boolean, delay = 0): void {
  // A little off-pitch each time, so the tenth bonk is still funny.
  if (!muted) playWave(waves.get(name), delay, 0.95 + Math.random() * 0.1);
}

/** Tikku says a line, in squeaks. */
export function speak(mood: Mood, text: string, muted: boolean, delay = 0): void {
  if (!muted && synth) playWave(renderVoice(synth, mood, text), delay, 1);
}
