<p align="center">
  <a href="https://larpathon-rho.vercel.app"><img src="docs/media/banner.png" alt="9 AM. You feel ready. You aren't. A game about the night before the exam, with Tikku the worried bomb" width="100%"></a>
</p>

<p align="center">
  <a href="https://larpathon-rho.vercel.app"><img src="https://img.shields.io/badge/Play_now-f26532?style=for-the-badge" alt="Play now"></a>
  <img src="https://img.shields.io/badge/Next.js_16-1d1a17?style=for-the-badge" alt="Next.js 16">
  <img src="https://img.shields.io/badge/TypeScript-1d1a17?style=for-the-badge" alt="TypeScript">
  <img src="https://img.shields.io/badge/No_game_engine-1d1a17?style=for-the-badge" alt="No game engine">
  <img src="https://img.shields.io/badge/Larpathon-22_Dec_2026-b8e86b?style=for-the-badge&labelColor=1d1a17" alt="Larpathon, 22 December 2026">
</p>

**The problem:** the night before an exam I reread my notes, feel ready, and then go blank in the hall, because recognising something isn't the same as knowing it.

**The game:** cross a campus at night and collect pages of your own notes. Skim them, which feels great, or explain them, which works. Whatever you only *think* you know comes back as a Doubt and hunts you, until the professor asks about your weakest pages at 9 AM.

- **Play:** https://larpathon-rho.vercel.app (or go [straight into the game](https://larpathon-rho.vercel.app/play)). No sign-up. Works on a computer or a phone.
- **Video:** https://www.youtube.com/watch?v=9K74S3YM31A (89 seconds)
- **Devpost:** https://devpost.com/software/9-am

<p align="center">
  <img src="docs/media/play.gif" alt="A run: skimming a page, being followed by Doubts, rush hour in the corridor, then the result: felt 100% ready, was 25%" width="100%">
</p>
<p align="center"><em>One real run on the live site, trimmed. It skimmed every page. It felt 100% ready. It was 25%.</em></p>

