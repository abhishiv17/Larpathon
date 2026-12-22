import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { gradeAnswer } from "../src/lib/server/grade.ts";
import type { QuestionKey } from "../src/lib/server/seal.ts";

process.env.GROQ_API_KEY = "test-only";
process.env.AI_ONLY = "groq"; // Never call a real model from here, whatever keys this computer has.
process.env.SEAL_SECRET = "test-only";

const key: QuestionKey = {
  kind: "question", concept: "Oxygen", prompt: "Why does the oxygen come from water?",
  idealAnswer: "Water is split.", keyPoints: ["Water is split", "Not from carbon dioxide"], quote: "q", bluff: "b",
};
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

/** Answers each call to the AI with the next reply, and keeps what was asked for. */
function replies(...queue: unknown[]) {
  const asked: { model: string; response_format: { json_schema: { schema: { properties: { points: { required: string[] } } } } } }[] = [];
  globalThis.fetch = (async (_url: unknown, init: RequestInit) => {
    asked.push(JSON.parse(String(init.body)));
    const next = queue.shift();
    if (next === undefined) throw new Error("The AI was asked once too often");
    return Response.json({ choices: [{ message: { content: JSON.stringify(next) } }] });
  }) as typeof fetch;
  return asked;
}

const reply = (met: boolean[], feedback = "f") => ({
  points: Object.fromEntries(met.map((m, i) => [`point${i + 1}`, { evidence: m ? "words" : "none", met: m }])),
  contradicts: false, feedback, followUp: "Why?",
});
const verdictOf = async (stake: 1 | 2 = 2) => {
  const res = await gradeAnswer(key, "Water is split", stake);
  assert.equal(res.status, "final");
  return res.status === "final" ? res : assert.fail();
};

test("a right answer is marked once, with one required field per key point", async () => {
  const asked = replies(reply([true, true]));
  assert.equal((await verdictOf()).verdict, "right");
  assert.equal(asked.length, 1);
  assert.deepEqual(asked[0].response_format.json_schema.schema.properties.points.required, ["point1", "point2"]);
});

test("a reply that skips a key point goes to the next model instead of against the student", async () => {
  const asked = replies({ ...reply([]), feedback: "This is accurate" }, reply([true, true]));
  assert.equal((await verdictOf()).verdict, "right");
  assert.notEqual(asked[0].model, asked[1].model);
});

test("wrong needs two opinions, and the feedback comes from the one that counts", async () => {
  replies(reply([false, false], "first"), reply([true, true], "second"));
  const saved = await verdictOf();
  assert.equal(saved.verdict, "right");
  assert.equal(saved.feedback, "second");
  assert.equal(saved.points, 2);

  replies(reply([false, false], "first"), reply([false, false], "second"));
  const wrong = await verdictOf();
  assert.equal(wrong.verdict, "wrong");
  assert.equal(wrong.feedback, "first");
});

test("if nobody can give a second opinion, the first mark stands", async () => {
  replies(reply([false, false], "first"), {}, {});
  assert.equal((await verdictOf()).verdict, "wrong");
});
