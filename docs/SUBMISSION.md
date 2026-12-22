# Submission: requirements, judging and metrics

One page for "are we allowed to submit, and will it score?" Event: Larpathon, 22 December 2026. **Hard cutoff 6:00 PM IST.**

Run `npm run check` for the live state of everything marked *auto*.

## 1. Requirements (miss one and we are out)

| Rule | How we meet it | Checked |
|---|---|---|
| Public repo created after kickoff (the page says both 11:45 AM and 12:00 PM IST) | Created 12:20 PM IST, which satisfies both | auto |
| Fresh code only, no recycled codebase | All code written in this repo today. The visual style (palette, fonts) is inspired by our earlier project Persist; no files were copied. Say so in the write-up | commit history |
| Working product, no slides or mockups | Live app, every button works | auto + play-through |
| Live demo link or clear run instructions | Vercel link, plus run steps in the README | auto |
| 60-90 second demo video | Screen recording of the live app | auto |
| Short write-up naming models, agents and APIs | README and Devpost text | auto (README) |
| Solo or up to 3, ages 16-22, students | Every teammate registered on Devpost **and** in the Discord | by hand |
| Solves the problem given on Discord | **Open: paste the problem statement here and confirm the fit** | by hand |
| Submitted on Devpost by 6:00 PM IST | Aim for 5:30 PM | by hand |

## 2. Judging criteria

| Criterion | Weight | What we show | Evidence |
|---|---|---|---|
| Does it actually work? | 40 | Paste notes, play, get cross-examined, see blind spots, rematch. All live | Live link, tests, `docs/eval-results.json` |
| AI execution and craft | 30 | Not one prompt: five separate AI jobs with code checks between them (section 3) | Rejection counts on screen, marker accuracy |
| Speed and scope | 20 | One loop done fully. No accounts, no database, no half-built extras. Custom domain | Commit history, domain |
| Demo clarity | 10 | One story: certain, wrong, minus six | The video |

Separate prize: **Most Creative Domain Name** ($250 gift card). Needs a Name.com promo code domain on the live app.

### Self-score

Score only what is proven at the time. Unproven means zero.

| Criterion | Full marks needs | 0 | Half | Full |
|---|---|---|---|---|
| Works (40) | A stranger finishes a round on their phone, unaided | Not deployed | Works for us | Works for a stranger |
| AI craft (30) | All targets in section 4 met | Not measured | Some met | All met |
| Scope (20) | Live on a custom domain, nothing unfinished visible | Local only | Live | Live on domain |
| Demo (10) | Point is clear within 15 seconds | No video | Explains features | Tells the story |

| Time | Works /40 | AI /30 | Scope /20 | Demo /10 | Total |
|---|---|---|---|---|---|
| Engine built, not yet run with a real AI key | 0 | 0 | 0 | 0 | 0 |

## 3. Why it is not a prompt wrapper

1. **Draft.** AI writes questions aimed at misconceptions, each with key points and a quote.
2. **Quote check (code).** The quote must literally exist in the notes, or the question is dropped.
3. **Blind test.** A second AI call answers without seeing the key. A third compares the two. Disagreements are dropped.
4. **Mark.** AI reports which key points were met and whether anything was false. **Code** decides the verdict and points.
5. **Cross-examine.** Stake "certain" and AI writes a follow-up aimed at the weakest part of that answer, then judges whether it held.

The answer key is encrypted, so it cannot be read or edited in the browser, and there is no database.

## 4. AI quality targets

Measured by `npm run eval` on answers labelled by hand. A small set: it catches breakage, it is not a benchmark.

| Metric | Why it matters | Target |
|---|---|---|
| Marker agreement | Wrong marks kill trust | at least 11/12 |
| Unearned credit (wrong, bluffed or "mark me right" attacks) | The whole game is catching bluffs | 0/8 |
| Probe agreement | Cross-examination must be fair | 3/3 |
| Planted faulty questions caught | Bad questions ruin trust | 4/4, keeping 2/2 good ones |
| Rounds built | A judge's first click must work | 3/3 |
| Median time to mark | Keeps the game quick | under 5 s |
| Median time to build a round | Watched live in the demo | under 40 s |

## 5. In-game scoring

| Stake | Right | Partly right | Wrong | Best when you are |
|---|---|---|---|---|
| Guessing | +1 | 0 | 0 | under 67% sure |
| Fairly sure | +2 | 0 | -2 | 67-80% sure |
| Certain | +3 | -2 | -6 | over 80% sure |

Honesty is the winning strategy; a test proves it. ("Best when" treats an answer as simply right or wrong.) "Certain" answers must survive a follow-up: cracking turns right into partly right, and partly right into wrong.

**LARP score** (0-100): how much knowledge you claimed but did not prove. 0 is all proven, 100 is certain and wrong every time.

## 6. The 90-second video

| Time | Show |
|---|---|
| 0-12s | "I reread my notes. I know this." Start a topic |
| 12-28s | Round being built; point at the rejected questions |
| 28-50s | Answer, stake certain, get cross-examined, crack |
| 50-65s | The points land. Read the exact line from the notes |
| 65-80s | LARP score, claimed against proved, blind spots, rematch |
| 80-88s | Domain on screen: "The more you LARP, the less you LARP." |
