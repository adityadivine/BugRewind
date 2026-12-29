import React from "react";
import { line as l, dot, note, tr, W, K, B, bug, ease, clamp } from "./ink";
import { wheel, cartridge } from "./machine";
import { actor } from "./cast";
import { puff } from "./stunts";
export function loop(t: number) {
  const a = t - 12.8;
  const angle = 360 * clamp((a - 0.15) / 0.96);
  const dx = a < 0.15 ? (a - 0.15) * -1510 : a > 1.11 ? (1.11 - a) * 1510 : 0;
  return (
    <>
      {note(
        480,
        63,
        "Run the June regression test on earlier revisions.",
        36,
        K,
        -1,
        true,
      )}
      {l("M-5 426Q383 423 960 427 M-5 440Q514 437 960 441", K, 4)}
      {l(
        "M-8 428C137 429 107 234 265 235 L693 235C829 235 816 426 980 426",
        B,
        4,
      )}
      {[178, 265, 694, 810].map((x, i) => (
        <g key={i}>
          {dot(x, [263, 235, 235, 294][i], 11, B)}
          {dot(x, [263, 235, 235, 294][i], 5, W)}
        </g>
      ))}
      {bug(783, 246, t, 1.5, "moustache")}
      {Array.from({ length: 28 }, (_, i) => (
        <g key={i} transform={tr(i * 36, 421)}>
          {l("M0 0l6 23", K, 4)}
        </g>
      ))}
      {note(160, 490, "April", 34, B, 0, true)}
      {note(803, 490, "May", 34, B, 0, true)}
      <g transform={tr(480, 269)}>
        {[157, 171].map((r) => (
          <circle key={r} r={r} stroke={K} strokeWidth={4} fill="none" />
        ))}
        {Array.from({ length: 42 }, (_, i) => (
          <g transform={tr(0, 0, 1, (i * 360) / 42)} key={i}>
            {l("M0 154v19", K, 4)}
          </g>
        ))}
        {angle > 75 && angle < 315 && (
          <g transform={tr(0, 0, 1, angle - 60)}>
            {l("M-110 83Q-54 148 33 130M-91 74Q-63 105 -28 109", K, 3)}
          </g>
        )}
        <g transform={tr(dx, 0, 1, angle)}>
          <g transform={tr(0, 157, 0.62)}>
            {actor(
              0,
              -34,
              t,
              angle > 55 && angle < 308 ? "shock" : "carry",
              true,
              0.86,
              -1,
              0,
              Math.cos(a * 25),
            )}
            {cartridge(
              -81,
              -124 + 52 * Math.sin((angle * Math.PI) / 180),
              0.71,
              angle * 2 - 11,
            )}
            {l("M-108 -100L91 -98 72 -39 -87 -40Z", K, 5, W)}
            {note(-5, -55, "git log", 33, K, -1, true)}
            {wheel(-64, -22, -1300 * a, 0.45)}
            {wheel(52, -22, -1300 * a, 0.45)}
            {l("M100 -82l116 -3M111 -65h78M95 -48h43", K, 4)}
          </g>
        </g>
      </g>
      {puff(478 + 144 * a, 398 - a * 70, a * 2, 0.93)}
      {puff(452 - 42 * a, 410 - (a - 1.09) * 188, (a - 1.09) * 3, 1.1)}
    </>
  );
}
export function eject(d: number) {
  const y =
    -98 * ease((d - 0.26) * 5) +
    Math.sin((d - 0.26) * 21) * 21 * Math.exp(-2 * (d - 0.26));
  return (
    <g>
      {l("M-45 26L46 26 41 42 -42 42Z", K, 3, W)}
      <g transform={"translate(0 24) scale(1 " + (24 - y) / 120 + ")"}>
        {l(
          "M-2 0C-60 -9 61 -26 -2 -30 S-56 -50 1 -55 S59 -75 -2 -82 S-56 -100 0 -114",
          K,
          5,
        )}
      </g>
      <g transform={tr(0, y, 1, 12 * Math.sin(d * 11))}>
        {bug(0, 8, d, 1.87)}
        {l("M-52 -28l-16 -10M-55 -12h-16M51 -24l15 -12M55 -6l14 2", K, 3)}
      </g>
    </g>
  );
}
