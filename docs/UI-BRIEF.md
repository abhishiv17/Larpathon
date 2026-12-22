# UI brief: Sure?

A web game that catches what you only *think* you know. Audience: students, phone and laptop. Tone: dry, quick, a little cheeky; never mean. No mascot and no illustrated characters.

## You own
`src/app/page.tsx`, `src/app/layout.tsx`, `src/app/globals.css`, `src/components/**`, `src/app/icon.svg`.
Do NOT edit `src/lib/**`, `src/app/api/**`, `scripts/**`, `docs/**`, `package.json` or run git. Add no dependencies. The API is being written at the same time; code to `docs/CONTRACT.md` and `src/lib/types.ts`. Import `TOPICS`' id, title and subject from `src/lib/topics.ts`.

Write everything from scratch. Do not open, read or copy any file outside this repository: hackathon rules require new code only.

## Look
Warm paper and ink, chunky and tactile, like cut-out cards on a desk.
- Page `#f7f4ec` with a faint dot grid (`#e9e2d4`, 20px), ink `#231d1a`, cards `#fffdfa`, muted fill `#eee8df`, muted text `#6b645c`
- Orange `#f26532` for the main action and danger moments, lime `#b8e86b` for proven knowledge
- White text on orange only when large and bold; otherwise ink on orange
- 1.5px ink outlines, 10-14px corners, hard offset shadows (`2px 3px 0` ink); buttons press down into their shadow
- Fonts via `next/font/google`: Gabarito 700 for headings, Figtree for body, JetBrains Mono for numbers and quotes from notes
- Light theme only. Compact spacing, one clear action per screen
- Avoid generic AI-site habits: no gradients, no glassmorphism, no emoji, no hero with three feature cards, no pill badges above headings

## Screens (one page, client state machine)
1. **Start.** The game itself is the first screen: headline ("You know it. Sure?" or better), one line of explanation, a notes textarea with a character count, a main button, and the three ready-made topics as one-tap cards. Show the stake payoffs so the rule is clear before playing.
2. **Building the round.** Live checklist of the three stages from the stream (draft, check quotes, blind test) with the real drafted / rejected / kept counts. This shows judges the AI checking its own work, so make it satisfying to watch.
3. **Question.** Progress, running score, concept, prompt, answer textarea, then three stake buttons that each show what they win and lose, from `PAYOFF`. Choosing a stake submits. Keyboard: Ctrl/Cmd+1/2/3 submits with that stake.
4. **Cross-examination.** A distinct, tense state for the probe: "You said certain. Prove it." Same screen, the original question and answer still visible.
5. **Verdict.** Points land with weight (a -6 should sting), feedback, ideal answer, and the exact quote from their notes. Next button takes focus.
6. **Result.** The LARP score big, its title, "Claimed X% / Proved Y%" as two bars, points, then questions grouped as Blind spots, Shaky, Solid with expandable detail. Main action: "Rematch your blind spots" (only if there are any). Also "Copy result" (short plain text, no emoji) and "New round".

Also: loading, error-with-retry and empty states everywhere; a running round survives a refresh through localStorage (guard against bad data and hydration mismatch).

## Quality bar
Works from 320px to wide desktop with no horizontal scroll. Full keyboard use, visible focus, real labels, `aria-live` for verdicts and progress, WCAG AA contrast, `prefers-reduced-motion` respected. React 19 and Next 16: read `AGENTS.md` first. Split components sensibly; no single giant file. Finish by running `npx tsc --noEmit` and `npx eslint src` and fixing your own errors.
