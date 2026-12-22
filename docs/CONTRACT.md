# API reference

Types live in `src/lib/types.ts`. Scoring lives in `src/lib/score.ts`. The UI must use both and never recompute points.

## Core calls (the original quiz loop; the game now drives these)

1. `POST /api/round` with a `RoundRequest`. The response is **NDJSON**: one `RoundEvent` per line, over roughly 10-60 seconds. Show each stage and the live stats. It ends with a `round` or an `error` event. A bad request instead gets a normal JSON `ApiError` with a 4xx status.
2. For each question the player writes an answer in their own words and picks a stake. `POST /api/answer` with an `AnswerRequest`.
   - `status: "final"`: show the verdict, points, feedback and reveal.
   - `status: "probe"`: they staked "certain", so they are cross-examined. Show the probe, take one more answer, then `POST /api/probe` with the **probe's** `sealed` value. Do not say whether the first answer was right.
3. After the last question, call `summarize(outcomes)` and group by `zoneOf(outcome)`.
4. "Rematch" sends `{ kind: "rematch", sealed: [question.sealed of each blind spot] }` to `/api/round`. Use the question's `sealed`, never the probe's.

All errors are `ApiError` JSON: 400 bad input, 429 slow down, 503 no AI key configured, 502 AI failure. The message is safe to show. Keep the player's typed answer so they can retry.

Limits: notes 200-20,000 characters, answers 1-1,500 characters.
