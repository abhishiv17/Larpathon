import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { buildRound } from "../src/lib/server/build-round.ts";
import type { QuestionKey } from "../src/lib/server/seal.ts";
import type { RoundEvent } from "../src/lib/types.ts";

process.env.GROQ_API_KEY = "test-only";
process.env.AI_ONLY = "groq"; // Never call a real model from here, whatever keys this computer has.
process.env.SEAL_SECRET = "test-only";

const facts = Array.from({ length: 16 }, (_, i) => `Fact number ${i} says that part ${i} of the plant does job ${i}.`);
const notes = facts.join("\n");
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

/** A fake AI. Draft number n writes 4 questions, and `passes[n]` of them survive the checks. With no entry left, it is out of order. */
function fakeAi(passes: number[]) {
  const drafts: { alreadyWritten?: string[] }[] = [];
  globalThis.fetch = (async (_url: unknown, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    const input = JSON.parse(body.messages[1].content);
    const { properties } = body.response_format.json_schema.schema;
    let reply: unknown;
    if (properties.questions) {
      const n = drafts.push(input) - 1;
      if (n >= passes.length) return Response.json({ error: { message: "bad request" } }, { status: 400 });
      reply = { title: `Title ${n}`, questions: [0, 1, 2, 3].map((i) => ({
        concept: `c${n}${i}`, prompt: `Question ${n}-${i}?`, idealAnswer: "a", keyPoints: ["k"], quote: facts[n * 4 + i], bluff: "b",
      })) };
    } else if (properties.answers) reply = { answers: input.questions.map(({ id }: { id: number }) => ({ id, answer: "a", answerable: true })) };
    else reply = { results: input.items.map(({ id }: { id: number }) => ({ id, agrees: id < passes[drafts.length - 1], bluffIsWrong: true })) };
    return Response.json({ choices: [{ message: { content: JSON.stringify(reply) } }] });
  }) as typeof fetch;
  return drafts;
}

test("a good first draft is used as it is", async () => {
  const drafts = fakeAi([4]);
  const round = await buildRound({ notes, count: 3 }, () => {});
  assert.equal(round.questions.length, 3);
  assert.equal(drafts.length, 1);
});

test("too few good questions means writing more, and keeping the good ones", async () => {
  const drafts = fakeAi([1, 2]);
  const events: RoundEvent[] = [];
  const round = await buildRound({ notes, count: 3 }, (e) => events.push(e));
  assert.deepEqual(round.questions.map((q) => q.prompt), ["Question 0-0?", "Question 1-0?", "Question 1-1?"]);
  assert.equal(round.title, "Title 0");
  assert.deepEqual(drafts[1].alreadyWritten, ["Question 0-0?"]);
  assert.deepEqual(round.stats, { drafted: 8, quoteRejected: 0, blindRejected: 5, kept: 3 });
  const seen = events.flatMap((e) => (e.type === "stats" ? [e.stats.drafted] : []));
  assert.deepEqual(seen, [...seen].sort((a, b) => a - b), "the counts on screen never go backwards");
});

test("a level that is one short is topped up to full", async () => {
  const drafts = fakeAi([2, 1]);
  const round = await buildRound({ notes, count: 3 }, () => {});
  assert.equal(round.questions.length, 3);
  assert.equal(drafts.length, 2);
});

test("if it cannot be filled, a short level still beats an error", async () => {
  const drafts = fakeAi([2, 0, 0, 3]);
  assert.equal((await buildRound({ notes, count: 3 }, () => {})).questions.length, 2);
  assert.equal(drafts.length, 3);

  fakeAi([2]); // The AI stops working before it can write the last one.
  assert.equal((await buildRound({ notes, count: 3 }, () => {})).questions.length, 2);
});

test("it gives up after three tries, and a rematch never keeps you waiting", async () => {
  const drafts = fakeAi([0, 0, 0, 4]);
  await assert.rejects(buildRound({ notes, count: 3 }, () => {}), /Too few questions/);
  assert.equal(drafts.length, 3);

  const again = fakeAi([0, 4]);
  const previous: QuestionKey[] = [{ kind: "question", concept: "c", prompt: "p", idealAnswer: "i", keyPoints: ["k"], quote: "q", bluff: "" }];
  await assert.rejects(buildRound({ notes, previous }, () => {}), /Too few questions/);
  assert.equal(again.length, 1);
});
