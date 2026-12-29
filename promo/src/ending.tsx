import { paperStorm } from "./stunts";
import React from "react";
import { actor } from "./cast";
import { line as l, tr, note, bug, book, W, K, B, A, ease } from "./ink";
import { dot, clamp } from "./ink";
import { desk, laptop } from "./open";
export function paperwork(t: number) {
  const u = t - 24.3,
    d = ease(u * 1.56),
    x = 1100 - 330 * d;
  return (
    <>
      {l("M74 440Q552 438 931 441")}
      {desk()}
      {actor(
        u < 1.43 ? 305 : 305 - (u - 1.43) * 411,
        440,
        t,
        u < 0.74 ? "sit" : u < 1.43 ? "shock" : "walk",
        false,
        1,
        u < 1.43 ? 1 : -1,
      )}
      {laptop(365, 309, 1 - ease((u - 1.05) * 3))}
      {actor(
        x,
        440,
        t,
        u < 0.6 ? "push" : u < 1.78 ? "front" : "read",
        true,
        0.94,
        -1,
      )}
      <g transform={tr(x - 167, 276 + 32 * ease((u - 0.55) * 10))}>
        {Array.from({ length: 18 }, (_, i) => (
          <g
            key={i}
            transform={tr(
              9 * Math.sin(i * 4) +
                i * 1.6 * Math.sin(u * 14 - 0.13 * i) * Math.max(0, 1.2 - u),
              -12 * i,
              1,
              3 * Math.cos(i * 3),
            )}
          >
            {l("M-81 0l1 -14 162 -2 -1 15Z", K, 2.6, W)}
            {l("M-76 -5h28M46 -8h31", A, 1.7)}
          </g>
        ))}
        {note(0, -226, "Appendix A", 25, K, -5, true)}
      </g>
      {paperStorm(t)}
      {note(242, 96, "One bug.", 44, K, -4, true)}
      {u > 0.6 && note(261, 150, "156 days of history.", 35, K, -4, true)}
      {u > 1.32 && bug(699 - 152 * (u - 1.32), 439, t, 1.2, "case")}
      {u > 1.95 && (
        <>
          {book(692, 311, 2.4)}
          {note(703, 389, "VOL. 2", 21, K, -8, true)}
        </>
      )}
    </>
  );
}
export function title(t: number) {
  const escape = ease((t - 29.74) * 3);
  const fall = clamp((t - 29.07) * 2.6);
  const awake = ease((t - 29.65) * 6);
  const run = clamp((t - 30.27) / 0.94);
  const step = Math.floor(t * 15) % 4;

  const u = t - 27,
    p = ease((u - 2.02) * 2.5);
  return (
    <>
      {note(480, 139, "BUGREWIND", 104, K, -2, true)}
      {l("M180 163Q431 138 761 150", K, 5, "none", u * 4)}
      {note(480, 216, "An MIT-licensed software project", 34, K)}
      {note(
        480,
        282,
        "Rewind history. Rediscover bugs. Rethink detection.",
        29,
        A,
      )}
      {note(480, 357, "Developed by ADITYA RAJ", 33, K, 0, true)}
      {note(480, 406, "github.com/adityadivine/BugRewind", 22, B)}
      {bug(
        692 + 209 * ease(u * 0.54) - 252 * p,
        504 + escape * 140,
        t,
        1.15,
        t < 29.07 ? "moustache" : "",
        1,
      )}
      {t >= 29.07 && (
        <g
          transform={tr(
            890 - 90 * fall + 219 * run * run,
            493 +
              25 * fall -
              23 * Math.sin(fall * Math.PI) -
              awake * 10 -
              (run > 0 ? (step % 2) * 4 : 0),
            1.25 + awake * 0.45,
            -fall * 360 + (run > 0 ? 8 * Math.cos(24 * t) : 0),
          )}
        >
          {[-1, 1].map((j, i) => (
            <g key={i}>
              {awake > 0 &&
                l(
                  "M" +
                    j * 8 +
                    " 0l" +
                    (j * 6 + (run > 0 ? j * (step - 1) * 4 : 0)) +
                    " " +
                    10 * awake +
                    "h5",
                  K,
                  2.6,
                )}
            </g>
          ))}
          {l(
            "M0 0 Q-12 -12 -24 1 L-32 -3 Q-24 11 0 5 Q19 11 29 -4 L22 0 Q10 -12 0 0",
            K,
            2,
            K,
          )}
          {awake > 0 &&
            [-6, 6].map((x) => (
              <g key={x} transform={tr(x, -8 * awake, awake)}>
                {dot(0, 0, 6)}
                {dot(0, 0, 4.5, W)}
                {dot(t < 30.12 ? -2 : 2, 0, 2)}
              </g>
            ))}
          {run > 0 && l("M-34 0h-21M-30 6h-14", K, 1.7)}
        </g>
      )}
      {u > 1.68 && (
        <g
          transform={tr(
            1096 - 189 * ease((u - 1.68) * 3) - 252 * p,
            468 + escape * 140,
          )}
        >
          {l(
            "M500 -40 L79 -34 Q53 -46 22 -37 L-25 -10 Q-39 -1 -21 6 L15 -4 L-5 17 Q-11 33 4 29 L28 13 Q29 37 47 28 Q65 37 76 12 L508 10",
            K,
            4,
            W,
          )}
          {l("M47 28l6 -15 M30 14l6 -10", K, 3)}
        </g>
      )}
    </>
  );
}
