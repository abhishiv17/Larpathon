"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { summarize } from "@/lib/score";
import type { AnswerRequest, Outcome, PipelineStats, ProbeRequest, RoundRequest, Stage, Stake } from "@/lib/types";
import {
  answerResponse, buildRound, errorMessage, probeResponse, restoreGame,
  sendAnswer, STORAGE_KEY, type GameState, type Play,
} from "./game-data";
import { signed } from "./game-ui";
import { PlayScreen } from "./play-screen";
import { ResultScreen } from "./result-screen";
import { BuildScreen, StartScreen } from "./start-build";

function readStorage() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

const subscribe = () => () => {};
const serverSnapshot = () => null;

type Failure = { message: string; stake?: Stake };

export function Game({ topics }: { topics: { id: string; title: string; subject: string }[] }) {
  const saved = useSyncExternalStore(subscribe, readStorage, serverSnapshot);
  const restored = useMemo(() => restoreGame(saved), [saved]);
  const [local, setLocal] = useState<GameState>();
  const state = local ?? restored;
  const { play, pending, notes } = state;
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure>();
  const [stage, setStage] = useState<Stage | null>(null);
  const [message, setMessage] = useState("");
  const [stats, setStats] = useState<PipelineStats | null>(null);
  const requestInFlight = useRef(false);
  const main = useRef<HTMLElement>(null);
  const hasPlayed = useRef(false);
  const phase = pending ? "build" : play?.turn.kind ?? "start";
  const answered = play?.outcomes.length ?? 0;
  const last = play?.outcomes.at(-1);
  const retryStake = failure?.stake;

  useEffect(() => {
    if (phase === "start" && !hasPlayed.current) return;
    hasPlayed.current = true;
    main.current?.querySelector<HTMLElement>("[data-focus]")?.focus();
  }, [phase, answered]);

  function commit(next: GameState) {
    setLocal(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // The current tab is still playable when storage is unavailable.
    }
  }

  function startRequest() {
    if (requestInFlight.current) return false;
    requestInFlight.current = true;
    setBusy(true);
    setFailure(undefined);
    return true;
  }

  function finishRequest() {
    requestInFlight.current = false;
    setBusy(false);
  }

  async function beginRound(request: RoundRequest) {
    if (!startRequest()) return;
    setStage(null);
    setStats(null);
    setMessage("");
    commit({ ...state, pending: request });
    try {
      const round = await buildRound(request, (event) => {
        if (event.type === "stage") {
          setStage(event.stage);
          setMessage(event.message);
        }
        if (event.type === "stats") setStats(event.stats);
      });
      commit({ ...state, pending: null, play: { round, outcomes: [], turn: { kind: "question", draft: "" } } });
    } catch (error) {
      setFailure({ message: errorMessage(error) });
    } finally {
      finishRequest();
    }
  }

  function updatePlay(next: Play) {
    commit({ ...state, play: next });
  }

  function record(outcome: Outcome, current: Play) {
    updatePlay({ ...current, outcomes: [...current.outcomes, outcome], turn: { kind: "verdict" } });
  }

  async function submitAnswer(stake: Stake) {
    if (pending || play?.turn.kind !== "question" || requestInFlight.current) return;
    const answer = play.turn.draft.trim();
    if (!answer) {
      setFailure({ message: "Write an answer before picking your stake." });
      main.current?.querySelector<HTMLTextAreaElement>("#answer")?.focus();
      return;
    }
    if (!startRequest()) return;
    const question = play.round.questions[play.outcomes.length];
    const payload: AnswerRequest = { sealed: question.sealed, answer, stake };
    try {
      const response = await sendAnswer("/api/answer", payload, answerResponse);
      if (response.status === "probe") {
        updatePlay({ ...play, turn: { kind: "probe", firstAnswer: answer, probe: response.probe, draft: "" } });
      } else {
        const { verdict, points, feedback, reveal } = response;
        record({ question, answer, stake, verdict, points, feedback, reveal }, play);
      }
    } catch (error) {
      setFailure({ message: errorMessage(error), stake });
    } finally {
      finishRequest();
    }
  }

  async function submitProbe() {
    if (play?.turn.kind !== "probe" || requestInFlight.current) return;
    const { probe, firstAnswer, draft } = play.turn;
    const answer = draft.trim();
    if (!answer) {
      setFailure({ message: "Write a follow-up answer first." });
      main.current?.querySelector<HTMLTextAreaElement>("#probe-answer")?.focus();
      return;
    }
    if (!startRequest()) return;
    const question = play.round.questions[play.outcomes.length];
    const payload: ProbeRequest = { sealed: probe.sealed, answer };
    try {
      const { held, verdict, points, feedback, reveal } = await sendAnswer("/api/probe", payload, probeResponse);
      record({
        question, stake: 3, answer: firstAnswer, verdict, points, feedback, reveal,
        probe: { prompt: probe.prompt, answer, held },
      }, play);
    } catch (error) {
      setFailure({ message: errorMessage(error) });
    } finally {
      finishRequest();
    }
  }

  useEffect(() => {
    if (phase !== "question") return;
    function shortcut(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.isComposing) return;
      const stake = Number(event.key);
      if (stake !== 1 && stake !== 2 && stake !== 3) return;
      event.preventDefault();
      if (!event.repeat) void submitAnswer(stake);
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  });

  function updateDraft(draft: string) {
    if (requestInFlight.current || !play || (play.turn.kind !== "question" && play.turn.kind !== "probe")) return;
    setFailure(undefined);
    updatePlay({ ...play, turn: { ...play.turn, draft } });
  }

  function nextQuestion() {
    if (play?.turn.kind !== "verdict") return;
    const turn = play.outcomes.length === play.round.questions.length
      ? { kind: "result" } as const
      : { kind: "question", draft: "" } as const;
    updatePlay({ ...play, turn });
  }

  let announcement = "";
  if (play && phase === "question") announcement = `Question ${answered + 1} of ${play.round.questions.length}.`;
  if (play && phase === "verdict" && last) {
    announcement = `${last.verdict}. ${signed(last.points)} points. Score ${signed(summarize(play.outcomes).points)} points. ${last.feedback}`;
  }

  return (
    <main className={`main ${phase === "start" ? "main-start" : ""}`} ref={main}>
      <p className="sr-only" role="status" aria-atomic="true">{announcement}</p>
      {pending ? (
        <BuildScreen stage={stage} stats={stats} message={message || (!busy && !failure ? "This build was interrupted. Restart it when you’re ready." : "")}
          busy={busy} error={failure?.message ?? ""} onRetry={() => beginRound(pending)}
          onBack={() => { setFailure(undefined); commit({ ...state, pending: null }); }} />
      ) : !play ? (
        <StartScreen topics={topics} notes={notes} onNotes={(notes) => commit({ ...state, notes })} onBuild={beginRound} />
      ) : play.turn.kind === "result" ? (
        <ResultScreen title={play.round.title} outcomes={play.outcomes}
          onRematch={(sealed) => beginRound({ kind: "rematch", sealed })}
          onNew={() => commit({ ...state, play: null })} />
      ) : (
        <PlayScreen play={play} busy={busy} error={failure?.message ?? ""} onDraft={updateDraft}
          onAnswer={submitAnswer} onProbe={submitProbe} onNext={nextQuestion}
          onRetry={retryStake ? () => submitAnswer(retryStake) : undefined} />
      )}
    </main>
  );
}

