import assert from "node:assert/strict";
import test from "node:test";
import { RATE, render, renderVoice, SILLY, type Synth } from "../src/game/silly.ts";
import { resultSound } from "../src/game/tikku.ts";

// ZzFX opens an audio device when it loads. Node has none, and drawing a wave does not need it.
Object.assign(globalThis, { AudioContext: class {} });
const { ZZFX } = await import("zzfx");
const synth: Synth = ZZFX.buildSamples.bind(ZZFX);

test("every joke sound is audible, short and never clips", () => {
  for (const name of SILLY) {
    const wave = render(synth, name);
    const seconds = wave.length / RATE;
    const peak = wave.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
    assert.ok(wave.every(Number.isFinite), `${name} has broken samples`);
    assert.ok(peak > 0.4 && peak <= 1, `${name} peaks at ${peak}`);
    assert.ok(seconds > 0.05 && seconds < 3, `${name} lasts ${seconds}s`);
  }
});

test("Tikku squeaks quietly, says more for a longer line, and stays silent asleep", () => {
  const short = renderVoice(synth, "calm", "Leave it.")!, long = renderVoice(synth, "calm", "Find your pages. Exam’s at 9. I’m already nervous.")!;
  assert.ok(long.length > short.length);
  assert.ok(long.every((v) => Math.abs(v) <= 0.23));
  assert.equal(renderVoice(synth, "asleep", "You slept."), null);
});

test("the result gets the joke it deserves", () => {
  assert.equal(resultSound(100, 0), "womp");
  assert.equal(resultSound(90, 90), "tada");
  assert.equal(resultSound(20, 60), "tada");
  assert.equal(resultSound(40, 40), "boing");
});
