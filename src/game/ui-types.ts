import type { Silly } from "./silly";
import type { Mood } from "./tikku";
import type { Challenge } from "@/lib/challenge";
import type { Outcome, PipelineStats, RoundRequest, Stage, Stake } from "@/lib/types";

/** Props for every screen and panel. game.tsx owns all state; components only draw it. */

export type Mode = "night" | "hour" | "daily";

export type TitleProps = {
  topics: { id: string; title: string; subject: string }[];
  /** Today's topic title, for the daily mode. */
  dailyTopic: string;
  notes: string;
  best: Record<Mode, number | null>;
  initialMode: Mode;
  /** Set when a friend's link brought the player here. */
  challenge: Challenge | null;
  onNotes: (notes: string) => void;
  /** Daily ignores the request and always uses today's topic. */
  onStart: (mode: Mode, request: RoundRequest) => void;
};

export type LoadingProps = {
  /** "campus" builds the run, "exam" writes the professor's paper. */
  scene: "campus" | "exam";
  stage: Stage | null;
  stats: PipelineStats | null;
  message: string;
  /** Exam only: the weak spots the professor has noticed. */
  concepts: string[];
  /** Minutes past midnight, for Tikku's clock. */
  minutes: number;
  error: string;
  onRetry: () => void;
  onBack: () => void;
};

export type HudProps = {
  clock: string;
  /** Under an hour to the exam. */
  late: boolean;
  focus: number;
  /** Times you can still fall asleep, counting the last one, which ends the night. */
  sleepsLeft: number;
  minutesLeft: number;
  rush: boolean;
  /** Useful things done close together, and how much of the roll's time is left, 0-1. */
  roll: { count: number; left: number } | null;
  feelsReady: number;
  pages: { state: "missing" | "skimmed" | "learned" | "doubt"; concept: string }[];
  place: string;
  score: number;
  /** What pressing E (or the on-screen button) does right now. */
  action: string | null;
  /** The narrator, and what it is saying right now. */
  tikku: { mood: Mood; fuse: number; minutes: number };
  toast: { id: number; text: string; mood: Mood } | null;
  muted: boolean;
  onAction: () => void;
  onMute: () => void;
  onPause: () => void;
};

export type EncounterStep =
  | { kind: "choose"; skimMinutes: number; explainMinutes: number }
  | { kind: "skimmed"; quote: string }
  | { kind: "answer"; prompt: string; draft: string }
  | { kind: "probe"; prompt: string; firstAnswer: string; probe: string; draft: string }
  | { kind: "verdict"; outcome: Outcome; consequence: string };

export type EncounterProps = {
  /** A page on the floor, a Doubt being faced, or the professor's exam. */
  source: "page" | "doubt" | "exam";
  concept: string;
  /** Exam only. */
  progress: { index: number; total: number } | null;
  step: EncounterStep;
  busy: boolean;
  error: string;
  onSkim: () => void;
  onExplain: () => void;
  onDraft: (draft: string) => void;
  onStake: (stake: Stake) => void;
  onProbe: () => void;
  onContinue: () => void;
  /** null when walking away is not allowed (exam, or mid cross-examination). */
  onLeave: (() => void) | null;
};

export type KabirProps = {
  concept: string;
  /** What Kabir is answering. Without it, his claim cannot be judged fairly. */
  prompt: string;
  claim: string;
  result: { correct: boolean; wasBluff: boolean; truth: string; consequence: string } | null;
  busy: boolean;
  error: string;
  onTrust: () => void;
  onBluff: () => void;
  onLeave: () => void;
};

export type RapidProps = {
  /** null once every card is done. */
  card: { prompt: string; claim: string } | null;
  index: number;
  total: number;
  combo: number;
  bestCombo: number;
  right: number;
  /** Seconds to call this card. */
  seconds: number;
  minutes: number;
  /** `late` means the fuse ran out. */
  result: { correct: boolean; late: boolean; wasBluff: boolean; truth: string } | null;
  busy: boolean;
  error: string;
  /** null when the time ran out. */
  onCall: (trust: boolean | null) => void;
  onNext: () => void;
  onLeave: () => void;
};

export type PlaceProps = {
  title: string;
  body: string;
  actions: { label: string; detail: string; disabled: boolean; onClick: () => void }[];
  error: string;
  onLeave: () => void;
};

export type PauseProps = { onResume: () => void; onQuit: () => void };

export type RunResult = {
  /** What the meter said when the exam began, 0-100. */
  feltReady: number;
  /** What the exam proved, 0-100. */
  actuallyReady: number;
  grade: string;
  larp: number;
  larpTitle: string;
  score: number;
  learned: number;
  total: number;
  banished: number;
  outcomes: Outcome[];
  exam: Outcome[];
};

export type ResultProps = {
  mode: Mode;
  topic: string;
  result: RunResult;
  best: number;
  isBest: boolean;
  /** Daily only: the link that dares a friend to beat this score. */
  challengePath: string | null;
  /** Daily only: the friend's score to beat. */
  rival: number | null;
  /** The sound for the moment the truth lands. */
  onReveal: (sound: Silly) => void;
  onAgain: () => void;
  onHome: () => void;
};
