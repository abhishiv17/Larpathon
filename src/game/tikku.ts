import type { Silly } from "./silly.ts";
import { EXAM_AT, feelsReady, type World } from "./world.ts";

/** Tikku, the narrator: what it says and how it looks. See docs/MASCOT.md for who it is. */

export type Mood = "calm" | "suspicious" | "worried" | "proud" | "frantic" | "asleep" | "ringing";
export type Line = { text: string; mood: Mood };

const line = (mood: Mood, text: string): Line => ({ mood, text });

const PINGS = ["41 unread in “EXAM TMRW”.", "A 9-minute voice note.", "“guys is chapter 4 in syllabus??”", "A reel. Then six more."];

export const LINES = {
  intro: line("calm", "I’m Tikku. My fuse is how long you’ve got."),
  start: line("calm", "Find your pages. Exam’s at 9. I’m already nervous."),
  skimmed: line("suspicious", "Feels great, doesn’t it? Something just started following you."),
  learned: line("proud", "Now that one you actually know. I checked."),
  beaten: line("proud", "Gone. Turns out you can just explain things."),
  haunted: line("worried", "That’s a Doubt now. Explain it properly and it goes."),
  touched: line("worried", "That’s a Doubt. Get close and face it. It hates explanations."),
  ping: (pick: number) => line("suspicious", `${PINGS[Math.floor(pick * PINGS.length)]} Leave it.`),
  asleep: (minutes: number) => line("asleep", `You slept. ${minutes} minutes gone. I ticked the whole time.`),
  asleepAgain: line("worried", "Asleep again? Once more and you’ll wake up at the exam."),
  stopped: (minutes: number) => line("worried", `Red means red. That’s ${minutes} minutes with the guard.`),
  green: (streak: number) => line("proud", `${streak} greens in a row! Go, go, go!`),
  barked: line("worried", "You bumped into the dog. Every Doubt heard that."),
  jammed: line("worried", "We’re stuck, and your focus is leaking. Find a gap."),
  rush: line("frantic", "That’s the bell. Everyone’s going. Why aren’t we going?"),
  meera: line("proud", "Meera’s here. Doubts don’t like company. I do."),
  rapid: (combo: number) => line("proud", combo < 2 ? "Right. Keep going." : `${combo} in a row! Don’t think about it.`),
  rapidWrong: line("worried", "Not that one. Read why, then go again."),
  rapidLate: line("ringing", "Too slow! That was my whole fuse."),
  rapidDone: (right: number, total: number) => right === total ? line("proud", "All of them. Meera is quietly impressed.")
    : right * 2 >= total ? line("calm", `${right} of ${total}. You know which ones to fix.`) : line("suspicious", `${right} of ${total}. And you felt ready, didn’t you?`),
  alone: line("calm", "She’s off to revise. Just us again."),
  arjun: line("proud", "All green for 25 seconds. Don’t stop to thank anyone."),
  chai: line("proud", "Hot, sweet, necessary. Back to work."),
  nap: line("calm", "You’re up! There’s a crease on your face."),
  // The homepage.
  readAll: line("suspicious", "You read all that. Feels like you’re ready, doesn’t it?"),
  practice: line("calm", "Practise here. Nothing counts, so I’m almost relaxed."),
  practiceWalk: line("calm", "There’s a page on your floor. Walk over to it."),
  practiceNear: line("calm", "Close enough. Press E, or use the orange button."),
  practiceChoose: line("suspicious", "Skimming is quicker. Go on, see how it feels."),
  practiceSkimmed: line("suspicious", "You feel 100% ready. So what’s that behind you?"),
  practiceWrong: line("worried", "You recognised it. That’s not the same as knowing it."),
  practiceExplain: line("calm", "In the real game, you write this part yourself."),
  practiceBeaten: line("proud", "Gone. That’s the whole game. Now add a clock."),
  practiceLearned: line("proud", "First try, no Doubt. Now see what skimming does."),
  time: line("ringing", "Time. Whatever you know, you know."),
  early: line("ringing", "Going in early? Bold. Whatever you know, you know."),
};

/** 1 when the run starts, 0 at 9 AM. */
export function fuseLeft(w: World): number {
  return Math.min(1, Math.max(0, (EXAM_AT - w.minutes) / (EXAM_AT - w.rules.startsAt)));
}

/**
 * How Tikku looks when it has nothing to say. It is the honest meter: the further
 * "Feels ready" runs ahead of what you have proved, the less it believes you.
 */
export function restingMood(w: World): Mood {
  if (w.doubts.some((d) => Math.hypot(d.x - w.player.x, d.y - w.player.y) < 5)) return "worried";
  if (w.rush) return "frantic";
  const known = (w.pages.filter((p) => p.state === "learned").length / w.pages.length) * 100;
  if (feelsReady(w) - known > 15) return "suspicious";
  return known >= 60 ? "proud" : "calm";
}

export function resultLine(felt: number, actual: number): Line {
  if (actual >= 75 && felt >= 60) return line("proud", "You knew it, and you knew you knew it. I can rest.");
  if (actual > felt + 15) return line("proud", "You knew more than you felt. Trust yourself next time.");
  if (felt > actual + 15) return line("suspicious", "I did try to tick louder.");
  return line("calm", "You felt about as ready as you were. That’s honest.");
}

/** The joke that goes with that line. */
export function resultSound(felt: number, actual: number): Silly {
  if (actual >= 75 || actual > felt + 15) return "tada";
  return felt > actual + 15 ? "womp" : "boing";
}
