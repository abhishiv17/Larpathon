import { Gauge } from "@/components/game-ui";
import { FocusBar, Roll } from "@/components/hud";
import type { Actor } from "@/game/draw";
import { STATIONS } from "@/game/map";
import { ROLL_SECONDS, RULES } from "@/game/world";
import { PAYOFF, STAKES } from "@/lib/score";
import { Controls } from "./controls";
import { GuideWindow } from "./guide-window";
import { Practice } from "./practice";

// Costs come from the rules themselves, so this page cannot fall out of date.
const { cost } = RULES.hour;
const min = (n: number) => `${n} ${n === 1 ? "minute" : "minutes"}`;

type Entry = { name: string; what: string; tip: string; x: number; y: number; tiles?: number; actor?: Actor };

const TROUBLE: Entry[] = [
  { name: "Doubts", actor: "doubt", x: 13, y: 13.4, what: "Pages you skimmed or got wrong. They walk through walls and each touch costs 14 focus.", tip: "Get close, face it and explain the page." },
  { name: "Guards’ lights", actor: "guard", x: 22.2, y: 13.6, what: `Walk through a red and you lose ${min(cost.stopped)}.`, tip: "Wait for green. Two or more in a row make you faster." },
  { name: "Dogs", actor: "dog", x: 11.4, y: 8.5, what: "Bump into one and every Doubt hears the barking.", tip: "Watch it walk past, then go." },
  { name: "Notifications", actor: "ping", x: 27, y: 13.4, what: `Your phone. Each one costs 5 focus and ${min(cost.ping)}.`, tip: "Walk around them." },
];

const HELP: Entry[] = [
  { name: "Kabir", actor: "kabir", ...STATIONS.kabir, what: "Always sure, sometimes right. Judge him well for 15 focus.", tip: "Believe a bluff and that page becomes a Doubt." },
  { name: "Meera", actor: "meera", ...STATIONS.meera, what: `Walks with you for 25 seconds and keeps Doubts back. Costs ${min(cost.friend)}.`, tip: "Find two pages and she’ll play Rapid fire." },
  { name: "Arjun", actor: "arjun", ...STATIONS.arjun, what: `Gets every light held green for 25 seconds. Costs ${min(cost.friend)}.`, tip: "Save him for rush hour." },
  { name: "Library", x: 26.5, y: 5, tiles: 4, what: `Explaining a page takes ${min(cost.explainInLibrary)} here, not ${cost.explain}. Doubts slow down too.`, tip: "Lead a Doubt here before you face it." },
  { name: "Chai and your bed", x: 4.6, y: 26.9, what: `Chai gives 30 focus for ${min(cost.chai)}. A nap gives 45 for ${cost.nap}.`, tip: "Go before your focus runs out." },
  { name: "Back doors", x: 10.5, y: 8.5, tiles: 3, what: "Striped mats that lead from room to room and skip the corridor.", tip: "Each one has a dog." },
];

function Entries({ title, entries }: { title: string; entries: Entry[] }) {
  return (
    <div className="guide-group">
      <h3>{title}</h3>
      <ul>
        {entries.map(({ name, what, tip, ...view }) => (
          <li key={name}>
            <GuideWindow {...view} />
            <div><h4>{name}</h4><p>{what}</p><p className="guide-tip">{tip}</p></div>
          </li>
        ))}
      </ul>
    </div>
  );
}

const points = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

export function HowToPlay() {
  return (
    <>
      <section className="how" id="how" data-minutes={475} aria-labelledby="how-heading">
        <div className="home-copy">
          <h2 id="how-heading">How to play</h2>
          <p>Find your pages, explain them in your own words, and reach the exam hall by 9 AM. Try one here first.</p>
        </div>
        <div className="practice"><Practice /></div>
      </section>

      <section className="how" id="controls" data-minutes={482} aria-labelledby="controls-heading">
        <h2 id="controls-heading">Controls</h2>
        <Controls />
      </section>

      <section className="how" data-minutes={490} aria-labelledby="screen-heading">
        <h2 id="screen-heading">What’s on your screen</h2>
        <dl className="screen-key">
          <div>
            <dt><span className="sr-only">Clock</span><span className="hud-clock mono" aria-hidden="true">8:12 AM</span></dt>
            <dd>The night runs fast, and everything you do costs minutes. In Last Hour, explaining a page takes {cost.explain}.</dd>
          </div>
          <div>
            <dt><FocusBar focus={64} sleepsLeft={2} /></dt>
            <dd>Your health. At zero you fall asleep, lose {min(cost.asleep)} and an eye shuts. Shut all three and you sleep until the exam.</dd>
          </div>
          <div>
            <dt><Gauge label="Feels ready" value={100} tone="claimed" /></dt>
            <dd>This one lies. Skimming, learning and believing Kabir all fill it the same.</dd>
          </div>
          <div>
            <dt>
              <span className="screen-pages">
                {(["missing", "skimmed", "learned", "doubt"] as const).map((state) => (
                  <span className={`page-slot page-${state}`} key={state}><span className="page-mark" aria-hidden="true" />{state[0].toUpperCase() + state.slice(1)}</span>
                ))}
              </span>
            </dt>
            <dd>Your pages. Only Learned is safe: the professor asks about the others first.</dd>
          </div>
          <div>
            <dt><Roll count={3} left={0.6} /></dt>
            <dd>Do useful things within {ROLL_SECONDS} seconds of each other and each pays more. The timer stops while you read and write.</dd>
          </div>
        </dl>
      </section>

      <section className="how" data-minutes={505} aria-labelledby="meet-heading">
        <h2 id="meet-heading">Who and what you’ll meet</h2>
        <div className="guide">
          <Entries title="In your way" entries={TROUBLE} />
          <Entries title="On your side" entries={HELP} />
        </div>
        <p className="guide-note">Minutes are for Last Hour. The longer modes cost more, and give you more to spend.</p>
      </section>

      <section className="how how-sure" data-minutes={520} aria-labelledby="sure-heading">
        <div className="home-copy">
          <h2 id="sure-heading">Say how sure you are</h2>
          <p>You pick one with every answer. Say “certain” and you may have to defend it with a follow-up.</p>
          <p>Being honest scores best. If it’s a guess, call it one.</p>
        </div>
        <table className="sure-table">
          <caption className="sr-only">Points for each answer, by how sure you said you were</caption>
          <thead><tr><td /><th scope="col">Right</th><th scope="col">Partly</th><th scope="col">Wrong</th></tr></thead>
          <tbody>
            {STAKES.map(({ stake, label }) => (
              <tr key={stake}>
                <th scope="row">{label}</th>
                {(["right", "partial", "wrong"] as const).map((verdict) => (
                  <td key={verdict} className="mono" data-loss={PAYOFF[stake][verdict] < 0 || undefined}>{points(PAYOFF[stake][verdict])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
