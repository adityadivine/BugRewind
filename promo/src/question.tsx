import React from "react";
import { actor } from "./cast";
import {
  line as l,
  note,
  dot,
  tr,
  bug,
  book,
  ease,
  clamp,
  K,
  R,
  W,
  A,
} from "./ink";
import { puff } from "./stunts";

function track(x: number, y: number, s: number, angle: number) {
  return (
    <g transform={tr(x, y, s, angle)}>
      {l("M-4 2Q-9 -4 -4 -7Q2 -9 4 -4Q7 1 1 3L-4 2Z", R, 1, R)}
      {dot(-1, 6, 2.7, R)}
      {[-4, 0, 4].map((x) => (
        <g key={x}>{dot(x, -10 + Math.abs(x) * 0.36, 1.4, R)}</g>
      ))}
    </g>
  );
}

export function question(t: number) {
  const u = t - 7;
  const hit = ease(u * 4),
    jump = Math.sin(Math.PI * clamp((u - 0.24) * 2.35));
  const stop = ease((u - 0.47) * 4);
  const skid = 1080 - 401 * ease(u * 1.58) + 38 * stop;
  const lift = ease((u - 1.08) * 3.15) - ease((u - 2.26) * 4);
  const across = ease((u - 1.45) * 1.65);
  const bend = 1 - lift;
  const glassX = skid - 155 - 39 * across + 36 * bend;
  const glassY = 262 + 115 * bend + Math.sin(across * Math.PI) * 17;
  const checking = ease((u - 1.21) * 4) - ease((u - 2.18) * 4);
  const x = 277 - 61 * ease(u * 4) + 50 * ease((u - 0.23) * 3);
  const pose =
    u < 0.24
      ? "walk"
      : u < 0.69
        ? "shock"
        : u < 1.21
          ? "ponder"
          : u < 2.43
            ? "watch"
            : "shrug";
  const question = "How long was it in there?";
  const reveal = Math.min(question.length, Math.floor((u - 0.53) * 32));
  return (
    <>
      {l("M52 441Q447 444 925 439", K, 3)}
      {u > 0.24 && (
        <>
          {l(
            "M45 441l18 -8 13 9 21 -3 8 8 23 -13 11 7 23 -2 M91 444l-16 14 10 4 -24 15 M124 444l19 6 -6 6 20 9",
            K,
            2.8,
          )}
          {puff(
            90 - 94 * (u - 0.24),
            420 - 60 * (u - 0.24),
            (u - 0.24) * 2.3,
            0.7,
          )}
          {puff(
            125 + 85 * (u - 0.24),
            420 - 42 * (u - 0.24),
            (u - 0.24) * 2.8,
            0.58,
          )}
        </>
      )}
      <g transform={tr(114, 425 * hit - 235 * (1 - hit), 1, -9 + jump * 12)}>
        {l("M-56 -176C-52 -247 97 -237 54 -147C37 -112 -7 -119 -5 -68", K, 32)}
        {dot(-4, -20, 18)}
      </g>
      {actor(
        x,
        438 - 63 * jump,
        t,
        pose,
        false,
        1,
        u < 0.53 ? -1 : 1,
        15 * jump,
        pose === "watch" ? checking : ease((u - 2.43) * 6),
      )}
      {pose === "watch" && (
        <g transform={tr(x + 62, 362 - 61 * checking, 1, 12 - 24 * checking)}>
          {l("M-20 0h36", K, 8)}
          {dot(0, 0, 14)}
          {dot(0, 0, 10, W)}
          <g transform={tr(0, 0, 1, t * 1320)}>{l("M0 -8V0L6 2", K, 2.6)}</g>
          {checking > 0.8 && l("M-4 -24l-3 -9M9 -21l6 -10M19 -11l9 -4", K, 2.5)}
        </g>
      )}
      {Array.from(
        { length: 15 },
        (_, i) =>
          u > 1.14 + i * 0.052 && (
            <g key={i}>
              {track(
                402 + 18 * i,
                426 - 14 * Math.sin(i * 0.4) + (i % 2) * 11,
                0.63,
                72 + (i % 2) * 26,
              )}
            </g>
          ),
      )}
      {u > 0.4 && u < 1.01 && (
        <>
          {l("M707 437l165 -4 M730 426l101 -4", A, 2.7)}
          {puff(
            782 + 108 * (u - 0.4),
            419 - 56 * (u - 0.4),
            (u - 0.4) * 1.8,
            0.8,
          )}
          {puff(
            820 + 120 * (u - 0.4),
            421 - 37 * (u - 0.4),
            (u - 0.48) * 2,
            0.54,
          )}
        </>
      )}
      {actor(
        skid,
        440,
        t,
        u < 0.46
          ? "run"
          : u < 0.77
            ? "brake"
            : u < 1.04
              ? "point"
              : u < 2.56
                ? "lens"
                : "read",
        true,
        1,
        -1,
        u < 0.77 ? Math.sin(Math.PI * stop) * 14 : 0,
        lift,
      )}
      {u > 1.03 && u < 2.56 && (
        <g>
          {l(
            "M" +
              glassX +
              " " +
              glassY +
              "L" +
              (skid - 87) +
              " " +
              (372 - 59 * lift),
            K,
            13,
          )}
          {dot(glassX, glassY, 60)}
          {dot(glassX, glassY, 53, W)}
          <g transform={tr(glassX, glassY, 1, -16)}>
            {l("M-40 -15Q-34 -37 -14 -41", A, 3)}
            {lift > 0.3 && track(4, -1, 4.4 * lift, 42 - 76 * across)}
            {lift > 0.6 && l("M-60 -35l-16 -12M-49 -56l-8 -15", K, 3)}
          </g>
        </g>
      )}
      {u > 0.38 && (
        <>
          {l(
            "M623 150 C461 173 173 165 178 94C188 -3 804 -12 790 89 Q782 133 683 143 L693 182 Z",
            K,
            4,
            "none",
            (u - 0.38) * 3.6,
          )}
          <clipPath id="writing">
            <rect
              x="204"
              y="28"
              width={Math.max(0, reveal) * 22}
              height="112"
            />
          </clipPath>
          <g clipPath="url(#writing)">
            {note(481, 111, question, 43, K, -2, true)}
          </g>
          {u > 1.44 &&
            l("M322 128 Q369 117 412 121", R, 4, "none", (u - 1.44) * 6)}
        </>
      )}
      {u >= 2.56 && (
        <>
          {book(635, 326, u < 2.81 ? 1.2 : u < 3 ? 2.5 : 4.1, -6)}
          {u > 3 && note(626, 477, "VOL. 1", 26, K, -4, true)}
        </>
      )}
    </>
  );
}
