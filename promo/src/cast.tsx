import React from "react";
import { line as l, dot, tr, K, W, book } from "./ink";
const walk = [
  [-38, -2, -14, -42, 37, 0, 20, -44, 0],
  [-45, -13, -23, -38, 24, 0, 16, -37, 5],
  [-23, -29, 2, -51, 11, 0, 14, -42, 1],
  [4, -22, 25, -57, -3, 0, 4, -41, -5],
  [37, 0, 20, -44, -38, -2, -14, -42, 0],
  [24, 0, 16, -37, -45, -13, -23, -38, 5],
  [11, 0, 14, -42, -23, -29, 2, -51, 1],
  [-3, 0, 4, -41, 4, -22, 25, -57, -5],
];
const sit = [53, 0, 51, -69, 73, -2, 68, -74, 7],
  stand = [-27, 0, -18, -44, 29, 0, 19, -41, 0];
type Pt = number[];
export function actor(
  x: number,
  y: number,
  t: number,
  pose: string,
  hat = false,
  s = 1,
  flip = 1,
  angle = 0,
  phase = 1,
) {
  const i = Math.floor(t * 12 + 0.001) % 8,
    moving = ["walk", "run", "carry", "push"].includes(pose),
    running = pose === "run",
    seated = ["sit", "type", "stare", "think"].includes(pose);
  const f =
    pose === "brake"
      ? [-39, 0, -9, -44, 60, 0, 38, -34, 13]
      : seated
        ? sit
        : moving
          ? walk[i]
          : stand;
  const z = [0, 0.8, -0.65][Math.floor(t * 5) % 3],
    bounce = f[8] * (running ? 2 : 1);
  let hip = -84 + bounce,
    lean = seated ? 18 : running ? 32 : moving ? 9 : 0,
    tilt = 0;
  let left = [-26, -104, -17, -69],
    right = [27, -109, 32, -72];
  const swing = f[0];
  if (moving) {
    left = [-14 + swing * 0.6, -104, 4 + swing * 1.3, running ? -137 : -82];
    right = [12 - swing * 0.6, -106, 20 - swing * 1.3, running ? -145 : -84];
  }
  if (pose === "carry" || pose === "push") {
    left = [22, -106, 70, -113];
    right = [49, -107, 94, -113];
  }
  if (seated) {
    left = [32, -97, 84, -139];
    right = [58, -108, 109, -140];
    tilt = 8;
  }
  if (pose === "type") {
    left[3] -= [1, 13, 0, 6][i % 4];
    right[3] -= [10, 0, 8, 1][i % 4];
  }
  if (pose === "stare") {
    lean = 9 - 10 * phase;
    tilt = -7 * phase;
    left = [24, -94, 73, -136];
    right = [50, -103, 94, -138];
  }
  if (pose === "brake") {
    lean = -32;
    tilt = -23;
    left = [-47, -80, -88, -108];
    right = [23, -139, 46, -181];
  }
  if (pose === "watch") {
    lean = phase * 26;
    tilt = phase * 25;
    left = [9, -99, 62, -78 - 61 * phase];
    right = [39, -91, 78, -81 - 47 * phase];
  }
  if (pose === "lens") {
    lean = 31 - phase * 9;
    tilt = 26 - phase * 14;
    left = [45, -84, 87, -68 - 59 * phase];
    right = [-11, -111, -2, -75];
  }
  if (pose === "think" || pose === "ponder") {
    left = [17, -100, 47, -142];
    right = [47, -103, 15, -92];
    tilt = 14;
  }
  if (pose === "point") {
    right = [54, -144, 114, -156 + phase * 20];
    left = [-34, -114, -5, -92];
    lean = 13;
    tilt = 7;
  }
  if (pose === "shrug") {
    left = [-44, -111, -67, -83 - 62 * phase];
    right = [38, -115, 65, -87 - 63 * phase];
    tilt = -14;
  }
  if (pose === "cheer" || pose === "shock") {
    left = [-51, -166, -75, -218 + phase * 30];
    right = [58, -165, 76, -225 + phase * 30];
    tilt = -15;
    lean = -10;
  }
  if (pose === "read") {
    left = [10, -100, 45, -110];
    right = [60, -98, 79, -120];
    tilt = 15;
  }
  if (pose === "hammer") {
    lean = phase * 20 - 13;
    left = [16, -140, 91, -195];
    right = [37, -153, 103, -195 - 10 * (1 - phase)];
    tilt = phase * 16 - 8;
  }
  if (pose === "pull") {
    lean = -17 + phase * 28;
    right = [40, -143 + phase * 49, 91, -191 + phase * 97];
    left = [17, -129 + phase * 37, 87, -185 + phase * 97];
  }
  const shoulder = hip - 57,
    head = shoulder - 52;
  function arm(a: Pt) {
    return (
      <>
        {l(
          "M" +
            lean +
            " " +
            shoulder +
            " L" +
            a[0] +
            " " +
            (a[1] + bounce) +
            " L" +
            a[2] +
            " " +
            (a[3] + bounce),
          K,
          4.6,
        )}
        {dot(a[2], a[3] + bounce, 3.7)}
      </>
    );
  }
  const big = pose === "shock",
    front = pose === "front" || big;
  return (
    <g transform={tr(x, y, s, angle)}>
      <g transform={"scale(" + flip + " 1)"}>
        {[0, 4].map((j) => {
          let X = f[j] * (running ? 1.45 : 1),
            Y = f[j + 1] * (running ? 1.55 : 1);
          return (
            <g key={j}>
              {l(
                "M0 " +
                  hip +
                  " L" +
                  f[j + 2] +
                  " " +
                  f[j + 3] +
                  " L" +
                  X +
                  " " +
                  Y +
                  " q8 -3 14 0",
                K,
                4.8,
              )}
            </g>
          );
        })}
        {l(
          "M0 " +
            hip +
            " Q" +
            (lean * 0.2 + z) +
            " " +
            (hip - 31) +
            " " +
            lean +
            " " +
            (shoulder - 16),
          K,
          5,
        )}
        {arm(right)}
        {arm(left)}
        <g transform={tr(lean * 1.32, head, 1, tilt + z)}>
          {l(
            "M-4 -42 C-57 -39 -53 44 1 43 C57 43 60 -45 " + (-6 + z) + " -42",
            K,
            4,
            W,
          )}
          {hat ? (
            <>
              {l(
                "M-46 -23 Q-42 -53 -22 -57 Q-18 -67 -10 -61 Q20 -63 36 -35 Q67 -33 67 -26 Q53 -18 22 -20 Q-10 -29 -46 -23Z",
                K,
                3.6,
                W,
              )}
              {l(
                "M-43 -24 Q-64 -19 -56 -12 L-29 -23 M-15 -59 Q5 -45 4 -25 M-37 -33 Q-9 -39 35 -34 M-26 -51L-20 -32 M16 -52L26 -35",
                K,
                2.4,
              )}
            </>
          ) : (
            l(
              "M-24 -36 q-11 -15 -17 -10 M-26 -37q1 -18 10 -18 M-27 -37q-13 -7 -19 1",
              K,
              3,
            )
          )}
          {(front ? [-15, 15] : [12, 31]).map((a) => (
            <g key={a}>
              {big && dot(a, 0, 14)}
              {big && dot(a, 0, 11, W)}
              {pose === "cheer" ? (
                l("M" + (a - 5) + " 0q5 -11 10 0")
              ) : (
                <ellipse
                  cx={a}
                  cy={0}
                  rx="3.4"
                  ry={i === 5 && moving ? 1 : 6}
                  fill={K}
                />
              )}
            </g>
          ))}
          {pose === "cheer"
            ? l("M7 15q13 20 23 -2Z", K, 2, K)
            : pose === "stare" || big
              ? l("M7 21l13 -1 M4 -14l13 -5")
              : null}
        </g>
        {pose === "read" && book(64, -123, 1.1)}
      </g>
    </g>
  );
}
