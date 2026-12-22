import Link from "next/link";
import { CampusScene } from "@/components/home/campus-scene";
import { Hero } from "@/components/home/hero";
import { HomeMotion } from "@/components/home/home-motion";
import { HowToPlay } from "@/components/home/how-to-play";
import { KabirTry } from "@/components/home/kabir-try";
import { Narrator } from "@/components/narrator";
import { LINES } from "@/game/tikku";
import { NightClock } from "@/components/home/night-clock";
import "./home.css";

const MODES = [
  { id: "hour", starts: "8 AM", name: "Last Hour", detail: "Three pages and faster Doubts. About 3 minutes. Start here." },
  { id: "night", starts: "11 PM", name: "The Night Before", detail: "Six pages and the whole night to lose. 5 to 8 minutes." },
  { id: "daily", starts: "11 PM", name: "Daily Campus", detail: "The same campus and questions for everyone, new each day." },
];

export default function Home() {
  return (
    <>
      <HomeMotion />
      <NightClock />
      <main className="home">
        <Hero />

        <section className="home-beat" id="night" data-minutes={40}>
          <div className="home-scene">
            <CampusScene scene="skim" label="The student finds a page of notes in the library." />
          </div>
          <div className="home-copy">
            <h2>You skim a page</h2>
            <p>It takes ten minutes and it feels great. “Feels ready” goes up, and something starts following you.</p>
          </div>
        </section>

        <section className="home-beat home-beat-flip" data-minutes={135}>
          <div className="home-scene">
            <CampusScene scene="doubt" label="Three Doubts close in on the student in the corridor." />
          </div>
          <div className="home-copy">
            <h2>A Doubt finds you</h2>
            <p>
              Doubts walk through walls and wear down your focus. Running only buys time. To get rid of one, explain
              the idea in your own words.
            </p>
            <p>Say how sure you are, too. If you say “certain”, you’ll have to prove it.</p>
          </div>
        </section>

        <section className="home-beat home-beat-kabir" data-minutes={250}>
          <div className="home-scene">
            <CampusScene scene="kabir" label="The student visits Kabir in his room." />
          </div>
          <div className="home-copy">
            <h2>Kabir explains it</h2>
            <p>Your friend always sounds sure. Sometimes he’s even right. Would you believe this?</p>
          </div>
          <KabirTry />
        </section>

        <section className="home-rush" data-minutes={450}>
          <div className="home-copy">
            <h2>Then everyone wakes up</h2>
            <p>
              The bell rings and the whole campus heads for the exam hall. Catch the green lights in a row to move
              faster, or slip through the back doors and mind the dogs.
            </p>
            <p>Meera will walk with you and keep the Doubts away. Arjun knows the guards. Both cost you time.</p>
          </div>
          <div className="home-scene">
            <CampusScene scene="rush" label="Rush hour: the student is squeezed in a corridor full of people waiting at a guard's red light." />
          </div>
        </section>

        <HowToPlay />

        <div className="home-sunrise" aria-hidden="true" />

        <div className="home-morning">
          <section className="home-exam" data-minutes={540}>
            <div className="home-copy">
              <h2>The professor finds your weakest pages</h2>
              <p>
                At 9 AM you get new questions on whatever you know least. Then you see how ready you felt, next to how
                ready you were.
              </p>
            </div>
            <figure className="card home-result">
              <div className="gauge gauge-claimed">
                <label htmlFor="ex-felt"><span>Felt ready</span><span className="mono">67%</span></label>
                <meter id="ex-felt" min={0} max={100} value={67} />
              </div>
              <div className="gauge gauge-proven">
                <label htmlFor="ex-real"><span>Actually ready</span><span className="mono">50%</span></label>
                <meter id="ex-real" min={0} max={100} value={50} />
              </div>
              <figcaption>The result of one of our test runs. Grade C.</figcaption>
            </figure>
          </section>

          <section className="home-modes" aria-labelledby="modes-heading">
            <h2 id="modes-heading">When do you start studying?</h2>
            <ul>
              {MODES.map(({ id, starts, name, detail }) => (
                <li key={id}>
                  <Link href={`/play?mode=${id}`}>
                    <span className="home-starts mono">{starts}</span>
                    <strong>{name}</strong>
                    <span>{detail}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p>Paste your own notes for tomorrow’s exam, or use ours on photosynthesis, TCP or opportunity cost.</p>
          </section>

          <section className="home-ai" aria-labelledby="ai-heading">
            <h2 id="ai-heading">How your notes become a level</h2>
            <ol>
              <li><strong>AI writes the questions</strong> from your notes, and gives Kabir something wrong to say.</li>
              <li><strong>Code checks every quote.</strong> If it isn’t in your notes, the question is thrown out.</li>
              <li><strong>A second AI sits the test</strong> without the answers. If it disagrees, the question goes too.</li>
              <li><strong>Your words are marked point by point.</strong> Code decides the score, not the AI.</li>
            </ol>
          </section>

          <footer className="home-foot">
            <Narrator size="large" {...LINES.readAll} fuse={0} minutes={540} />
            <Link className="button primary home-play" href="/play">Play now</Link>
            <p>
              Made for Larpathon, December 2026.{" "}
              <a className="text-link" href="https://github.com/abhishiv17/Larpathon">See the code on GitHub</a>
            </p>
          </footer>
        </div>
      </main>
    </>
  );
}
