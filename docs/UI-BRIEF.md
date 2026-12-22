# UI brief v2: 9 AM

The quiz is now a top-down exploration game. Read `docs/GAME.md` first. A canvas (built by another engineer) fills the screen; you build every screen and panel around it.

## You own
`src/components/title-screen.tsx`, `loading-screen.tsx`, `hud.tsx`, `encounter-panel.tsx`, `kabir-panel.tsx`, `place-panel.tsx` (exports `PlacePanel` and `PausePanel`), `result-screen.tsx`, `game-ui.tsx`, plus `src/app/globals.css`, `src/app/layout.tsx`, `src/app/icon.svg`.
Exports are named: `TitleScreen`, `LoadingScreen`, `Hud`, `EncounterPanel`, `KabirPanel`, `PlacePanel`, `PausePanel`, `ResultScreen`. Props are fixed in `src/game/ui-types.ts`; do not change them. Components are purely presentational: no fetching, no localStorage, no game state. Small local UI state (an open accordion, a copied label) is fine.
Do NOT edit `src/game/**`, `src/lib/**`, `src/app/api/**`, `src/app/page.tsx`, `src/components/game.tsx`, `src/components/game-data.ts`, `scripts/**`, `docs/**`, `package.json`, or run git. Another engineer is changing those right now, so ignore type errors from them. Delete `play-screen.tsx` and `start-build.tsx` once replaced. No new dependencies. Write everything from scratch and read nothing outside this repository.

## Look
Keep the current cut-out paper style, tokens and fonts for cards and panels. The world behind them is night: warm charcoal `#1d1a17`, never pure black or blue. The title, loading and result screens sit on that night background too, with paper cards on top. Orange is danger and the main action, lime is proven knowledge, cream `#efe6d8` is text on dark. No gradients, glass, emoji or pill badges. The only mascot is Tikku, the narrator: see `docs/MASCOT.md`.

`.game` is a full-viewport (`100dvh`) positioned container that game.tsx renders; the canvas has class `world` and must fill it. Panels are modal sheets over the world: centred card on desktop, bottom sheet on phones, scrollable inside, max-height below the viewport, `role="dialog"` with a label, focus moved inside on open and kept inside. Escape calls onLeave / onResume when it exists.

## Pieces
- **Title.** The name "9 AM" huge, like a clock. One line that states the problem: you reread your notes, feel ready, then go blank. Three mode choices (The Night Before 5-8 min, Last Hour about 2-3 min, Daily Campus with today's topic) with best scores. Then what to study: three topics as one-tap choices or paste notes (200-20,000 characters). One clear Start button. A first-time judge must be playing within two taps: preselect Last Hour and the first topic. A short how-to line: WASD / arrows or drag to move, E to act.
- **Loading.** Campus: the live checklist of draft / quote check / blind test with real counts, so people see the AI checking itself, plus one rotating line on how to play. Exam: the professor is writing your paper, and the weak concepts are listed as "noticed". Tense.
- **HUD.** Slim, over the canvas, readable on any background, `pointer-events: none` except buttons. Clock large in mono (orange and pulsing when late). Focus bar. "Feels ready" bar. A row of page slots (missing, skimmed, learned, doubt: distinct by shape and label, not only colour). Place name, score, mute, pause. The action prompt near the bottom centre as a big tappable button with an E key hint. Toasts near the top, `aria-live`. Must not cover the centre of a 360px-wide phone.
- **Encounter.** One panel, five steps. Choose: Skim ("quick, and it feels great") against Explain (slower) with minute costs. Skimmed: the passage, on paper. Answer: prompt, textarea, three stake buttons from `STAKES` and `PAYOFF`; Ctrl/Cmd+1/2/3 works. Probe: "You said certain. Prove it." Verdict: points with weight, feedback, ideal answer, quote, the consequence line, Continue focused. A Doubt source looks more ominous; an exam source looks formal, with progress.
- **Kabir.** His claim as a big quoted speech bubble; Trust him / Call his bluff; then the result. Give him a tone through copy only, no portrait.
- **Place / Pause.** Simple panels with action buttons and costs.
- **Result.** The punchline screen. Two big bars: "Felt ready 100%" against "Actually ready 33%". Grade large. Then LARP score and title, run score and best, pages learned, Doubts faced, and expandable answer review (exam first). Buttons: Play again, Copy result (plain text, no emoji), Home.

## Quality
320px to wide desktop, no horizontal scroll, visible focus on dark and light, WCAG AA contrast, `prefers-reduced-motion`. Key repeat must not double-submit. Typing in a textarea must never move the player: stop propagation of keydown from panels. Finish with `npx tsc --noEmit` and `npx eslint src/components` and fix errors in your files.
