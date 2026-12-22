// The contract between the UI and the API. See docs/CONTRACT.md.

/** 1 = guessing, 2 = fairly sure, 3 = certain. */
export type Stake = 1 | 2 | 3;

export type Verdict = "right" | "partial" | "wrong";

export type Question = {
  id: string;
  concept: string;
  prompt: string;
  /** Encrypted answer key. The browser carries it but cannot read it. */
  sealed: string;
};

export type PipelineStats = {
  drafted: number;
  /** Dropped because the supporting quote is not in the notes. */
  quoteRejected: number;
  /** Dropped because a second AI, reading only the notes, disagreed with the key. */
  blindRejected: number;
  kept: number;
};

export type Round = { title: string; questions: Question[]; stats: PipelineStats };

export type Stage = "draft" | "quote" | "blind";

/** POST /api/round answers with one of these per line (NDJSON). */
export type RoundEvent =
  | { type: "stage"; stage: Stage; message: string }
  | { type: "stats"; stats: PipelineStats }
  | { type: "round"; round: Round }
  | { type: "error"; message: string };

export type RoundRequest =
  | { kind: "notes"; notes: string }
  | { kind: "topic"; topicId: string }
  /** Fresh questions on concepts the player bluffed: pass their sealed keys. */
  | { kind: "rematch"; sealed: string[] };

export type Reveal = { idealAnswer: string; quote: string };

export type AnswerRequest = { sealed: string; answer: string; stake: Stake };

export type AnswerResponse =
  | { status: "final"; verdict: Verdict; feedback: string; points: number; reveal: Reveal }
  /** Staked "certain" and did not get it wrong: defend the answer first. */
  | { status: "probe"; feedback: string; probe: { prompt: string; sealed: string } };

export type ProbeRequest = { sealed: string; answer: string };

export type ProbeResponse = {
  status: "final";
  held: boolean;
  verdict: Verdict;
  feedback: string;
  points: number;
  reveal: Reveal;
};

export type ApiError = { error: string };

/** One finished question, kept in the browser. */
export type Outcome = {
  question: Question;
  stake: Stake;
  answer: string;
  verdict: Verdict;
  points: number;
  feedback: string;
  reveal: Reveal;
  probe?: { prompt: string; answer: string; held: boolean };
};
