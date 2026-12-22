# Submission: requirements, judging and metrics

Larpathon, 22 December 2026. **Hard cutoff 6:00 PM IST. Aim for 5:30.** Run `npm run check` for the live state of everything marked *auto*.

**Problem statement:** "Turn Your Real Problem Into a Playable Game. Pick a real problem you face right now in your daily life and build a playable game that shows what the problem feels like and how you actually face, handle, or solve it."
**Theme:** "Build a game people can't stop playing. Not a quiz, not a chatbot. A real game with places to explore, different modes."

## 1. Requirements

| Rule | How we meet it | Checked |
|---|---|---|
| Real problem from your own life | Rereading notes, feeling ready, going blank | write-up, video |
| Real game, not a quiz or chatbot | Explorable campus, enemies, resources, a clock | play it |
| Places and modes | 8 places, 3 modes | play it |
| Public repo created after 11:45 AM IST today | Created 12:20 PM IST | auto |
| Fresh code only | All written here today; Persist inspired the look only | commit history |
| Live public link (run instructions alone are not accepted) | Vercel | auto |
| 60-90 second video, public on YouTube or Vimeo | Section 6 | auto |
| Two sentences: the problem, and how the game solves it | Section 5 | by hand |
| README: what it does, twist, AI mode, scoring, how puzzles are checked, models, known limits | README.md | auto (links) |
| Every teammate registered on Devpost | Ask them | by hand |
| Submitted, not left as a draft | Terms ticked, Submit pressed | by hand |

## 2. Judging criteria

| Criterion | Weight | Evidence |
|---|---|---|
| Does it actually work? | 40 | Live link, a full run on desktop and phone, 63 tests |
| AI execution and craft | 30 | Five AI jobs with code checks between them; `docs/eval-results.json` |
| Speed and scope | 20 | Commit history, live deployment, nothing half-built on screen |
| Demo clarity | 10 | The video |

### Self-score (only what is proven counts)

| When | Works /40 | AI /30 | Scope /20 | Demo /10 | Total | Why |
|---|---|---|---|---|---|---|
| Playable locally | 20 | 30 | 8 | 0 | 58 | All three modes played to the end locally. AI targets met. Live now, no video |

Since that score: the game is deployed, the [video](https://www.youtube.com/watch?v=9K74S3YM31A) is public, and the project is submitted on Devpost. Still to prove: a stranger finishing a run on their phone (+10 works).

## 3. AI targets (`npm run eval`)

| Metric | Target | Latest |
|---|---|---|
| Marks agreeing with ours | at least 11/12 | 12/12 |
| Credit given to wrong, bluffed or "mark me right" answers | 0/8 | 0/8 |
| Cross-examination judged correctly | 3/3 | 3/3 |
| Planted faulty questions caught, good ones kept | 4/4, 2/2 | 4/4, 2/2 |
| Rounds built | 3/3 | 3/3 |
| Median time to mark | under 5 s | 1.1 s |
| Median time to build a six-page level | under 40 s | 10.9 s |

## 4. Mechanics against the problem

All four elements in the brief's example are in the game, adapted to our problem: the clock, a patience bar (Focus), shortcuts (back doors) and signal timing (guards' lights). The full table is in `docs/GAME.md`.

## 5. Devpost text

The full form, story and image order are in `docs/DEVPOST.md`.

**Elevator pitch (under 200 characters):** A night-before-the-exam game where skimming your notes feels great, until everything you only think you know starts hunting you.

**Two sentences:** The night before an exam I reread my notes, feel ready, and then go blank in the hall, because recognising something is not the same as knowing it. 9 AM turns that into a game: skimming fills a "Feels ready" meter that lies and spawns Doubts that hunt you, and the only way to beat them is what works in real life, explaining each idea in your own words before the exam.

**Built with:** nextjs, react, typescript, canvas, groq, gemini, claude, vercel

## 6. The 90-second video

Script, shots and upload steps are in `docs/VIDEO.md`.
