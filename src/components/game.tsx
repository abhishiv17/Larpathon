"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { PLACES, placeAt, type StationId } from "@/game/map";
import { finish, liveScore } from "@/game/result";
import { play as playSound, playSilly, speak, warmUp } from "@/game/sound";
import type { Silly } from "@/game/silly";
import { LOW_FOCUS } from "@/game/juice";
import { fuseLeft, LINES, restingMood, type Line } from "@/game/tikku";
import { challengePath, type Challenge } from "@/lib/challenge";
import type { EncounterStep, HudProps, LoadingProps, Mode, RapidProps, RunResult } from "@/game/ui-types";
import {
  askArjun, askMeera, changeFocus, clockText, createWorld, examPages, explainCost, explained, feelsReady,
  isLate, judgedKabir, minutesLeft, nearest, RAPID_NEEDS, rapidCall, rapidPages, rapidSeconds, resume, ROLL_SECONDS, skim, SLEEPS_ALLOWED, spend, startRapid, type World, type WorldEvent,
} from "@/game/world";
import { WorldCanvas } from "@/game/world-canvas";
import type {
  AnswerResponse, KabirClaim, KabirResult, Outcome, ProbeResponse, Question, RapidCard, RapidDeck, Round, RoundRequest, SkimResponse, Stake,
} from "@/lib/types";
import { EncounterPanel } from "./encounter-panel";
import { buildRound, errorMessage, post } from "./game-data";
import { Hud } from "./hud";
import { KabirPanel } from "./kabir-panel";
import { LoadingScreen } from "./loading-screen";
import { PausePanel, PlacePanel } from "./place-panel";
import { RapidPanel } from "./rapid-panel";
import { ResultScreen } from "./result-screen";
import { TitleScreen } from "./title-screen";

type Run = { mode: Mode; round: Round; world: World };
type Exam = { questions: Question[]; pages: number[]; outcomes: Outcome[] };
type Panel =
  | { kind: "encounter"; source: "page" | "doubt" | "exam"; page: number; step: EncounterStep; probeSealed?: string }
  | { kind: "kabir"; page: number; claim: KabirClaim; result: (KabirResult & { consequence: string }) | null }
  | { kind: "place"; station: StationId }
  | { kind: "rapid"; cards: RapidCard[]; at: number; right: number; result: RapidProps["result"] }
  | { kind: "pause" };
type Screen = "title" | "loading" | "world" | "exam" | "result";
type Saved = { best: Record<Mode, number | null>; notes: string; muted: boolean };
type HudState = Omit<HudProps, "toast" | "muted" | "onAction" | "onMute" | "onPause">;

const STORE = "nine-am:v1";
const EMPTY: Saved = { best: { night: null, hour: null, daily: null }, notes: "", muted: false };

function parseSaved(raw: string | null): Saved {
  try {
    const v = JSON.parse(raw ?? "{}") as Partial<Saved>;
    const score = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? n : null);
    return {
      best: { night: score(v.best?.night), hour: score(v.best?.hour), daily: score(v.best?.daily) },
      notes: typeof v.notes === "string" ? v.notes : "",
      muted: v.muted === true,
    };
  } catch {
    return EMPTY;
  }
}

const noSubscription = () => () => {};
function readStore() {
  try {
    return window.localStorage.getItem(STORE);
  } catch {
    return null;
  }
}

