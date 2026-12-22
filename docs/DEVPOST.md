# Devpost form, ready to paste

**Project name:** 9 AM

**Elevator pitch:** A night-before-the-exam game where skimming your notes feels great, until everything you only think you know starts hunting you.

**Thumbnail:** `docs/media/thumbnail.png` (3:2)

**Gallery, in this order:** `4-rush-hour.png`, `6-result.png`, `3-a-doubt.png`, `5-rapid-fire.png`, `2-skim-or-explain.png`, `1-title.png`

**Built with:** nextjs, react, typescript, html5-canvas, groq, gemini, claude, vercel

**Links:** https://larpathon-rho.vercel.app and https://github.com/abhishiv17/Larpathon

**The problem and the solution, in two sentences:** The night before an exam I reread my notes, feel ready, and then go blank in the hall, because recognising something is not the same as knowing it. 9 AM turns that into a game: skimming fills a "Feels ready" meter that lies and spawns Doubts that hunt you, and the only way to beat them is what works in real life, explaining each idea in your own words before the exam.

## Project story

## The problem

The night before an exam I reread my notes, feel ready, and then go blank in the hall. Recognising something is not the same as knowing it, but at 2 AM they feel identical.

## What it does

**9 AM** is an exploration game set on a dark campus the night before your exam. Pages of your own notes are scattered around it, and the exam is at 9.

For every page you choose:

- **Skim it.** Quick, and it feels great. The "Feels ready" meter jumps. The meter is lying.
- **Explain it** in your own words. Slower, but it is the only thing that works.

Everything you only *think* you know becomes a **Doubt** that follows you through walls and drains your focus. The only way to beat one is to explain the idea properly.

On the way there is chai to drink, a corridor of guards' lights to time, back doors with dogs behind them, a rush hour when the whole campus heads for the hall, and **Kabir**, the friend who explains everything confidently, right or wrong. **Tikku**, a worried little bomb whose fuse is the time you have left, narrates. The meter lies, but Tikku's face doesn't.

At 9 AM the professor asks about your weakest pages. Then you see two bars: *felt ready* and *actually ready*.

There are three modes: The Night Before, Last Hour (about three minutes) and Daily Campus, which is the same level for everyone each day. Use a built-in topic or paste your own notes.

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

## What we're proud of

It's a game first. The study method that works is simply the best strategy, so nobody has to be told to use it.

## What's next

Send a friend your campus and compare how ready you both felt with how ready you were.
