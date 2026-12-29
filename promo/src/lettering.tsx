import React from "react";
import { line as ink, dot, note, tr, clamp, ease, K, B, W } from "./ink";

// Pen plot in the wordmark's local coordinate system. Pairs are straight
// strokes. Groups of four trace a quadratic through a control point.
type Point = [number, number];
function stroke(start: Point, ...segments: number[][]) {
  const pts: Point[] = [start];
  for (const seg of segments) {
    if (seg.length === 2) {
      pts.push([seg[0], seg[1]]);
      continue;
    }
    const [x, y] = pts[pts.length - 1];
    const [a, b, X, Y] = seg;
    for (let i = 1; i <= 12; i++) {
      const p = i / 12,
        q = 1 - p;
      pts.push([
        q * q * x + 2 * p * q * a + p * p * X,
        q * q * y + 2 * p * q * b + p * p * Y,
      ]);
    }
  }
  return pts;
}
const strokes = [
  // B U G
  stroke([7, 6], [5, 83]),
  stroke(
    [-2, 6],
    [53, -9, 47, 19],
    [45, 32, 8, 42],
    [59, 28, 50, 62],
    [45, 83, 3, 83],
  ),
  stroke([76, 4], [68, 85, 92, 81], [124, 85, 119, 2]),
  stroke(
    [190, 13],
    [183, -1, 165, 7],
    [136, 19, 142, 62],
    [145, 91, 177, 73],
    [196, 59, 193, 44],
    [169, 48],
  ),
  stroke([194, 44], [195, 84]),
  // R E
  stroke([228, 3], [225, 82]),
  stroke([221, 7], [277, -8, 271, 21], [268, 39, 230, 45], [279, 81]),
  stroke([338, 4], [298, 8], [296, 83], [342, 77]),
  stroke([295, 46], [330, 41]),
  // W I N D
  stroke([359, 3], [362, 79], [388, 29], [407, 80], [425, 2]),
  stroke([449, 7], [447, 79]),
  stroke([476, 82], [478, 4], [526, 79], [527, 2]),
  stroke([554, 6], [552, 81]),
  stroke([548, 6], [603, -4, 607, 37], [609, 73, 552, 82]),
];
function trace(time: number) {
  const lengths = strokes.map((path) =>
    path
      .slice(1)
      .map(([x, y], j) => Math.hypot(x - path[j][0], y - path[j][1])),
  );
  const total = lengths.flat().reduce((a, b) => a + b, 0);
  let left = total * clamp(time),
    tip = strokes[0][0],
    d = "";
  for (const [i, path] of strokes.entries()) {
    if (left <= 0) break;
    d += "M" + path[0].join(" ");
    for (let j = 1; j < path.length; j++) {
      const [x, y] = path[j - 1],
        dist = lengths[i][j - 1],
        p = clamp(left / dist);
      tip = [x + (path[j][0] - x) * p, y + (path[j][1] - y) * p];
      d += "L" + tip.join(" ");
      left -= dist;
      if (left <= 0) break;
    }
  }
  return { tip, d };
}
function pen(x: number, y: number, a: number) {
  return (
    <g transform={tr(x, y, 1, a)}>
      {ink("M0 1L-12 -29L-9 -170Q0 -187 10 -172L12 -28Z", K, 3, W)}
      {ink("M-12 -29L-9 -170Q0 -187 10 -172L12 -28Z", K, 2, K)}
      {ink("M-7 -39H8M-4 -47L-3 -151M-6 -156H6", W, 3)}
      {ink("M-3 -9L0 0 4 -9Z", K, 2, K)}
    </g>
  );
}
function stamp(t: number) {
  const fall = ease((t - 1.28) / 0.26),
    rise = ease((t - 1.55) / 0.27);
  return (
    <>
      {t >= 1.54 && (
        <g transform={tr(480, 345, 1, -2)}>
          {ink("M-205 -32Q-59 -35 204 -32L202 29 -205 31Z", K, 2.8)}
          {note(0, 12, "Developed by ADITYA RAJ", 31, K, 0, true)}
        </g>
      )}
      {t > 1.28 && t < 1.82 && (
        <g
          transform={tr(
            480 + 800 * (1 - fall) + 795 * rise,
            348 - 134 * (1 - fall) + 79 * rise,
            1,
            13 - 15 * fall + 15 * rise,
          )}
        >
          {ink("M-214 -29H214V30H-214Z", K, 5, W)}
          {ink("M-207 13H209V25H-208Z", K, 3, K)}
          {ink(
            "M-76 -30Q-34 -37 -33 -62Q-98 -111 0 -112Q96 -111 33 -62Q33 -42 76 -30Z",
            K,
            4,
            W,
          )}
          {ink("M-43 -87Q-34 -102 9 -101 M-30 -57H29 M-182 -13H183", K, 3)}
        </g>
      )}
      {t > 1.52 &&
        t < 1.71 &&
        ink("M248 337l-35 -15M245 355l-19 3M716 328l32 -18M718 347l24 4", K, 4)}
    </>
  );
}
export function lettering(t: number) {
  const { d, tip } = trace(t / 0.97);
  const sweep = ease((t - 0.97) / 0.29);
  const link = "github.com/adityadivine/BugRewind";
  const counter = clamp((t - 1.6) / 0.65);
  return (
    <g>
      <g transform="translate(186 52) skewX(-10) rotate(-1.2)">
        {d && ink(d, K, 14)}
        {t < 0.97 && pen(tip[0], tip[1], 34 + 6 * Math.sin(14 * t))}
      </g>
      {ink("M795 151Q531 141 167 159", K, 4.5, "none", sweep)}
      {t >= 0.97 &&
        t < 1.33 &&
        pen(
          795 - 628 * sweep,
          151 - 20 * sweep + 28 * sweep * sweep - 155 * ease((t - 1.26) / 0.07),
          31,
        )}
      {t >= 0.83 && (
        <g>
          <clipPath id="license">
            <rect
              x={163}
              y={166}
              width={670 * ease((t - 0.83) / 0.44)}
              height={58}
            />
          </clipPath>
          <g clipPath="url(#license)">
            {note(480, 203, "An MIT-licensed software project", 32)}
          </g>
        </g>
      )}
      <g transform={tr(0, 231)}>
        {ink("M841 0Q612 -3 123 0", B, 2.6, "none", (t - 1.04) / 0.49)}
        {t >= 1.5 && ink("M127 -7l-10 7 10 7m-13 -14l-10 7 10 7", B, 3)}
        {["Rewind history.", "Rediscover bugs.", "Rethink detection."].map(
          (txt, i) => {
            const x = 221 + i * 255,
              u = ease((t - 1.1 - (2 - i) * 0.15) * 8);
            return u > 0 ? (
              <g key={i}>
                {dot(x, -1, 8, B)}
                {dot(x, -1, 4, W)}
                <g transform={tr(x, 42 * u, 1, -8 + 8 * u)}>
                  <g transform={"scale(1 " + u + ")"}>{note(0, 0, txt, 28)}</g>
                </g>
              </g>
            ) : null;
          },
        )}
      </g>
      {stamp(t)}
      {counter > 0 && (
        <text
          x="480"
          y="417"
          textAnchor="middle"
          fontFamily="Patrick Hand"
          fontSize="23"
          fill={B}
        >
          <tspan>{link.slice(0, Math.ceil(counter * link.length))}</tspan>
          <tspan fill="transparent">
            {link.slice(Math.ceil(counter * link.length))}
          </tspan>
        </text>
      )}
    </g>
  );
}
