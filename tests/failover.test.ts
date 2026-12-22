import assert from "node:assert/strict";
import test from "node:test";
import { avoiding, firstThatWorks, ModelError, type Model } from "../src/lib/server/failover.ts";

const chain = (name: string): Model[] => [
  { provider: "groq", id: `${name}-groq` },
  { provider: "gemini", id: `${name}-gemini` },
  { provider: "claude", id: `${name}-claude` },
];

/** Runs the chain, failing the models named in `errors`, and says who was tried. */
async function attempt(models: Model[], errors: Record<string, unknown>, now = 0) {
  const tried: string[] = [];
  const answer = await firstThatWorks(models, async ({ provider }) => {
    tried.push(provider);
    if (errors[provider]) throw errors[provider];
    return provider;
  }, { now: () => now, sleep: async () => {} }).catch((err: unknown) => err);
  return { tried, answer };
}

test("free models go first and Claude is the last resort", async () => {
  assert.deepEqual((await attempt(chain("a"), {})).tried, ["groq"]);
  const down = { groq: new ModelError(503, "down"), gemini: new Error("bad JSON") };
  assert.deepEqual(await attempt(chain("b"), down), { tried: ["groq", "gemini", "claude"], answer: "claude" });
});

test("a rate-limited model is skipped until its wait is over", async () => {
  const models = chain("c");
  await attempt(models, { groq: new ModelError(429, "slow down", 40) }, 0);
  assert.deepEqual((await attempt(models, {}, 39_000)).tried, ["gemini"]);
  assert.deepEqual((await attempt(models, {}, 41_000)).tried, ["groq"]);
});

test("when everything is resting, the one due back first gets a try", async () => {
  const models = chain("d");
  const wait = (seconds: number) => new ModelError(429, "busy", seconds);
  await attempt(models, { groq: wait(60), gemini: wait(20), claude: new ModelError(401, "bad key") });
  assert.deepEqual(await attempt(models, {}, 1000), { tried: ["gemini"], answer: "gemini" });
});

test("a busy model is reported as busy even if a later key is bad", async () => {
  const busy = new ModelError(429, "busy", 60);
  assert.equal((await attempt(chain("f"), { groq: busy, gemini: busy, claude: new ModelError(401, "bad key") })).answer, busy);
});

test("some errors stop the chain instead of moving on", async () => {
  const refusal = new Error("declined");
  let calls = 0;
  await assert.rejects(firstThatWorks(chain("e"), async () => { calls++; throw refusal; }, { stop: (e) => e === refusal }), refusal);
  assert.equal(calls, 1);
});

test("the tester avoids the writer, but not at the cost of using Claude early", () => {
  const order = (avoid?: "groq" | "gemini" | "claude") => avoiding(chain("g"), avoid).map((m) => m.provider);
  assert.deepEqual(order("groq"), ["gemini", "groq", "claude"]);
  assert.deepEqual(order("gemini"), ["groq", "gemini", "claude"]);
  assert.deepEqual(order(), ["groq", "gemini", "claude"]);
});

test("a short rate limit is waited out instead of shown to the player", async () => {
  let clock = 0, calls = 0;
  const only = chain("h").slice(0, 1);
  const answer = await firstThatWorks(only, async () => {
    if (++calls === 1) throw new ModelError(429, "per-minute limit", 5);
    return "ok";
  }, { now: () => clock, sleep: async (ms) => { clock += ms; } });
  assert.equal(answer, "ok");
  assert.ok(clock >= 5000 && clock < 6000);
});

test("an overloaded model gets a second try before the player sees an error", async () => {
  let clock = 0, calls = 0;
  const answer = await firstThatWorks(chain("i").slice(0, 2), async () => {
    if (++calls <= 2) throw new ModelError(503, "high demand");
    return "ok";
  }, { now: () => clock, sleep: async (ms) => { clock += ms; } });
  assert.equal(answer, "ok");
  assert.ok(clock < 10_000);
});

test("a bad key is blamed only when nothing else went wrong", async () => {
  const down = new ModelError(503, "high demand"), bad = new ModelError(401, "bad key");
  assert.equal((await attempt(chain("j"), { groq: down, gemini: down, claude: bad })).answer, down);
  assert.equal((await attempt(chain("k"), { groq: bad, gemini: bad, claude: bad })).answer, bad);
});

test("a model that hangs is skipped for the next player", async () => {
  const models = chain("l");
  await attempt(models, { groq: new DOMException("too slow", "TimeoutError") });
  assert.deepEqual((await attempt(models, {}, 1000)).tried, ["gemini"]);
});
