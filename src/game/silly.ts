import type { Mood } from "./tikku.ts";

/**
 * The joke sounds, for the campus and the result only. Study panels keep the quiet ones in sound.ts.
 * Each is a stack of ZzFX layers, made from scratch: the famous meme clips are not free to use.
 */

/** ZzFX's settings, by name. https://github.com/KilledByAPixel/ZzFX */
type Layer = {
  at?: number; volume?: number; hz: number; attack?: number; sustain?: number; release?: number;
  /** 0 sine, 1 triangle, 2 saw, 3 tan, 4 noise. */
  shape?: number;
  /** Under 1 is fatter, which lets small speakers play a low note. */
  curve?: number;
  /** Pitch change, in units of 500 Hz a second, and how that change itself changes. */
  slide?: number; bend?: number;
  repeat?: number; tremolo?: number; delay?: number;
  /** Negative keeps what is below about twice this many Hz, positive keeps what is above. */
  filter?: number;
};

const horn = (at: number, sustain: number): Layer[] =>
  [392, 494, 587].map((hz) => ({ at, hz, sustain, attack: 0.01, release: 0.06, shape: 2, volume: 0.5, slide: -0.05, filter: -1500 }));
const trombone = (at: number, hz: number, sustain: number, wobble = 0): Layer => (
  { at, hz, sustain, attack: 0.04, release: 0.12, shape: 2, slide: -0.05, filter: -520, ...(wobble ? { repeat: 0.16, tremolo: wobble } : {}) }
);
const yap = (at: number, hz: number): Layer => ({ at, hz, attack: 0.01, sustain: 0.03, release: 0.07, shape: 2, slide: 8, bend: -140, filter: -900 });

const RECIPES = {
  /** A Doubt got you. */
  boom: { level: 0.95, layers: [
    { hz: 98, sustain: 0.08, release: 1.1, curve: 0.3, slide: -0.09, delay: 0.09 },
    // Laptops and phones cannot play the bass, so these carry the hit there.
    { hz: 330, sustain: 0.02, release: 0.3, curve: 0.6, slide: -1.3 },
    { hz: 260, release: 0.12, shape: 4, volume: 0.5, filter: -900 },
  ] },
  /** You walked into somebody. */
  bonk: { level: 0.6, layers: [
    { hz: 560, sustain: 0.01, release: 0.11, curve: 1.3, slide: -5 },
    { hz: 1240, release: 0.035, shape: 1, volume: 0.45, slide: -6 },
  ] },
  bark: { level: 0.6, layers: [yap(0, 430), yap(0.17, 470), yap(0.42, 400)] },
  /** The guard's whistle, then the let-down. */
  whistle: { level: 0.5, layers: [
    { hz: 2250, attack: 0.01, sustain: 0.13, release: 0.04, repeat: 0.036, tremolo: 0.45 },
    { at: 0.22, hz: 2250, attack: 0.01, sustain: 0.36, release: 0.08, repeat: 0.036, tremolo: 0.45 },
    { ...trombone(0.72, 185, 0.12), volume: 0.8 }, { ...trombone(0.95, 139, 0.3), volume: 0.8 },
  ] },
  snore: { level: 0.6, layers: [0, 1.15].flatMap((at): Layer[] => [
    { at, hz: 74, attack: 0.3, sustain: 0.12, release: 0.12, shape: 2, repeat: 0.045, tremolo: 0.4, filter: -420 },
    { at: at + 0.62, hz: 980, attack: 0.08, sustain: 0.05, release: 0.3, volume: 0.22, slide: -1 },
  ]) },
  /** Rush hour. */
  airhorn: { level: 0.55, layers: [...horn(0, 0.07), ...horn(0.16, 0.07), ...horn(0.32, 0.07), ...horn(0.48, 0.55)] },
  /** Focus is nearly gone. */
  uhoh: { level: 0.45, layers: [
    { hz: 392, attack: 0.01, sustain: 0.09, release: 0.05, curve: 0.8 }, { at: 0.2, hz: 294, attack: 0.01, sustain: 0.16, release: 0.12, curve: 0.8 },
  ] },
  /** You felt ready. You were not. */
  womp: { level: 0.85, layers: [
    { hz: 98, sustain: 0.05, release: 0.7, curve: 0.3, slide: -0.09 },
    { hz: 330, sustain: 0.02, release: 0.25, curve: 0.6, slide: -1.3, volume: 0.8 },
    trombone(0.55, 294, 0.17), trombone(0.88, 277, 0.17), trombone(1.21, 262, 0.17), trombone(1.54, 247, 0.85, 0.35),
  ] },
  tada: { level: 0.6, layers: [
    ...[262, 330, 392].map((hz): Layer => ({ hz, attack: 0.01, sustain: 0.07, release: 0.05, shape: 2, volume: 0.5, filter: -1400 })),
    ...[349, 440, 523, 698].map((hz): Layer => ({ at: 0.17, hz, attack: 0.02, sustain: 0.55, release: 0.4, shape: 2, volume: 0.5, filter: -1600 })),
  ] },
  boing: { level: 0.5, layers: [{ hz: 300, sustain: 0.12, release: 0.45, curve: 0.5, slide: 1.7, repeat: 0.075, tremolo: 0.35 }] },
} satisfies Record<string, { level: number; layers: Layer[] }>;

