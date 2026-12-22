import "@/app/narrator.css";
import type { Mood } from "@/game/tikku";
import { Tikku } from "./tikku";

/** Tikku, with whatever it is saying in a paper speech bubble. */
export function Narrator({ mood, fuse, minutes, size, text, lineKey, live = false }: {
  mood: Mood;
  fuse: number;
  minutes: number;
  size: "small" | "large";
  text?: string;
  /** Changes for every new line, so a repeated line still pops. */
  lineKey?: number;
  /** Announce new lines to screen readers. */
  live?: boolean;
}) {
  return (
    <div className="narrator" data-size={size}>
      <span className="narrator-figure"><Tikku mood={mood} fuse={fuse} minutes={minutes} size={size === "small" ? 56 : 112} /></span>
      <div className="narrator-voice" {...(live ? { role: "status", "aria-live": "polite", "aria-atomic": true } as const : {})}>
        {text && <p key={lineKey}><span className="sr-only">Tikku: </span>{text}</p>}
      </div>
    </div>
  );
}
