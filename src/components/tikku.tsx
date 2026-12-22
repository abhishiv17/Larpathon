import "../app/tikku.css";

export const tikkuMoods = ["calm", "suspicious", "worried", "proud", "frantic", "asleep", "ringing"] as const;
export type TikkuMood = (typeof tikkuMoods)[number];

type TikkuProps = {
  mood: TikkuMood;
  fuse: number;
  minutes: number;
  size: number;
};

type Point = readonly [number, number];

function lerp([x1, y1]: Point, [x2, y2]: Point, t: number): Point {
  return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
}

function fuseShape(t: number) {
  // Subdivide the curve so the spark stays at the cut end of the wick.
  const start = [47, 36] as const;
  const bend = [53, 13] as const;
  const curl = [16, 29] as const;
  const end = [31, 11] as const;
  const first = lerp(start, bend, t);
  const middle = lerp(bend, curl, t);
  const last = lerp(curl, end, t);
  const second = lerp(first, middle, t);
  const tip = lerp(second, lerp(middle, last, t), t);
  return { tip, path: `M ${start.join(" ")} C ${first.join(" ")} ${second.join(" ")} ${tip.join(" ")}` };
}

export function Tikku({ mood, fuse, minutes, size }: TikkuProps) {
  const remaining = mood === "ringing" ? 0 : Math.max(0, Math.min(1, fuse));
  const { tip, path } = fuseShape(remaining);

  return (
    <svg className="tikku" data-mood={mood} width={size} height={size} viewBox="0 0 120 120"
      aria-hidden="true" focusable="false">
      <g className="tikku-motion">
        <g className="tikku-pose">
          <g className="tikku-key">
            <path d="M91 53 107 47m-1 1c-11-8-4-15 1-12l3 7c3-7 11-6 9 0-1 4-7 6-12 5Z" />
          </g>
          <g className="tikku-feet">
            <path className="tikku-left" d="M34 98c-7 2-10 11-5 14 4 3 17 3 22-1 3-3 1-11-3-13Z" />
            <path className="tikku-right" d="M72 98c-5 2-7 10-3 14 4 3 17 3 22-1 4-4 1-11-5-13Z" />
          </g>
          <g className="tikku-bells">
            <path className="tikku-bell-stem" d="m52 40-6-17m11 16 11-16" />
            <path d="M34 22c-5-6-3-11 2-14 5-3 11-1 14 5l4 3-17 11Z" />
            <path d="M60 15c2-7 8-10 14-8 6 2 8 7 6 14v5l-22-7Z" />
          </g>
          {remaining > 0 && (
            <>
              <g className="tikku-fuse">
                <path d={path} />
                <path className="tikku-fuse-rope" d={path} />
              </g>
              <g transform={`translate(${tip.join(" ")})`}>
                <g className="tikku-spark">
                  <path className="tikku-star" d="M0-10 3-3 10 0 3 3 0 10-3 3-10 0-3-3Z" />
                  <path className="tikku-star-center" d="M0-4 1.4-1.4 4 0 1.4 1.4 0 4-1.4 1.4-4 0-1.4-1.4Z" />
                  <circle className="tikku-ember" r="3" />
                </g>
              </g>
            </>
          )}
          <g className="tikku-cap">
            <path d="m41 43-3-9q-1-2 2-3l12-3q3 0 4 2l4 10Z" />
          </g>
          <g className="tikku-body">
            <ellipse className="tikku-shadow" cx="62" cy="75" rx="40" ry="33" />
            <ellipse cx="60" cy="72" rx="40" ry="33" />
          </g>
          <g className="tikku-clock">
            <circle cx="60" cy="83" r="19" />
            <path className="tikku-clock-wedge" d="M60 83 44.4 92a18 18 0 0 1-2.4-9Z" />
            <path className="tikku-clock-marks" d="M60 67v3m0 26v3M44 83h3m26 0h3" />
            <path className="tikku-hour-hand" d="M60 85V74" transform={`rotate(${minutes / 2} 60 83)`} />
            <path className="tikku-minute-hand" d="M60 86V69" transform={`rotate(${minutes * 6} 60 83)`} />
            <circle className="tikku-clock-pin" cx="60" cy="83" r="2" />
          </g>
          <g className="tikku-eyes">
            <g className="tikku-open-eyes">
              <g className="tikku-left">
                <ellipse cx="46" cy="55" rx="9" ry="8" />
                <ellipse className="tikku-pupil" cx="48" cy="56" rx="3.3" ry="4.2" />
              </g>
              <g className="tikku-right">
                <ellipse cx="74" cy="55" rx="9" ry="8" />
                <ellipse className="tikku-pupil" cx="76" cy="56" rx="3.3" ry="4.2" />
              </g>
            </g>
            <path className="tikku-proud-eyes" d="M39 57q7-10 14 0m14 0q7-10 14 0" />
            <path className="tikku-sleepy-eyes" d="M39 54q7 8 14 0m14 0q7 8 14 0" />
          </g>
          <g className="tikku-brows">
            <path className="tikku-left" d="m40 45 12-1" />
            <path className="tikku-right" d="m68 44 12 1" />
          </g>
          <g className="tikku-mouth">
            <ellipse cx="60" cy="60" rx="3.5" ry="4.5" />
          </g>
          <g className="tikku-hands">
            <path className="tikku-left" d="M9 73c2-3 6-5 9-3l2 3c4-1 6 2 4 5l-3 2c2 6-4 10-8 8-5-2-8-10-4-15Z" />
            <path className="tikku-right" d="M111 73c-2-3-6-5-9-3l-2 3c-4-1-6 2-4 5l3 2c-2 6 4 10 8 8 5-2 8-10 4-15Z" />
          </g>
        </g>
      </g>
    </svg>
  );
}
