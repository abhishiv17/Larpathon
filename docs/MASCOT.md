# Tikku, the narrator

**In one line:** a small round cartoon bomb with a wind-up alarm clock for a belly. Its fuse is the time you have left, and it is far more worried about your exam than you are.

**Why a bomb.** The game is about a deadline you keep ignoring. "Feels ready" lies to you. Kabir might be lying. Tikku can't lie, because all it can do is count. It is the one honest voice on campus.

**The joke at the end.** The whole game you expect it to blow up. At 9 AM the fuse runs out and it rings. It was an alarm clock all along. Tikku never explodes, and nobody is ever hurt or threatened.

## Look
Cut-out paper, like the rest of the game: flat colour, thick ink outline, hard offset shadow. No gradients, shine, smoke, gore, skulls, warning signs, wires or digital countdowns. It should read as a toy.

| Part | Description |
|---|---|
| Body | A slightly squashed circle, wider than tall. Fill `#3a322d`, outline cream `#efe6d8` so it shows up on the night background |
| Belly | A cream clock face with ink hands showing the game's time. Four tick marks, no numerals. An orange `#f26532` wedge marks the last hour before 9 |
| Face | Above the clock: two big cream oval eyes with ink pupils, and short thick eyebrows. The eyebrows do most of the acting. Small mouth, only when speaking or ringing |
| Cap and fuse | A stubby cap, tilted to its left, with a curly rope fuse. The fuse gets shorter as the night goes on |
| Spark | A four-point orange paper star at the fuse's tip, with a small cream star inside. It turns lime `#b8e86b` when you prove you know something |
| Limbs | Two stubby feet and two small mitten hands. No arms: the hands float beside the body |
| Prop | A wind-up key in its back, seen only from the side and when it is asleep |

**Silhouette test:** at 40 px, in one flat colour, you should still see a round body, a tilted cap, a curl and a star.

## Personality
Tikku is the friend who sets six alarms for you. Punctual, blunt, easily alarmed, secretly fond of you.

- **Wants:** to get you to the hall knowing things, not just feeling good.
- **Fears:** the snooze button.
- **Dislikes:** highlighters. It thinks highlighting is colouring in.
- **Running gag:** it gets *more* nervous when you feel confident, and calms down when you admit you don't know.

**Voice.** Short sentences, present tense, 12 words at most. Dry, never cruel. It teases the plan, never the person. One joke at most, then the useful part.

**It never:** gives away an answer, says whether Kabir is bluffing, mocks a wrong answer, uses the words "boom", "explode" or "blow up", or talks while you are typing.

## Moods

| Mood | When | Pose |
|---|---|---|
| `calm` | Default | Slow sway, one tick a second, eyebrows level |
| `suspicious` | You skim, or "Feels ready" goes up | One eyebrow up, leaning in, eyes half closed |
| `worried` | Doubt, dog, crowd, red light | Eyebrows tilted up, hands to cheeks, spark flickers |
| `proud` | Page learned, Doubt beaten, greens in a row | Small hop, lime spark, eyes closed and happy |
| `frantic` | Rush hour onwards | Fast ticking shiver, feet running on the spot, almost no fuse |
| `asleep` | You fall asleep | Slumped, wind-up key drooping, spark down to a dot |
| `ringing` | 9 AM | Fuse gone, two bells pop out of its cap, whole body shakes |

**When it has nothing to say, its face is the honest meter.** The further "Feels ready" runs ahead of what you have proved, the more suspicious it looks. The rules and lines live in `src/game/tikku.ts`.

Each mood must differ by pose and eyebrows, not only by colour. With reduced motion on, show the pose and skip the movement.

## Lines
`{n}` is filled in by the game, because costs differ between modes.

| Moment | Tikku says |
|---|---|
| Title screen | "I'm Tikku. My fuse is how long you've got." |
| Start | "Find your pages. Exam's at 9. I'm already nervous." |
| Skimmed a page | "Feels great, doesn't it? Something just started following you." |
| Learned a page | "Now that one you actually know. I checked." |
| Doubt touches you | "That's a Doubt. Get close and face it. It hates explanations." |
| Explained it wrong | "That's a Doubt now. Explain it properly and it goes." |
| Doubt beaten | "Gone. Turns out you can just explain things." |
| Notification | The notification, then "Leave it." |
| Fell asleep | "You slept. {n} minutes gone. I ticked the whole time." |
| Second sleep | "Asleep again? Once more and you'll wake up at the exam." |
| Red light | "Red means red. That's {n} minutes with the guard." |
| Greens in a row | "{n} greens in a row! Go, go, go!" |
| Dog | "You bumped into the dog. Every Doubt heard that." |
| Stuck in the crowd | "We're stuck, and your focus is leaking. Find a gap." |
| Rush hour | "That's the bell. Everyone's going. Why aren't we going?" |
| Meera joins | "Meera's here. Doubts don't like company. I do." |
| Meera leaves | "She's off to revise. Just us again." |
| Arjun's favour | "All green for 25 seconds. Don't stop to thank anyone." |
| Nap | "You're up! There's a crease on your face." |
| Chai | "Hot, sweet, necessary. Back to work." |
| 9 AM | "Time. Whatever you know, you know." |
| Going in early | "Going in early? Bold. Whatever you know, you know." |
| Result: felt far more ready than you were | "I did try to tick louder." |
| Result: ready, and you knew it | "You knew it, and you knew you knew it. I can rest." |

## Where it appears
- **In the game:** top left, under the clock, with its lines in a paper speech bubble. About 64 px on desktop and 44 px on phones. The fuse and belly clock always match the real clock.
- **Homepage:** in the hero, watching the "Feels ready" bar; beside the clock, with its fuse burning down as you scroll; coaching the practice room; and at the end. Only one Tikku shows at a time.
- **Title:** above the "9 AM" title, introducing itself.
- **Loading:** giving tips while the level is written.
- **Result:** large, under the headline, saying one of the result lines.
- **Icon and thumbnail:** face, cap and spark only.

It never covers the middle of the screen, never blocks a tap, and never appears over an exam question.

## Brief to paste into Codex

> Read `docs/MASCOT.md` and build Tikku, the game's narrator. Create `src/components/tikku.tsx` exporting `Tikku({ mood, fuse, minutes, size })`. `mood` is the `Mood` type from `src/game/tikku.ts`. `fuse` runs from 1 (start of the run) to 0 (9 AM). `minutes` is minutes past midnight and sets the belly clock's hands. `size` is in pixels.
>
> Draw it as one inline SVG with named groups (body, clock, eyes, brows, mouth, cap, fuse, spark, hands, feet, key, bells), so poses are CSS transforms on the same drawing and not seven separate drawings. Put the styles in `src/app/tikku.css`. Colours come from the tokens in `globals.css`. Respect `prefers-reduced-motion`. The SVG is `aria-hidden`, because the spoken line is already read out as text.
>
> Also create `src/app/tikku/page.tsx`, a plain test page showing all seven moods at 40, 56 and 200 px, each with a full, half and empty fuse, on the night background. Check that every mood is recognisable at 40 px.
>
> Do not edit `src/game/**`, `src/components/game.tsx`, `src/components/hud.tsx`, `src/components/narrator.tsx`, `src/app/narrator.css` or `docs/**`, add dependencies, or run git. Finish with `npx tsc --noEmit` and `npx eslint src/components src/app`.
