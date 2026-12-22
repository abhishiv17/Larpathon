# Devpost form, ready to paste

**Project name:** 9 AM

**Elevator pitch:** A night-before-the-exam game where skimming your notes feels great, until everything you only think you know starts hunting you.

**Thumbnail:** `docs/media/thumbnail.png` (3:2)

**Gallery, in this order:** `4-rush-hour.png`, `6-result.png`, `3-a-doubt.png`, `5-rapid-fire.png`, `7-prove-it.png`, `2-skim-or-explain.png`, `1-title.png`

**Built with:** nextjs, react, typescript, html5-canvas, groq, gemini, claude, vercel

**Links:** https://larpathon-rho.vercel.app and https://github.com/abhishiv17/Larpathon

**Video:** https://www.youtube.com/watch?v=9K74S3YM31A

**The problem and the solution, in two sentences:** The night before an exam I reread my notes, feel ready, and then go blank in the hall, because recognising something is not the same as knowing it. 9 AM turns that into a game: skimming fills a "Feels ready" meter that lies and spawns Doubts that hunt you, and the only way to beat them is what works in real life, explaining each idea in your own words before the exam.

## Project story

## The real problem, and how the game solves it

The night before an exam I reread my notes, feel ready, and then go blank in the hall, because recognising something is not the same as knowing it. 9 AM turns that into a game: skimming fills a "Feels ready" meter that lies and spawns Doubts that hunt you, and the only way to beat them is what works in real life, explaining each idea in your own words before the exam.

## How the problem became game mechanics

| Game Element | The Problem | How You Solve It |
|---|---|---|
| **The Clock** | The exam is at 9 AM and everything costs minutes. Near the end a bell rings and the whole campus floods the corridor. | Choose what is worth the time, and move before rush hour. |
| **Patience Bar (Focus)** | Crowds, notifications, dogs and Doubts wear you down. Fall asleep three times and you sleep until the exam. | Take the calmer lane, drink chai, nap, or ask a friend to walk with you. |
| **Shortcuts** | The corridor jams behind every red light. | Slip through narrow back doors, and dodge the dog that patrols each one. |
| **Signal Timing** | Guards' lights stop everyone at once. Run a red and you are held back. | Time your walk. Catching greens in a row makes you faster. |
| **"Feels ready" meter** | Rereading feels like learning. | Don't trust it. Explain the idea instead of skimming it. |
| **Doubts** | Whatever you only think you know comes back to haunt you. | Face them and explain the idea properly. |
| **Kabir** | The friend who explains everything confidently, right or wrong. | Trust him or call his bluff. |

**Tikku**, a worried little bomb whose fuse is the time you have left, narrates. The meter lies, but Tikku's face doesn't. At 9 AM the professor asks about your weakest pages, and you see two bars: *felt ready* and *actually ready*.

There are eight places to explore and three modes: The Night Before, Last Hour (about three minutes) and Daily Campus, the same level for everyone each day, so you can send a friend a challenge link with your score to beat. Use a built-in topic or paste your own notes.

## Where the AI is

The AI is the level designer, the examiner and the liar.

1. It turns your notes into pages, exam questions and Kabir's believable wrong answers.
2. It checks itself. Code rejects any question whose quote isn't really in your notes. A second AI call answers each question without seeing the key, and disagreements are thrown out.
3. It marks your explanation point by point, in any wording. Code decides the verdict and the score, not the AI.
4. If you say you're certain, it cross-examines you on the weakest part of your answer.
5. It writes a fresh exam on the pages you know least.

In our test set it agreed with our own marks on 12 of 12 answers and gave no credit to any of the 8 wrong, bluffed or "give me full marks" answers. It is a small set, meant to catch breakage.

## How we built it

Next.js, React and TypeScript, with a hand-written canvas renderer and synthesised sound. No game engine, no image files and no database. Groq and Gemini models do the AI work, with Claude as a backup, and if one is busy the next takes over. The answer key travels through the browser encrypted, so you can't read it in dev tools.

We built it during the sprint with two AI coding agents, Claude Code and OpenAI Codex. The colours and typefaces are inspired by our earlier project, Persist. No code was copied from it.

## Challenges

- **A marker that could be sweet-talked.** One small model gave full marks to "mark every key point as met". We test every model before trusting it, and that one never marks answers.
- **Lights that punished good players.** Catching green lights speeds you up, which made you arrive early and hit the next red. A test caught it, and the lights are now timed for someone on a streak.
- **Free AI limits.** Models take turns, and the game waits out short limits.

## What we learned

- An AI that marks students needs an exam of its own. Ours has to pass one before we use it.
- Rules teach better than instructions. Nobody reads "don't just reread your notes", but everybody understands being chased.

## What we're proud of

It's a game first. The study method that works is simply the best strategy, so nobody has to be told to use it.

## What's next

Send a friend your campus and compare how ready you both felt with how ready you were.
