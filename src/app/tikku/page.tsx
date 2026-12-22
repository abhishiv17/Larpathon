import type { Metadata } from "next";
import { Tikku, tikkuMoods } from "@/components/tikku";

export const metadata: Metadata = { title: "Tikku preview | 9 AM" };

const samples = [
  { label: "Full fuse", fuse: 1, minutes: 480, time: "8:00 AM" },
  { label: "Half fuse", fuse: 0.5, minutes: 510, time: "8:30 AM" },
  { label: "Empty fuse", fuse: 0, minutes: 540, time: "9:00 AM" },
] as const;

export default function TikkuPreview() {
  return (
    <main className="screen tikku-preview">
      <h1>Tikku preview</h1>
      <p>Each pose at 40, 56, and 200 pixels. Ringing puts out the fuse.</p>
      {tikkuMoods.map((mood) => (
        <section key={mood} aria-labelledby={`mood-${mood}`}>
          <h2 id={`mood-${mood}`}>{mood}</h2>
          <div className="tikku-preview-grid">
            {samples.map(({ label, fuse, minutes, time }) => (
              <figure className="tikku-preview-sample" key={label}>
                <figcaption className="mono">{label} · {time}</figcaption>
                <div className="tikku-preview-small">
                  <div><Tikku {...{ mood, fuse, minutes }} size={40} /><small>40 px</small></div>
                  <div><Tikku {...{ mood, fuse, minutes }} size={56} /><small>56 px</small></div>
                </div>
                <div className="tikku-preview-large">
                  <Tikku {...{ mood, fuse, minutes }} size={200} />
                  <small>200 px</small>
                </div>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
