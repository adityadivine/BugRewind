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
const carmine = "#AE1530";
// Dry spots stay registered to the page after the rubber lifts.
const worn = Array.from({ length: 480 }, (_, i) => {
  const n = (k: number) => Math.abs(Math.sin((i + 1) * k) * 9347.2) % 1;
  const x = 230 * (2 * n(1.41) - 1),
    y = 47 * (2 * n(2.71) - 1);
  if ((x * x) / 52900 + (y * y) / 2209 > 1) return "";
  return (
    "M" +
    x.toFixed(1) +
    " " +
    y.toFixed(1) +
    "l" +
    (0.16 + n(3.17) ** 5 * 3.8).toFixed(1) +
    " -.2"
  );
}).join("");
function impression() {
  return (
    <g transform={tr(0, 0, 1, -3)}>
      {ink(
        "M-234 1C-236 -63 227 -65 234 -2C235 61 -229 66 -234 1Z",
        carmine,
        3.5,
        W,
      )}
      {ink(
        "M-225 0C-220 -53 220 -56 225 0C225 52 -220 56 -225 0Z",
        carmine,
        2,
        carmine,
      )}
      {note(0, 11, "Developed by ADITYA RAJ", 30, W, 0, true)}
      {[-199, 199].map((x) => (
        <g key={x} transform={tr(x, 0)}>
          {ink("M0 -8L2 -2L8 -2L3 2L5 8L0 4L-5 8L-3 2L-8 -2L-2 -2Z", W, 0.6, W)}
        </g>
      ))}
      <path d={worn} stroke={W} opacity=".65" strokeWidth=".95" />
      {ink(
        "M-182 -29l9 -.8m12 -2l3 -.6M-98 39l11 1M84 -44l6 .3M152 33l8 -1M191 -26l4 1",
        W,
        3,
      )}
    </g>
  );
}
function stamp(t: number) {
  const f = Math.round(t * 30);
  // Arrive, cock back, strike on frame 948, compress, then peel off.
  const enter = ease((f - 32) / 14),
    pull = ease((f - 46) / 8);
  const strike = clamp((f - 54) / 6) ** 2,
    lift = ease((f - 67) / 9),
    exit = ease((f - 71) / 12);
  const compression = [0.28, 0.17, 0.04, 0, 0.06, 0.04, 0.02][f - 60] ?? 0;
  const burst = clamp((f - 60) / 10);
  return (
    <g transform={tr(480, 354, 0.8)}>
      {f > 67 && impression()}
      {f > 32 && f < 83 && (
        <g
          transform={tr(
            880 * (1 - enter) + 910 * exit,
            -23 * enter - 36 * pull + 59 * strike - 80 * lift - 20 * exit,
            1 + 0.055 * (1 - strike) + 0.09 * lift,
            -3 + 16 * (1 - enter) - 6 * (pull - strike) + 17 * lift,
          )}
        >
          <g
            transform={
              "translate(0 " +
              compression * 42 +
              ") scale(1 " +
              (0.9 - compression) +
              ")"
            }
          >
            {/* Rubber pad, shaped wood base, brass ferrule and lacquered handle. */}
            {ink("M-236 -6V14C-229 59 229 55 236 13V-6Z", K, 4, "#421623")}
            {ink("M-231 18C-190 51 180 50 230 17", carmine, 6)}
            {ink("M-238 -24V-5C-232 44 227 40 238 -6V-24Z", K, 4, "#B05F34")}
            {ink(
              "M-238 -24C-234 -74 231 -74 238 -24C233 22 -235 24 -238 -24Z",
              K,
              4,
              "#F2BD77",
            )}
            {ink(
              "M-210 0Q-185 10 -99 15M76 16Q171 13 193 4M-199 -24Q-170 -34 -116 -36M105 -20Q162 -19 179 -26",
              "#864022",
              2,
            )}
            {ink(
              "M-70 -31Q-73 -8 0 -9Q72 -9 70 -31L61 -42H-61Z",
              K,
              4,
              "#C78B31",
            )}
            {ink("M-46 -26Q-21 -20 33 -23", "#FFDD89", 4)}
            {ink(
              "M-53 -38C-45 -59 -22 -62 -42 -80C-95 -126 -53 -158 -1 -159C57 -159 89 -124 44 -82C20 -60 46 -54 53 -38Q10 -27 -53 -38Z",
              K,
              4,
              "#DA2336",
            )}
            {ink(
              "M-43 -87Q-4 -66 54 -101Q26 -76 33 -61L46 -41Q9 -34 -48 -40Q-17 -65 -43 -87Z",
              "#89172A",
              1,
              "#89172A",
            )}
            {ink("M-45 -116Q-44 -134 -15 -139M-8 -140h5", "#FFE3C5", 6)}
            {ink("M-24 -49l4 -6", "#F46B58", 4)}
          </g>
        </g>
      )}
      {f >= 60 &&
        f < 70 &&
        [-1, 1].map((side) => (
          <g
            key={side}
            transform={
              "scale(" +
              side +
              " 1) translate(" +
              (245 + burst * 37) +
              " " +
              -side * 12 +
              ")"
            }
            opacity={1 - burst ** 2}
          >
            {ink("M5 -8l26 -17M9 4l43 -1M6 13l19 13", K, 5 - 3 * burst)}
            {dot(46, -23, 4, carmine)}
            {dot(33, 18, 3, carmine)}
          </g>
        ))}
    </g>
  );
}