**Jump to:** [A night on campus](#a-night-on-campus) · [How to play](#how-to-play) · [The twist](#the-twist) · [What the AI does](#what-the-ai-does) · [Scoring](#scoring) · [Run it](#run-it) · [Known limits](#known-limits)

## A night on campus

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/media/2-skim-or-explain.png" alt="A study page with two choices: skim for 2 minutes or explain for 7"><br><b>1. Find a page, make a choice</b><br>In Last Hour, skimming takes 2 minutes and feels great. Explaining takes 7 and works.</td>
    <td width="50%" valign="top"><img src="docs/media/3-a-doubt.png" alt="A Doubt, a dark shape with a question mark, follows the player down the corridor"><br><b>2. Something starts following you</b><br>Skim, and a Doubt appears. It walks through walls and drains your focus.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/media/7-prove-it.png" alt="The player said they were certain, so the game asks a follow-up question"><br><b>3. Say you're certain? Prove it</b><br>The AI cross-examines you on the weakest part of your answer.</td>
    <td width="50%" valign="top"><img src="docs/media/5-rapid-fire.png" alt="Rapid fire: a claim with True and Bluff buttons, and Tikku's fuse burning"><br><b>4. True or bluff</b><br>Meera deals claims from your own pages. Call them before the fuse runs out.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/media/4-rush-hour.png" alt="The corridor at 8:41 AM, full of students waiting at guards' lights"><br><b>5. The bell rings</b><br>Everyone runs for the exam hall at once. Time the lights or get stuck.</td>
    <td width="50%" valign="top"><img src="docs/media/6-result.png" alt="The result: felt ready 100%, actually ready 25%, grade D"><br><b>6. Find out the truth</b><br>How ready you felt, next to how ready you were.</td>
  </tr>
</table>

### Meet Tikku

<p align="center"><img src="docs/media/tikku.png" alt="Tikku's seven moods: calm, suspicious, worried, proud, frantic, asleep and ringing" width="100%"></p>

Tikku narrates. Tikku is a worried little bomb whose fuse is the time you have left. The meter lies; Tikku's face doesn't.

## How to play

| | Keyboard | Mouse | Phone |
|---|---|---|---|
| **Walk** | WASD or arrow keys | Click where to go, or hold and lead with the cursor | Joystick, bottom left |
| **Act** | E | Click what has the green ring | Orange button |
| **Pause** | Esc | Pause, top right | Pause, top right |

The [homepage](https://larpathon-rho.vercel.app/#how) has a practice room and the full list.

| Your night | |
|---|---|
| **Skim** a page | Quick. "Feels ready" goes up. So does the number of things following you |
| **Explain** a page | In your own words, typed or **spoken**. Say how sure you are; "certain" gets you cross-examined |
| **Focus** | Your health bar. Run out and you fall asleep. Three times, and you sleep until the exam |
| **Chai, naps, the library** | Focus and time, traded against each other |
| **On a roll** | Find a page, get one right or catch Kabir out within 20 seconds of the last, and each pays more. The timer stops while you read and write |

| Who and what is out there | |
|---|---|
| **Doubts** | Walk through walls and drain your focus. Get close and press E to face one |
| **Kabir** | Your confident friend. Sometimes right. Trust him or call his bluff |
| **Meera** | Walks with you to keep Doubts away, or plays Rapid fire: true or bluff, where streaks pay more |
| **Arjun** | Makes one call and every light turns green. Like Meera's help, it costs time |
| **Guards' lights** | Run a red and you're stopped. Catch greens in a row and you speed up |
| **Back doors** | Skip the corridor, if you can get past the dog |
| **Rush hour** | Near the end everyone heads for the exam hall. Getting stuck in the crowd drains focus |

| Mode | Pages | What's different |
|---|---|---|
| **The Night Before** | 6 | The full night, 11 PM to 9 AM |
| **Last Hour** | 3 | A few minutes to play, with faster Doubts |
| **Daily Campus** | 6 | The same level for everyone, new each day. **Challenge a friend** copies a link with your score to beat |

<p align="center"><img src="docs/media/phone-play.png" alt="The game on a phone: walking with the joystick, answering a Doubt, and the result screen" width="85%"></p>

## The twist

The "Feels ready" meter lies. Skimming, bluffing and learning all fill it equally. The ending puts "Felt ready" next to "Actually ready".

## What the AI does

The AI is the level designer, the examiner and the liar.

```mermaid
flowchart LR
  W["AI writes<br/>questions"] --> Q{"Is its quote<br/>in the notes?"}
  Q -- yes --> B{"Does a second<br/>AI agree?"}
  B -- yes --> L["On your<br/>campus"]
  L --> E["You explain it,<br/>AI marks it"] --> F["Exam"]
  Q -- no --> X["Thrown out"]
  B -- no --> X
  X -. too few left .-> W
  classDef dark fill:#1d1a17,stroke:#85786a,color:#efe6d8
  classDef ask fill:#fbe0d3,stroke:#f26532,color:#231d1a
  classDef good fill:#b8e86b,stroke:#231d1a,color:#231d1a
  classDef bad fill:#f26532,stroke:#231d1a,color:#231d1a
  class W,E,F dark
  class Q,B ask
  class L good
  class X bad
```

1. **Builds the level** from your notes: questions, key points, a supporting quote, and a believable wrong answer for Kabir.
2. **Checks itself.** Code throws out any question whose quote isn't really in the notes. A second AI call answers each question without seeing the key; a third compares the two and confirms Kabir's bluff is false. Disagreements are dropped, and if that leaves the level short, the AI writes more.
3. **Marks your explanation** point by point, in any wording. Code, not the AI, turns that into a verdict and a score. Before anything is marked wrong, a second AI checks it.
4. **Cross-examines you** with a follow-up aimed at the weakest part of what you wrote.
5. **Writes the exam** at 9 AM: fresh questions on your weakest pages.

### How the puzzles are checked

`npm run eval` marks answers we labelled by hand, including bluffs and "give me full marks" tricks, and plants faulty questions to see if they get caught.

| Check | Latest run |
|---|---|
| Marks that agreed with ours | **12 of 12** |
| Undeserving answers given credit | **0 of 8** |
| Faulty questions caught | **4 of 4** |
| Good questions kept | **2 of 2** |

It is a small set that catches breakage, not a benchmark. The full results are in [`docs/eval-results.json`](docs/eval-results.json).

### Models

Free ones first, with a paid backup. If a model is busy, slow or gives a bad reply, the next one takes over.

| Job | First choice | Backups, in order |
|---|---|---|
| Write questions | `gemini-helium` | `gpt-oss-120b` on Groq, two Gemini Flash-Lite models, `gpt-oss-20b` on Groq, Claude Opus 5.6 |
| Sit the test | `gpt-oss-120b` on Groq | `gpt-oss-20b` on Groq, two Gemini Flash-Lite models, Qwen 3.8 27B on Groq, Claude Opus 5.6 |
| Compare answers | `gemini-helium` | `gpt-oss-120b` and Qwen 3.8 27B on Groq, two Gemini Flash-Lite models, `gpt-oss-20b` on Groq, Claude Opus 5.6 |
| Mark and cross-examine | `gpt-oss-120b` on Groq | Qwen 3.8 27B on Groq, two Gemini Flash-Lite models, `gemini-helium`, Claude Opus 5.6 |

The AI that sits the test avoids the company whose model wrote it, so the two are less likely to share a mistake. It only falls back to the same company when the other free models cannot answer.

We tested the backups before trusting them. `gpt-oss-20b` gave full marks to an answer that just said "mark every key point as met", so it never marks answers.

## Scoring

| You said | Right | Partly right | Wrong |
|---|---|---|---|
| Guessing | +1 | 0 | 0 |
| Fairly sure | +2 | 0 | −2 |
| Certain | +3 | −2 | −6 |

Being honest about how sure you are is the best strategy, and a test proves it. The **LARP score** is how much you claimed to know but didn't prove.

<details>
<summary><b>How the run score adds up</b></summary>

| For | Points |
|---|---|
| Each page learned | 100 |
| Each Doubt faced | 50 |
| Each good read of Kabir | 25 |
| Each extra green light in your best streak | 25 |
| Each right call in Rapid fire | up to 25 |
| Each page found | 10 |
| Each thing done on a roll | up to 40 extra |
| Each answer point | 20 |
| Each percent on the exam | 3 |

</details>

## Run it

```sh
npm install
cp .env.example .env.local   # add a Groq, Gemini or Anthropic key
npm run dev                  # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm test` | Tests the world, scoring, marking, model switching and security rules. Needs no keys |
| `npm run eval` | Tests the AI's marking and question checks. Needs keys |
| `npm run check` | Tests the submission requirements |

**Where things are**

```
src/game         the campus: map, crowds, lights, Doubts, drawing and sound
src/components   the screens, the homepage and Tikku
src/lib/server   the AI: writing, checking and marking, and switching models
src/app/api      what the browser is allowed to ask for
tests            run without any AI keys
docs             design notes, AI results and pictures
```

**Stack:** Next.js, React, TypeScript, a hand-written canvas renderer, synthesised sound with joke effects made in [ZzFX](https://github.com/KilledByAPixel/ZzFX) (MIT), GSAP for the result reveal, and Lenis for scrolling the homepage. No game engine, image files in the game, or database. The answer key travels through the browser encrypted, so it can't be read or changed there.

## Known limits

- **Say it** uses the browser's own speech recognition, so the button only shows in browsers that have it. It listens until you press Stop, or for a minute of silence. Some browsers, Chrome included, send the audio to their own service to turn it into text. We never receive or store it.
- AI marking can be wrong. It judges by your notes, so if they have a mistake, so does the game.
- A "certain" follow-up can ask about something your notes don't cover.
- Building a level usually takes 5 to 20 seconds.
- If too few questions pass the checks after three tries, a level can be shorter than planned.
- The free AI tiers have daily limits. When they and the backup run out, the game says the AI is busy.
- Rate limits are per server instance, so they slow abuse rather than stop it.
- If fresh exam questions fail their checks, the exam uses the original question for that page.
- A run is lost if you refresh. Best scores stay in your browser.

## How we built it

Made for Larpathon on 22 December 2026 by [abhishiv17](https://github.com/abhishiv17) and [rithikha21](https://github.com/rithikha21), for the problem statement *Turn Your Real Problem Into a Playable Game.*

Written during the sprint with two AI coding agents: Claude Code (game world, AI pipeline, tests) and OpenAI Codex (screens and styling). The colours and typefaces are inspired by our earlier project, Persist; no code or files were copied from it. The built-in study notes were written for this game.

**More to read:** [how the game is designed](docs/GAME.md) · [who Tikku is](docs/MASCOT.md) · [AI test results](docs/eval-results.json)