export type Silly = keyof typeof RECIPES;
export const SILLY = Object.keys(RECIPES) as Silly[];

/** What ZzFX's buildSamples does: numbers in, a wave out. */
export type Synth = (...settings: (number | undefined)[]) => Float32Array;
export const RATE = 44100;

/** Mixes the layers into one wave whose loudest point is exactly `level`. */
function mix(synth: Synth, layers: Layer[], level: number): Float32Array {
  const waves = layers.map((l) => ({
    start: Math.round((l.at ?? 0) * RATE),
    wave: synth(l.volume ?? 1, 0, l.hz, l.attack ?? 0, l.sustain ?? 0, l.release ?? 0.1, l.shape ?? 0, l.curve ?? 1, l.slide ?? 0, l.bend ?? 0,
      0, 0, l.repeat ?? 0, 0, 0, 0, l.delay ?? 0, 1, 0, l.tremolo ?? 0, l.filter ?? 0),
  }));
  const out = new Float32Array(Math.max(...waves.map(({ start, wave }) => start + wave.length)));
  for (const { start, wave } of waves) for (let i = 0; i < wave.length; i++) out[start + i] += wave[i];
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  return peak ? out.map((v) => (v / peak) * level) : out;
}

export const render = (synth: Synth, name: Silly) => mix(synth, RECIPES[name].layers, RECIPES[name].level);

/** Tikku talks in squeaks, a few per line. The mood sets how high, how fast and which way they bend. */
const VOICES: Record<Mood, { hz: number; gap: number; bend: number } | null> = {
  calm: { hz: 560, gap: 0.095, bend: 0 },
  suspicious: { hz: 430, gap: 0.12, bend: -0.8 },
  worried: { hz: 640, gap: 0.085, bend: -1.6 },
  proud: { hz: 620, gap: 0.085, bend: 1.8 },
  frantic: { hz: 840, gap: 0.06, bend: 1 },
  ringing: { hz: 900, gap: 0.055, bend: 0 },
  asleep: null,
};

export function renderVoice(synth: Synth, mood: Mood, text: string, random: () => number = Math.random): Float32Array | null {
  const voice = VOICES[mood];
  if (!voice) return null;
  const squeaks = Math.min(9, Math.max(3, Math.round(text.length / 7)));
  return mix(synth, Array.from({ length: squeaks }, (_, i) => ({
    at: i * voice.gap, hz: voice.hz * (0.82 + random() * 0.42), attack: 0.008, sustain: voice.gap * 0.3, release: voice.gap * 0.45,
    shape: 1, curve: 0.8, slide: voice.bend, volume: 0.7 + random() * 0.3,
  })), 0.22);
}
