import React from "react";
import {
  line as l,
  note,
  dot,
  bug,
  tr,
  clamp,
  ease,
  K,
  W,
  R,
  A,
  B,
} from "./ink";

// Two hard cuts into a tiny western. The ink divider becomes the hammer's arc.
export function duel(t: number) {
  const a = t - 3,
    panic = ease((a - 1.2) * 5),
    squint = ease(a * 2.2);
  const drop = clamp((a - 0.54) * 0.94);
  return (
    <>
      {l("M-5 47Q225 49 964 30L963 489 0 502Z", K, 5, W)}
      {Array.from({ length: 16 }, (_, i) => {
        const x = i % 2 === 0 ? 0 : 960,
          y = 62 + Math.floor(i / 2) * 57;
        return (
          <g key={i}>
            {l(
              "M" +
                x +
                " " +
                y +
                "l" +
                (x ? -1 : 1) * (65 + ((i * 73) % 108)) +
                " " +
                (260 - y) * 0.26,
              K,
              (i % 3) + 2,
            )}
          </g>
        );
      })}
      <g transform={tr(202, 268)}>
        {l("M-147 215 C-257 -364 298 -285 218 22 Q201 149 96 220", K, 9, W)}
        {l(
          "M-94 -108q-46 -59 -77 -50 M-90 -117q-14 -75 23 -85 M-94 -107q-55 -19 -76 9",
          K,
          7,
        )}
        {[48, 146].map((x, i) => (
          <g key={i} transform={tr(x, 4)}>
            <ellipse rx="15" ry={31 - 17 * squint} fill={K} />
            <g transform={tr(0, -78 + 42 * squint, 1, i ? -17 : 18)}>
              {l("M-34 -6Q-6 1 35 1", K, 10)}
            </g>
          </g>
        ))}
        {l("M26 122q42 -12 86 -2", K, 7)}
        <g transform={tr(-60, 2 + 135 * drop * drop, 0.2 + drop, -15)}>
          {l("M0 -27Q-25 12 0 17Q25 15 0 -27Z", K, 4, W)}
        </g>
      </g>
      {l("M542 44L400 491L955 485 956 37Z", W, 2, W)}
      <g transform={tr(725, 318, 1 + panic * 0.07)}>
        {l("M-100 -80 Q-119 -222 -158 -158 M5 -96Q67 -242 156 -201", R, 10)}
        {dot(-158, -158, 12, R)}
        {dot(156, -201, 12, R)}
        {l(
          "M-196 33C-225 -196 195 -210 204 0Q207 124 23 116Q-176 129 -196 33",
          R,
          6,
          R,
        )}
        {[-95, 9].map((x, i) => (
          <g key={x}>
            {dot(x, -22, 50 + panic * 8, W)}
            {dot(x - 24 + 37 * panic, -22 - 22 * panic, 20 - 8 * panic)}
            {dot(x - 29 + 37 * panic, -28 - 22 * panic, 5, W)}
          </g>
        ))}
        {panic > 0 && (
          <>
            {l("M-50 71q19 -51 33 0Z", K, 4, K)}
            {l("M126 -112l24 -38 M149 -99l42 -27 M159 -75l45 -9", K, 6)}
          </>
        )}
      </g>
      {l("M542 42L401 493", K, 10)}
      {l("M0 0H960V34L0 50ZM0 540H960V488L0 503Z", K, 3, K)}
      {a > 1.27 && (
        <g transform={tr(678, 98, 1, 9)}>
          {note(0, 0, "uh oh.", 38, K, -4, true)}
        </g>
      )}
    </>
  );
}
export function ghost(t: number) {
  const p = ease((t - 5.82) / 1.32);
  return (
    <g
      transform={tr(
        681 + 142 * Math.sin(Math.PI * p * 0.77),
        292 - 336 * p,
        1.16,
        -12 + 20 * p,
      )}
    >
      {[-1, 1].map((sign) => (
        <g key={sign} transform={"scale(" + sign + " 1)"}>
          <g transform={tr(16, -14, 1, Math.sin(t * 26) * 33)}>
            {l(
              "M-6 3Q12 -22 44 -24 Q43 -12 29 -9Q46 -9 24 1Q34 11 -6 3",
              K,
              2.6,
              W,
            )}
          </g>
        </g>
      ))}
      {l("M-23 3Q-27 -34 0 -34Q25 -34 24 3L15 -2L6 5L-6 -1L-16 6Z", R, 3, W)}
      {l("M-14 -20l7 7m0 -7l-7 7M4 -20l7 7m0 -7l-7 7", K, 2)}
      <ellipse
        cx="0"
        cy="-43"
        rx="21"
        ry="5"
        fill="none"
        stroke={K}
        strokeWidth={2.7}
      />
    </g>
  );
}
export function puff(x: number, y: number, t: number, scale = 1) {
  if (t <= 0 || t >= 1) return null;
  return (
    <g transform={tr(x, y, scale * Math.sin(t * Math.PI) ** 0.6, t * 40)}>
      {l(
        "M-35 4C-55 -9 -43 -33 -19 -28C-15 -55 26 -50 24 -23C51 -33 62 5 36 15 Q29 39 8 27 Q-20 49 -35 4",
        K,
        3,
        W,
      )}
      {l("M-24 -13Q-3 -15 -7 1Q-10 11 -19 6 M8 16Q32 20 27 -5", A, 2)}
    </g>
  );
}
export function paperStorm(t: number) {
  const u = t - 24.92;
  if (u <= 0) return null;
  return (
    <>
      {Array.from({ length: 21 }, (_, i) => {
        const f = (u - (i % 4) * 0.052) / (1.08 + (i % 6) * 0.13);
        if (f < 0 || f > 1) return null;
        const dx = i % 2 ? 175 + ((61 * i) % 359) : -232 - ((143 * i) % 647);
        const x = 596 + dx * f,
          y = 205 + 344 * f - (168 + ((i * 39) % 280)) * 4 * f * (1 - f);
        const a = i * 3 + f * 10;
        const drift = dx < 0 ? (104 + ((i * 39) % 280)) * 4 * f * (1 - f) : 0;
        return (
          <g
            key={i}
            transform={tr(
              x,
              y + drift,
              0.46 + 0.13 * (i % 5),
              Math.sin(a) * 54 + dx * f * 0.23,
            )}
          >
            <g transform={"scale(1 " + Math.cos(a) + ")"}>
              {l("M-23 -29Q6 -35 21 -28L25 22 11 33 -20 29Z", K, 2.8, W)}
              {l(
                "M12 32L11 20 24 21 M-12 -17L13 -18M-13 -9H4M-12 1L14 0M-10 9H7",
                K,
                2,
              )}
            </g>
          </g>
        );
      })}
      {[1, -1].map((i) => (
        <g key={i}>
          {puff(600 + i * (75 + u * 229), 284 - u * 42, u * 1.7, 1.2)}
        </g>
      ))}
    </>
  );
}
// A pressure gauge and reciprocating pistons.
export function boiler(u: number) {
  const tick = u * 15 + 21 * ease((u - 1.63) * 2);
  return (
    <g>
      {[0, 1].map((i) => {
        const rise = 17 + 14 * Math.sin(tick + i * Math.PI);
        return (
          <g key={i} transform={tr(250 + i * 51, 166)}>
            {l("M-6 2V-" + (rise + 29) + "h12V2", K, 3, W)}
            {l("M-22 -3V-39h44v36Z", K, 3, W)}
            {l("M-17 -11H14M-16 -19H8", K, 2)}
            <g transform={tr(0, -29 - rise)}>
              {l("M-21 0v-13h42V1Z", K, 3, W)}
            </g>
            {puff(
              1,
              -67 - rise - 44 * ((u * 2 + i * 0.5) % 1),
              (u * 2 + i * 0.5) % 1,
              0.42,
            )}
          </g>
        );
      })}
      <g transform={tr(673, 121)}>
        {l("M-21 54L-17 26H17L20 55Z", K, 3, W)}
        {dot(0, 0, 47)}
        {dot(0, 0, 43, W)}
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <g key={i} transform={tr(0, 0, 1, -110 + i * 27)}>
            {l("M0 -38V-30", i > 6 ? R : K, 3)}
          </g>
        ))}
        <g
          transform={tr(
            0,
            0,
            1,
            -101 + 185 * ease((u - 0.62) / 1.2) + Math.sin(tick) * 13,
          )}
        >
          {l("M0 -30V9", K, 4)}
        </g>
        {dot(0, 0, 6)}
        {note(0, 25, "CPU", 16)}
      </g>
      {u > 1.74 &&
        Array.from({ length: 7 }, (_, i) => {
          const p = (u - 1.74) * 2.1 - i * 0.042;
          return (
            <g key={i}>
              {puff(
                300 + (i % 2 ? 1 : -1) * (71 * i + 103) * p,
                132 + ((i % 3) - 1) * 262 * p - 118 * p * p,
                p,
                1.1 + i * 0.23,
              )}
            </g>
          );
        })}
    </g>
  );
}
