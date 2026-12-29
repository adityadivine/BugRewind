import React from "react";
import { tr, line, dot, R, W, clamp, ease } from "./ink";

// Origin at the contact point. The desk ends at +102 and the floor is 131 below.
// Individual releases: offset, delay, horizontal velocity, lift, radius.
const spray = [
  [-64, 0, -420, 282, 4.8],
  [70, 0, 479, 225, 5.2],
  [74, 0.032, 276, 405, 3.8],
  [-62, 0.026, -354, 161, 2.9],
  [68, 0.017, 522, 144, 2.2],
  [-69, 0.047, -185, 354, 3.8],
  [65, 0.057, 156, 280, 2.8],
  [-53, 0.071, -250, 246, 1.8],
  [67, 0.075, 230, 433, 1.7],
  [55, 0.109, 88, 156, 3.1],
  [-43, 0.13, -125, 145, 2.4],
  [-62, 0.066, -90, 263, 2.1],
  [78, 0.043, 345, 190, 1.5],
  [-54, 0.013, -503, 215, 1.6],
] as const;
const gravity = 1380;
function bead(
  x: number,
  y: number,
  r: number,
  vx: number,
  vy: number,
  c: string,
) {
  const length = clamp((Math.hypot(vx, vy) - 130) / 500);
  return (
    <g transform={tr(x, y, r, (Math.atan2(vy, vx) * 180) / Math.PI)}>
      <g
        transform={
          "scale(" + (1 + length * 0.86) + " " + (1 - length * 0.28) + ")"
        }
      >
        {line(
          "M-1 0C-.79 -.67 .16 -1.16 .74 -.67Q1.56 .02 .74 .67C.16 1.16 -.79 .67 -1 0",
          c,
          0.1,
          c,
        )}
      </g>
    </g>
  );
}
function splashdown(x: number, y: number, t: number, r: number, c: string) {
  const u = clamp(t / 0.13);
  return (
    <g transform={tr(x, y, r)}>
      <ellipse
        cy="-.12"
        rx={0.53 + 1.46 * ease(u * 2)}
        ry={0.45 - 0.21 * u}
        fill={c}
      />
      {u < 1 &&
        [-1, 1].map((j) => (
          <g key={j}>
            {dot(j * (0.45 + 1.8 * u), -4.9 * u * (1 - u), 0.38 * (1 - u), c)}
          </g>
        ))}
    </g>
  );
}
function sprayDrop(t: number, params: (typeof spray)[number], color: string) {
  const [origin, delay, vx, up, r] = params;
  const a = t - delay;
  if (a < 0) return null;
  const landing = origin + (vx * 2 * up) / gravity;
  const floor = landing > 102 || landing < -256 ? 131 : 0;
  const flight = (up + Math.sqrt(up * up + 2 * gravity * floor)) / gravity;
  if (a > flight)
    return splashdown(origin + vx * flight, floor, a - flight, r, color);
  return bead(
    origin + vx * a,
    -3 - up * a + 0.5 * gravity * a * a,
    r,
    vx,
    gravity * a - up,
    color,
  );
}
// Surface tension narrows the neck before the heavy drop separates.
function rivulet(
  x: number,
  t: number,
  h: number,
  r: number,
  color: string,
  release = false,
) {
  if (t < 0) return null;
  const length = h * ease(t / 0.58);
  const neck = release ? ease((t - 0.52) / 0.15) : 0;
  const after = t - 0.67;
  const end = length - neck * neck * 11;
  const pinch = (1 - neck * 0.76) * r;
  return (
    <g transform={tr(x, 2)}>
      {line(
        "M" +
          -r * 2.6 +
          " -3 Q" +
          -pinch +
          " -2 " +
          -pinch +
          " 6 L" +
          -pinch * 0.66 +
          " " +
          end +
          " Q0 " +
          (end + pinch * 2) +
          " " +
          pinch * 0.66 +
          " " +
          end +
          " L" +
          pinch +
          " 6 Q" +
          pinch +
          " -2 " +
          r * 2.7 +
          " -3Z",
        color,
        1,
        color,
      )}
      {after < 0 || !release
        ? dot(0, length + neck * 4, r * (0.75 + 0.35 * ease(t / 0.6)), color)
        : after < 0.33
          ? bead(
              0,
              h + 4 + 55 * after + 685 * after ** 2,
              r * 1.1,
              0,
              55 + 1370 * after,
              color,
            )
          : splashdown(0, 129, after - 0.33, r * 1.2, color)}
    </g>
  );
}
export function splat(time: number) {
  const t = time - 160 / 30;
  const flash = t < 0.132;
  const c = flash ? "#79051a" : R;
  const rush = clamp(t / 0.29);
  const spread = 0.64 + 0.36 * ease(t / 0.17);
  return (
    <g transform={tr(608, 309)}>
      {flash &&
        [4, 31, 56, 85, 113, 141, 166, 192, 216, 237, 265, 303, 329].map(
          (a) => (
            <g key={a} transform={tr(0, 0, 1, a)}>
              {line("M0 -154L-9 -682 13 -681Z", W, 1, W)}
            </g>
          ),
        )}
      {rush < 1 &&
        [-1, 1].map((j) => (
          <g key={j} transform={"scale(" + j + " 1)"}>
            <g
              transform={
                "translate(61 0) scale(" +
                (1 + 1.5 * rush) +
                " " +
                (1 - rush) *
                  (0.46 + Math.sin(Math.PI * rush) * 0.65) *
                  (j < 0 ? 0.68 : 1) +
                ")"
              }
            >
              {line(
                "M-29 0Q-6 -5 7 -24Q23 -50 39 -49C45 -49 47 -43 39 -42Q22 -39 22 -23Q24 -13 40 -20Q59 -32 69 -24Q72 -20 66 -20C48 -24 46 -2 21 0Z",
                c,
                1,
                c,
              )}
            </g>
          </g>
        ))}
      {spray.map((p, i) => (
        <g key={i}>{sprayDrop(t, p, c)}</g>
      ))}
      <g transform={"scale(" + spread + " 1)"}>
        {line(
          "M-88 0C-82 -5 -62 -1 -54 -5Q-36 -11 -22 -7Q-7 -11 11 -7C32 -12 37 -4 51 -5Q74 -4 78 -1Q77 3 56 2C33 6 18 2 9 5C-6 8 -14 2 -31 4Q-51 2 -65 3Q-89 3 -88 0Z",
          c,
          1,
          c,
        )}
        {line("M-46 -4q9 -2 17 -1 M24 -5l7 1", flash ? c : "#ff7177", 1.6)}
      </g>
      {rivulet(-39, t - 0.08, 13, 3, c)}
      {rivulet(8, t - 0.13, 32, 4.2, c, true)}
      {rivulet(48, t - 0.32, 10, 2.1, c)}
    </g>
  );
}
