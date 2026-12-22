"use client";

import { useState } from "react";

/** A taste of the game that needs no AI. The fact comes from the built-in photosynthesis notes. */
export function KabirTry() {
  const [trusted, setTrusted] = useState<boolean | null>(null);
  return (
    <div className="card home-kabir">
      <p className="question">Where does the oxygen that plants release come from?</p>
      <blockquote className="kabir-claim">“Carbon dioxide, bro. The plant keeps the carbon and lets the oxygen go.”</blockquote>
      {trusted === null ? (
        <div className="actions">
          <button type="button" className="button" onClick={() => setTrusted(true)}>Trust him</button>
          <button type="button" className="button" onClick={() => setTrusted(false)}>Call his bluff</button>
        </div>
      ) : (
        <div className="verdict" role="status">
          <div className={`verdict-banner verdict-${trusted ? "wrong" : "right"}`}>
            <strong>{trusted ? "He got you." : "Good call."}</strong><span>Kabir was bluffing.</span>
          </div>
          <p>It comes from water, which is split to replace the electrons chlorophyll loses.</p>
          <p className="consequence">
            {trusted ? "In the game, that would be a Doubt now." : "In the game, that would win you some focus back."}
          </p>
        </div>
      )}
    </div>
  );
}
