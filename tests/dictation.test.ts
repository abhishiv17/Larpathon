import assert from "node:assert/strict";
import test from "node:test";
import { joinSpeech, keepListening, QUIET_LIMIT, speechProblem } from "../src/lib/dictation.ts";

test("speech fills an empty box like typing would", () => {
  assert.equal(joinSpeech("", "  oxygen comes   from water ", 100), "Oxygen comes from water");
});

test("speech carries on from what is already written", () => {
  assert.equal(joinSpeech("Oxygen comes ", "from water", 100), "Oxygen comes from water");
  assert.equal(joinSpeech("It splits water.", "that frees oxygen", 100), "It splits water. That frees oxygen");
});

test("silence changes nothing, and speech never goes past the limit", () => {
  assert.equal(joinSpeech("My answer", "  ", 100), "My answer");
  assert.equal(joinSpeech("abc", "defgh", 6), "abc de");
});

test("stopping on purpose is not a problem, but a blocked microphone is explained", () => {
  assert.equal(speechProblem("aborted"), null);
  assert.match(speechProblem("not-allowed")!, /Allow it/);
  assert.match(speechProblem("anything else")!, /Type your answer/);
});

test("the microphone stays on through a pause, but not through a real problem or a long silence", () => {
  assert.equal(keepListening(null, 5_000), true);
  assert.equal(keepListening("no-speech", 8_000), true);
  assert.equal(keepListening("no-speech", QUIET_LIMIT), false);
  for (const error of ["not-allowed", "audio-capture", "network"]) assert.equal(keepListening(error, 0), false);
});
