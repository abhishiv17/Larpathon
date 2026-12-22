"use client";

import Link from "next/link";
import { useState } from "react";
import type { Mode, TitleProps } from "@/game/ui-types";
import type { RoundRequest } from "@/lib/types";
import { MAX_NOTES, MIN_NOTES } from "./game-data";
import { LINES } from "@/game/tikku";
import { preventRepeatActivation } from "./game-ui";
import { Narrator } from "./narrator";

const modes = [
  { id: "night", label: "The Night Before", duration: "5–8 min" },
  { id: "hour", label: "Last Hour", duration: "About 2–3 min" },
  { id: "daily", label: "Daily Campus" },
] as const;

export function TitleScreen({ topics, dailyTopic, notes, best, initialMode, challenge, onNotes, onStart }: TitleProps) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [study, setStudy] = useState<{ kind: "notes" } | { kind: "topic"; topicId: string }>();
  const topic = topics.find(({ id }) => study?.kind === "topic" && study.topicId === id) ?? topics[0];
  const usingNotes = study?.kind === "notes" || !topic;
  const trimmed = notes.trim();
  const validNotes = trimmed.length >= MIN_NOTES && trimmed.length <= MAX_NOTES;
  const notesRequest: RoundRequest | null = validNotes ? { kind: "notes", notes: trimmed } : null;
  const topicRequest: RoundRequest | null = topic ? { kind: "topic", topicId: topic.id } : null;
  const request: RoundRequest | null = mode === "daily" ? { kind: "daily" } : usingNotes ? notesRequest : topicRequest;

  return (
    <section className="screen title-screen" aria-labelledby="title-heading">
      <div className="title-intro">
        <Narrator size="large" {...LINES.intro} fuse={1} minutes={-60} />
        <h1 id="title-heading" className="title-clock mono">9 <span>AM</span></h1>
        {challenge === null && <p>You reread your notes, feel ready, then go blank.</p>}
        {challenge === "over" && <p>That challenge has ended. Today has a new campus, so set the score to beat.</p>}
        {challenge && challenge !== "over" && (
          <p>A friend scored <strong className="mono">{challenge.score}</strong> on today’s campus. Same map, same pages. Beat it.</p>
        )}
        <p className="controls for-mouse"><kbd>WASD</kbd>, arrows or click to move. <kbd>E</kbd> to act. <kbd>Esc</kbd> to pause.</p>
        <p className="controls for-touch">Joystick to move. Orange button to act.</p>
        <p className="controls"><Link className="text-link" href="/#how">How to play</Link></p>
      </div>
      <form className="card title-sheet" onKeyDown={preventRepeatActivation} onSubmit={(event) => {
        event.preventDefault();
        if (request) onStart(mode, request);
      }}>
        <fieldset className="choices">
          <legend>When are you starting?</legend>
          {modes.map((option) => (
            <label className="choice" key={option.id}>
              <input type="radio" name="mode" checked={mode === option.id} onChange={() => setMode(option.id)} />
              <span><strong>{option.label}</strong><small>{"duration" in option ? option.duration : dailyTopic || "Today’s topic"}</small></span>
              <small className="choice-best mono">Best {best[option.id] ?? "—"}</small>
            </label>
          ))}
        </fieldset>
        {mode !== "daily" && (
          <fieldset className="choices">
            <legend>What are you studying?</legend>
            <div className="study-choices">
              {topics.slice(0, 3).map(({ id, title, subject }) => (
                <label className="choice" key={id}>
                  <input type="radio" name="study" checked={!usingNotes && topic?.id === id}
                    onChange={() => setStudy({ kind: "topic", topicId: id })} />
                  <span><strong>{title}</strong><small>{subject}</small></span>
                </label>
              ))}
              <label className="choice">
                <input type="radio" name="study" checked={usingNotes} onChange={() => setStudy({ kind: "notes" })} />
                <strong>Paste notes</strong>
              </label>
            </div>
            {usingNotes && (
              <div className="answer-field">
                <label htmlFor="study-notes">Your notes</label>
                <textarea id="study-notes" value={notes} maxLength={MAX_NOTES} aria-describedby="notes-length"
                  onChange={(event) => onNotes(event.target.value)} />
                <p id="notes-length" className="field-meta">
                  <span>200–20,000 characters</span><span className="mono">{trimmed.length.toLocaleString("en-US")}</span>
                </p>
              </div>
            )}
          </fieldset>
        )}
        <button className="button primary start-button" type="submit" disabled={!request}>Start <span aria-hidden="true">→</span></button>
      </form>
    </section>
  );
}