function historyGraph(t: number) {
  // Rewind along main. Draw the branches as the stamp clears the graph.
  const main = clamp((t - 1.02) / 0.66);
  const branches = [
    { from: 740, to: 396, y: -23, color: "#15845E", start: 2.45 },
    { from: 558, to: 220, y: 23, color: "#8053BD", start: 2.62 },
  ];
  return (
    <g transform={tr(0, 245)}>
      {ink("M830 0H130", B, 3.6, "none", main)}
      {branches.map(({ from, to, y, color, start }) => {
        const p = clamp((t - start) / 0.46);
        const d = `M${from} 0 C${from - 37} 0 ${from - 25} ${y} ${from - 62} ${y} H${to + 62} C${to + 25} ${y} ${to + 37} 0 ${to} 0`;
        return (
          <g key={color}>
            {ink(d, color, 3.5, "none", p)}
            {[0.39, 0.66].map((at) => (
              <g
                key={at}
                transform={tr(
                  from + (to - from) * at,
                  y,
                  ease((p - at + 0.03) * 6),
                )}
              >
                {dot(0, 0, 6.8, color)}
                {dot(0, 0, 3.3, W)}
              </g>
            ))}
          </g>
        );
      })}
      {[830, 640, 558, 396, 308, 130].map((x) => (
        <g
          key={x}
          transform={tr(x, 0, ease((main - (830 - x) / 700 + 0.04) * 25))}
        >
          {dot(0, 0, 5.7, B)}
          {dot(0, 0, 2.6, W)}
        </g>
      ))}
      {["Rewind history.", "Rediscover bugs.", "Rethink detection."].map(
        (txt, i) => {
          const x = 220 + i * 260;
          const u = ease((main - (830 - x) / 700 + 0.03) * 8);
          return (
            u > 0 && (
              <g key={txt}>
                <g transform={tr(x, 0, u)}>
                  {dot(0, 0, 10, B)}
                  {dot(0, 0, 6.5, W)}
                  {dot(0, 0, 3, B)}
                </g>
                <g transform={tr(x, 38 + 15 * u, 1, -6 + 6 * u)} opacity={u}>
                  {note(0, 0, txt, 28)}
                </g>
              </g>
            )
          );
        },
      )}
    </g>
  );
}
export function lettering(t: number) {
  const { d, tip } = trace(t / 0.97);
  const sweep = ease((t - 0.97) / 0.29);
  const link = "github.com/adityadivine/BugRewind";
  const counter = clamp((t - 2.1) / 0.56);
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
            {note(480, 197, "An MIT-licensed software", 32)}
          </g>
        </g>
      )}
      {historyGraph(t)}
      {stamp(t)}
      {counter > 0 && (
        <text
          x="480"
          y="436"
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