export function Game({ topics, daily, initialMode, challenge }: {
  topics: { id: string; title: string; subject: string }[];
  daily: { day: string; topic: string };
  initialMode: Mode;
  challenge: Challenge | null;
}) {
  const raw = useSyncExternalStore(noSubscription, readStore, () => null);
  const [changed, setChanged] = useState<Saved>();
  const saved = changed ?? parseSaved(raw);

  const [screen, setScreen] = useState<Screen>("title");
  const [loading, setLoading] = useState<Pick<LoadingProps, "stage" | "stats" | "message" | "error">>({ stage: null, stats: null, message: "", error: "" });
  const [request, setRequest] = useState<{ mode: Mode; request: RoundRequest }>();
  const [run, setRun] = useState<Run>();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [exam, setExam] = useState<Exam>();
  const [result, setResult] = useState<{ run: RunResult; best: number; isBest: boolean }>();
  const [hud, setHud] = useState<HudState>();
  const [toast, setToast] = useState<HudProps["toast"]>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const abort = useRef<AbortController>(null);
  const toastId = useRef(0);
  const beat = useRef(0);
  const jamSaid = useRef(0);
  const bonked = useRef(0);
  const drained = useRef(false);
  const ticked = useRef({ at: 0, count: 0 });

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => () => abort.current?.abort(), []);

  function save(next: Saved) {
    setChanged(next);
    try {
      window.localStorage.setItem(STORE, JSON.stringify(next));
    } catch {
      // Private windows can refuse storage; the game still works.
    }
  }

  const sound = (name: Parameters<typeof playSound>[0]) => playSound(name, saved.muted);

  const joke = (name: Silly, delay = 0) => playSilly(name, saved.muted, delay);

  /** Tikku says it, once any other sound has had `after` seconds to land. */
  function say({ text, mood }: Line, after = 0) {
    setToast({ id: ++toastId.current, text, mood });
    speak(mood, text, saved.muted, after);
  }

  /** One request at a time; the panel shows the error and the player can retry. */
  async function attempt(work: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function openPanel(next: Panel | null) {
    setError("");
    setPanel(next);
  }

  function pause() {
    if (!panel && !busy) openPanel({ kind: "pause" });
  }

  function closePanel() {
    if (run) resume(run.world);
    openPanel(null);
  }

  async function load(req: RoundRequest): Promise<Round | null> {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setLoading({ stage: null, stats: null, message: "", error: "" });
    try {
      return await buildRound(req, (event) => {
        if (controller.signal.aborted) return;
        if (event.type === "stage") setLoading((l) => ({ ...l, stage: event.stage, message: event.message }));
        if (event.type === "stats") setLoading((l) => ({ ...l, stats: event.stats }));
      }, controller.signal);
    } catch (err) {
      if (!controller.signal.aborted) setLoading((l) => ({ ...l, error: errorMessage(err) }));
      return null;
    }
  }

  async function start(mode: Mode, wanted: RoundRequest) {
    void warmUp();
    const count = mode === "hour" ? 3 : 6;
    const req: RoundRequest =
      mode === "daily" ? { kind: "daily" } : wanted.kind === "notes" || wanted.kind === "topic" ? { ...wanted, count } : wanted;
    setRequest({ mode, request: req });
    setScreen("loading");
    const round = await load(req);
    if (!round) return;
    const seed = mode === "daily" ? daily.day : crypto.randomUUID();
    const world = createWorld(mode, seed, round.questions.length);
    setRun({ mode, round, world });
    setOutcomes([]);
    setExam(undefined);
    openPanel(null);
    setHud(readHud(world, round, []));
    setScreen("world");
    say(LINES.start);
  }

  function home() {
    abort.current?.abort();
    openPanel(null);
    setRun(undefined);
    setScreen("title");
  }

  // --- The world ---

  function readHud(w: World, round: Round, done: Outcome[]): HudState {
    return {
      clock: clockText(w.minutes),
      late: isLate(w),
      focus: Math.round(w.focus),
      sleepsLeft: Math.max(0, SLEEPS_ALLOWED - w.sleeps),
      minutesLeft: minutesLeft(w),
      rush: w.rush,
      roll: w.roll > 1 && w.time < w.rollUntil ? { count: w.roll, left: (w.rollUntil - w.time) / ROLL_SECONDS } : null,
      feelsReady: feelsReady(w),
      pages: w.pages.map((p) => ({ state: p.state, concept: p.state === "missing" ? "Not found yet" : round.questions[p.index].concept })),
      place: PLACES[placeAt(w.player.x, w.player.y)].name,
      score: liveScore(w, done),
      action: actionLabel(w, round),
      tikku: { mood: restingMood(w), fuse: fuseLeft(w), minutes: w.minutes },
    };
  }

  function actionLabel(w: World, round: Round): string | null {
    const target = nearest(w);
    if (!target) return null;
    if (target.kind === "doubt") return `Face it: ${round.questions[target.page].concept}`;
    if (target.kind === "page") return "Pick up the page";
    return { bed: "Take a nap", chai: "Get chai", hall: "Enter the exam hall", kabir: "Talk to Kabir", meera: "Talk to Meera", arjun: "Talk to Arjun" }[target.station];
  }

  function tick() {
    if (!run) return;
    setHud(readHud(run.world, run.round, outcomes));
    // A clock you can hear: slow at first, twice as fast in rush hour, faster still at the end.
    if (!panel && screen === "world") {
      const gap = !run.world.rush ? 1000 : isLate(run.world) ? 300 : 500;
      if (performance.now() - ticked.current.at > gap) {
        ticked.current = { at: performance.now(), count: ticked.current.count + 1 };
        sound(ticked.current.count % 2 ? "tick" : "tock");
      }
    }
    const low = run.world.focus <= LOW_FOCUS;
    if (low && !drained.current && screen === "world") joke("uhoh", 0.3);
    drained.current = low;
    const near = run.world.doubts.some((d) => Math.hypot(d.x - run.world.player.x, d.y - run.world.player.y) < 5);
    if (near && !panel && screen === "world" && performance.now() - beat.current > 900) {
      beat.current = performance.now();
      sound("heartbeat");
    }
  }

  function onEvents(events: WorldEvent[]) {
    if (!run) return;
    if (events.includes("exam")) return void beginExam();
    if (events.includes("asleep")) {
      joke("snore");
      say(run.world.sleeps === SLEEPS_ALLOWED - 1 ? LINES.asleepAgain : LINES.asleep(run.world.rules.cost.asleep), 2.2);
    } else if (events.includes("touched")) {
      joke("boom");
      say(LINES.touched, 0.6);
    } else if (events.includes("rush")) {
      sound("bell");
      joke("airhorn", 0.9);
      say(LINES.rush, 2.1);
    } else if (events.includes("alone")) {
      say(LINES.alone);
    } else if (events.includes("stopped")) {
      joke("whistle");
      say(LINES.stopped(run.world.rules.cost.stopped), 1.4);
    } else if (events.includes("barked")) {
      joke("bark");
      say(LINES.barked, 0.6);
    } else if (events.includes("green")) {
      sound("green");
      say(LINES.green(run.world.wave), 0.3);
    } else if (events.includes("jammed")) {
      if (performance.now() - bonked.current > 700) joke("bonk");
      bonked.current = performance.now();
      if (performance.now() - jamSaid.current < 9000) return;
      jamSaid.current = performance.now();
      say(LINES.jammed, 0.3);
    } else if (events.includes("ping")) {
      sound("ping");
      say(LINES.ping(Math.random()), 0.25);
    }
  }

  function act() {
    if (!run || panel || screen !== "world" || inFlight.current) return;
    const target = nearest(run.world);
    if (!target) return;
    if (target.kind === "page") {
      sound("page");
      openPanel({
        kind: "encounter",
        source: "page",
        page: target.page,
        step: { kind: "choose", skimMinutes: run.world.rules.cost.skim, explainMinutes: explainCost(run.world) },
      });
    } else if (target.kind === "doubt") {
      openPanel({ kind: "encounter", source: "doubt", page: target.page, step: { kind: "answer", prompt: run.round.questions[target.page].prompt, draft: "" } });
    } else if (target.station === "kabir") {
      talkToKabir(run);
    } else {
      openPanel({ kind: "place", station: target.station });
    }
  }

  // --- Explaining, in the world and in the exam ---

  const examAt = exam?.outcomes.length ?? 0;
  const inExam = screen === "exam" && exam !== undefined;
  const encounter = panel?.kind === "encounter" ? panel : null;

  function questionFor(p: Extract<Panel, { kind: "encounter" }>): Question {
    if (inExam) return exam.questions[p.step.kind === "verdict" ? examAt - 1 : examAt];
    return run!.round.questions[p.page];
  }

  function setStep(step: EncounterStep, probeSealed?: string) {
    if (encounter) setPanel({ ...encounter, step, probeSealed });
  }

  const doSkim = () => attempt(async () => {
    if (!encounter || !run) return;
    const { quote } = await post<SkimResponse>("/api/skim", { sealed: questionFor(encounter).sealed });
    skim(run.world, encounter.page);
    setStep({ kind: "skimmed", quote });
  });

  function record(outcome: Outcome) {
    if (!encounter || !run) return;
    const right = outcome.verdict === "right";
    sound(right ? "learned" : "wrong");
    let consequence: string;
    if (inExam) {
      setExam({ ...exam, outcomes: [...exam.outcomes, outcome] });
      consequence = right ? "The professor nods." : "The professor writes something down.";
    } else {
      const haunted = run.world.pages[encounter.page].state !== "missing";
      explained(run.world, encounter.page, right);
      setOutcomes([...outcomes, outcome]);
      consequence = right
        ? haunted ? "The Doubt is gone. Your lamp burns brighter." : "You really know this one. Your lamp burns brighter."
        : "This one is a Doubt now. Read the answer, then face it again.";
    }
    setPanel({ ...encounter, step: { kind: "verdict", outcome, consequence } });
  }

  const doStake = (stake: Stake) => attempt(async () => {
    if (!encounter || encounter.step.kind !== "answer") return;
    const answer = encounter.step.draft.trim();
    if (!answer) throw new Error("Write an answer first.");
    const question = questionFor(encounter);
    const res = await post<AnswerResponse>("/api/answer", { sealed: question.sealed, answer, stake });
    if (res.status === "probe") {
      setStep({ kind: "probe", prompt: question.prompt, firstAnswer: answer, probe: res.probe.prompt, draft: "" }, res.probe.sealed);
      return;
    }
    const { verdict, points, feedback, reveal } = res;
    record({ question, stake, answer, verdict, points, feedback, reveal });
  });

  const doProbe = () => attempt(async () => {
    if (!encounter || encounter.step.kind !== "probe") return;
    const { firstAnswer, probe, draft } = encounter.step;
    const answer = draft.trim();
    if (!answer) throw new Error("Write an answer first.");
    const question = questionFor(encounter);
    const { held, verdict, points, feedback, reveal } = await post<ProbeResponse>("/api/probe", { sealed: encounter.probeSealed, answer });
    record({ question, stake: 3, answer: firstAnswer, verdict, points, feedback, reveal, probe: { prompt: probe, answer, held } });
  });

  function onDraft(draft: string) {
    if (!encounter || busy) return;
    const { step } = encounter;
    if (step.kind === "answer" || step.kind === "probe") {
      setError("");
      setPanel({ ...encounter, step: { ...step, draft } });
    }
  }

  function onContinue() {
    if (!encounter || !run) return;
    if (!inExam) {
      const { step, source, page } = encounter;
      if (step.kind === "skimmed") say(LINES.skimmed);
      if (step.kind === "verdict") say(run.world.pages[page].state !== "learned" ? LINES.haunted : source === "doubt" ? LINES.beaten : LINES.learned);
      closePanel();
      return;
    }
    if (examAt < exam.questions.length) {
      openPanel({ kind: "encounter", source: "exam", page: 0, step: { kind: "answer", prompt: exam.questions[examAt].prompt, draft: "" } });
      return;
    }
    const done = finish(run.world, outcomes, exam.outcomes);
    const previous = saved.best[run.mode];
    const isBest = previous === null || done.score > previous;
    const best = isBest ? done.score : previous;
    save({ ...saved, best: { ...saved.best, [run.mode]: best } });
    setResult({ run: done, best, isBest });
    openPanel(null);
    setScreen("result");
  }

  async function beginExam() {
    if (!run) return;
    sound("bell");
    openPanel(null);
    setScreen("exam");
    setExam(undefined);
    const pages = examPages(run.world);
    const originals = pages.map((p) => run.round.questions[p]);
    // Fresh questions on the weakest ideas, so nobody can recite an answer they just read.
    const paper = await load({ kind: "rematch", sealed: originals.map((q) => q.sealed) });
    if (abort.current?.signal.aborted) return; // They went home.
    // If the checks dropped a question, or all of them, the originals fill the gap. The exam always happens.
    const fresh = paper?.questions ?? [];
    const questions = [...fresh, ...originals.slice(0, originals.length - fresh.length)];
    setExam({ questions, pages, outcomes: [] });
    openPanel({ kind: "encounter", source: "exam", page: 0, step: { kind: "answer", prompt: questions[0].prompt, draft: "" } });
  }

  // --- Kabir and the other places ---

  function talkToKabir({ world, round }: Run) {
    // Not Doubts: the player may have just read those answers.
    const open = world.pages.filter((p) => p.state === "missing" || p.state === "skimmed");
    if (world.kabirLeft === 0 || open.length === 0) return openPanel({ kind: "place", station: "kabir" });
    void attempt(async () => {
      const { index } = open[Math.floor(Math.random() * open.length)];
      try {
        const claim = await post<KabirClaim>("/api/kabir", { sealed: round.questions[index].sealed });
        world.kabirLeft--;
        spend(world, world.rules.cost.kabir);
        openPanel({ kind: "kabir", page: index, claim, result: null });
      } catch (err) {
        say({ text: errorMessage(err), mood: "worried" });
      }
    });
  }

  const judge = (trust: boolean) => attempt(async () => {
    if (panel?.kind !== "kabir" || panel.result || !run) return;
    const res = await post<KabirResult>("/api/kabir", { sealed: panel.claim.sealed, trust });
    judgedKabir(run.world, panel.page, res.correct, trust);
    sound(res.correct ? "learned" : "wrong");
    const consequence = res.correct
      ? trust ? "Good call. He knew this one. Focus +15." : "Caught him. He was making it up. Focus +15."
      : trust ? "He made it up, and you believed him. That is a Doubt now." : "He was right, for once. Focus −10.";
    setPanel({ ...panel, result: { ...res, consequence } });
  });

  const dealRapid = ({ world, round }: Run) => attempt(async () => {
    const { cards } = await post<RapidDeck>("/api/rapid", { sealed: rapidPages(world).map((p) => round.questions[p].sealed) });
    startRapid(world);
    setPanel({ kind: "rapid", cards, at: 0, right: 0, result: null });
  });

  /** `trust` is null when the fuse ran out: the card is lost, but you still see why. */
  const callRapid = (trust: boolean | null) => attempt(async () => {
    if (panel?.kind !== "rapid" || panel.result || !run) return;
    const res = await post<KabirResult>("/api/kabir", { sealed: panel.cards[panel.at].sealed, trust: trust ?? true });
    const correct = trust !== null && res.correct;
    rapidCall(run.world, correct);
    sound(correct ? "green" : "wrong");
    setPanel({ ...panel, right: panel.right + (correct ? 1 : 0), result: { correct, late: trust === null, wasBluff: res.wasBluff, truth: res.truth } });
  });

  function placeProps(station: Extract<Panel, { kind: "place" }>["station"], current: Run) {
    const { world } = current;
    const { cost } = world.rules;
    if (station === "kabir") return { title: "Kabir", body: "“Bro, I’m sleeping. We’ve got this.” He has nothing more to tell you.", actions: [] };
    if (station === "meera")
      return {
        title: "Meera",
        body: world.buddy
          ? "“I’m right behind you.”"
          : world.meeraLeft ? "“I’ve studied nothing.” She has studied everything. She’ll walk with you if you wait while she packs." : "“Go. You know more than you think.”",
        actions: [
          ...(world.buddy || !world.meeraLeft ? [] : [{
            label: "Walk together",
            detail: `Doubts keep their distance for 25 seconds. Costs ${cost.friend} minutes`,
            disabled: false,
            onClick: () => { askMeera(world); closePanel(); say(LINES.meera); },
          }]),
          ...(!world.rapidLeft ? [] : [{
            label: "Rapid fire",
            detail: rapidPages(world).length < RAPID_NEEDS ? `Find ${RAPID_NEEDS} pages first, then she’ll quiz you on them`
              : `True or bluff, before the fuse runs out. Win focus and points. Costs ${cost.friend} minutes`,
            disabled: busy || rapidPages(world).length < RAPID_NEEDS,
            onClick: () => void dealRapid(current),
          }]),
        ],
      };
    if (station === "arjun")
      return {
        title: "Arjun",
        body: world.arjunLeft ? "“Late again? I play cricket with the guards. One call and it’s green all the way.”" : "“That was my last favour, yaar. Walk fast.”",
        actions: !world.arjunLeft ? [] : [{
          label: "Ask him to call",
          detail: `Every light stays green for 25 seconds. Costs ${cost.friend} minutes`,
          disabled: false,
          onClick: () => { askArjun(world); closePanel(); say(LINES.arjun); },
        }],
      };
    if (station === "bed")
      return {
        title: "Your bed",
        body: "It looks very comfortable. That is the problem.",
        actions: [{
          label: "Nap",
          detail: `Focus +45, costs ${cost.nap} minutes`,
          disabled: false,
          onClick: () => { spend(world, cost.nap); changeFocus(world, 45); closePanel(); say(LINES.nap); },
        }],
      };
    if (station === "chai")
      return {
        title: "Canteen",
        body: world.chaiLeft ? `The pot is still warm. ${world.chaiLeft} left.` : "The pot is empty.",
        actions: [{
          label: "Drink chai",
          detail: `Focus +30, costs ${cost.chai} minutes`,
          disabled: world.chaiLeft === 0,
          onClick: () => { world.chaiLeft--; spend(world, cost.chai); changeFocus(world, 30); closePanel(); say(LINES.chai); },
        }],
      };
    return {
      title: "Exam hall",
      body: `You feel ${feelsReady(world)}% ready. Once you sit down, the exam starts, and the professor asks about your weakest pages.`,
      actions: [{ label: "Sit down now", detail: "Ends the night early", disabled: false, onClick: () => void beginExam() }],
    };
  }

  // --- Screens ---

  if (screen === "title")
    return (
      <TitleScreen topics={topics} dailyTopic={daily.topic} notes={saved.notes} best={saved.best}
        initialMode={request?.mode ?? initialMode} challenge={challenge}
        onNotes={(notes) => save({ ...saved, notes })} onStart={start} />
    );
  if (screen === "loading")
    return (
      <LoadingScreen scene="campus" concepts={[]} minutes={request?.mode === "hour" ? 480 : -60} {...loading} onBack={home}
        onRetry={() => request && start(request.mode, request.request)} />
    );
  if (!run) return null;
  if (screen === "exam" && !exam)
    return (
      <LoadingScreen scene="exam" concepts={examPages(run.world).map((p) => run.round.questions[p].concept)} minutes={run.world.minutes} {...loading}
        onRetry={beginExam} onBack={home} />
    );
  if (screen === "result" && result)
    return (
      <ResultScreen mode={run.mode} topic={run.round.title} result={result.run} best={result.best} isBest={result.isBest} onReveal={joke}
        challengePath={run.mode === "daily" ? challengePath(daily.day, result.run.score) : null}
        rival={run.mode === "daily" && challenge && challenge !== "over" ? challenge.score : null}
        onAgain={() => request && start(request.mode, request.request)} onHome={home} />
    );

  const canLeave = !inExam && encounter && !busy && (encounter.step.kind === "choose" || encounter.step.kind === "answer");
  return (
    <div className="game">
      <WorldCanvas world={run.world} paused={panel !== null || busy || screen !== "world"}
        scoreOf={(w) => liveScore(w, outcomes)} onEvents={onEvents} onTick={tick} onAction={act} onPause={pause} />
      {hud && screen === "world" && (
        <Hud {...hud} action={panel ? null : hud.action} toast={toast} muted={saved.muted} onAction={act}
          onMute={() => save({ ...saved, muted: !saved.muted })} onPause={pause} />
      )}
      {encounter && (
        <EncounterPanel
          source={encounter.source}
          concept={questionFor(encounter).concept}
          progress={inExam ? { index: encounter.step.kind === "verdict" ? examAt - 1 : examAt, total: exam.questions.length } : null}
          step={encounter.step} busy={busy} error={error}
          onSkim={doSkim}
          onExplain={() => setStep({ kind: "answer", prompt: questionFor(encounter).prompt, draft: "" })}
          onDraft={onDraft} onStake={doStake} onProbe={doProbe} onContinue={onContinue}
          onLeave={canLeave ? closePanel : null} />
      )}
      {panel?.kind === "kabir" && (
        <KabirPanel concept={run.round.questions[panel.page].concept} prompt={run.round.questions[panel.page].prompt} claim={panel.claim.claim} result={panel.result}
          busy={busy} error={error} onTrust={() => judge(true)} onBluff={() => judge(false)} onLeave={closePanel} />
      )}
      {panel?.kind === "rapid" && (
        <RapidPanel card={panel.cards[panel.at] ?? null} index={panel.at} total={panel.cards.length} right={panel.right}
          combo={run.world.combo} bestCombo={run.world.bestCombo} seconds={rapidSeconds(run.world.combo)} minutes={run.world.minutes}
          result={panel.result} busy={busy} error={error} onCall={callRapid} onLeave={closePanel}
          onNext={() => { setError(""); setPanel({ ...panel, at: panel.at + 1, result: null }); }} />
      )}
      {panel?.kind === "place" && <PlacePanel {...placeProps(panel.station, run)} error={error} onLeave={closePanel} />}
      {panel?.kind === "pause" && <PausePanel onResume={closePanel} onQuit={home} />}
    </div>
  );
}
