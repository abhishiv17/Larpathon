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
  | { kind: "notes"; notes: string; count?: PageCount }
  | { kind: "topic"; topicId: string; count?: PageCount }
  /** Today's shared level: same questions for everyone. */
  | { kind: "daily" }
  /** Fresh questions on concepts the player bluffed: pass their sealed keys. */
  | { kind: "rematch"; sealed: string[] };

/** Pages in a run: Last Hour has 3, the longer modes 6. */
export type PageCount = 3 | 6;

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

/** POST /api/skim: reread the passage. Teaches the feeling, not the idea. */
export type SkimRequest = { sealed: string };
export type SkimResponse = { quote: string };

/** POST /api/kabir with a question's key: he explains it, truthfully or not. */
export type KabirRequest = { sealed: string } | { sealed: string; trust: boolean };
export type KabirClaim = { claim: string; sealed: string };
export type KabirResult = { correct: boolean; wasBluff: boolean; truth: string };

/** POST /api/rapid with the keys of pages already found: claims to call true or bluff, judged by /api/kabir. */
export type RapidCard = { prompt: string; claim: string; sealed: string };
export type RapidDeck = { cards: RapidCard[] };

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
