import { loop, eject } from "./loop";
import React from "react";
import { actor } from "./cast";
import { cartridge, wheel } from "./machine";
import {
  line as l,
  bug,
  tr,
  note,
  dot,
  tick,
  W,
  A,
  B,
  G,
  K,
  R,
  book,
  clamp,
  ease,
} from "./ink";
export function question(t: number) {
  const u = t - 7,
    d = ease(u * 4);
  return (
    <>
      {l("M84 442Q460 439 893 441", K, 3)}
      {actor(
        280 - 64 * ease(u * 3) + 67 * ease((u - 0.23) * 3),
        438 - 59 * Math.sin(Math.PI * clamp((u - 0.24) * 2.3)),
        t,
        u < 0.24 ? "walk" : u < 0.69 ? "shock" : "shrug",
        false,
        1,
        -1,
        17 * Math.sin(Math.PI * clamp((u - 0.24) * 2.3)),
      )}
      {note(112, -200 + 631 * d, "?", 224, K, -9, true)}
      {d === 1 && l("M54 420l-20 -16 M52 435l-24 -2 M155 427l23 -13")}
      {actor(
        1030 - 352 * ease(u * 1.6),
        440,
        t,
        u < 0.6 ? "run" : u < 1.9 ? "point" : "read",
        true,
        1,
        -1,
      )}
      {u > 0.4 && (
        <>
          {l(
            "M588 151C236 178 218 44 523 39S865 141 670 148L655 187Z",
            K,
            3,
            W,
          )}
          {note(544, 110, "How long was it in there?", 38, K, -2, true)}
        </>
      )}
      {u > 1.36 && book(576, 337, u < 1.77 ? 1 : u < 1.94 ? 2.2 : 4.1, -6)}
      {u > 1.95 && note(560, 475, "VOL. 1", 25, K, -5, true)}
    </>
  );
}
export function rail(t: number) {
  const u = t - 11.7,
    offset = 655 * u - 1950;
  if (t >= 12.8 && t < 14.2) return loop(t);
  if (t >= 14.2 && t < 15.4)
    return (
      <>
        {l("M54 426Q414 423 888 426")}
        {actor(225, 424, t, t < 14.86 ? "read" : "front", true, 1.23)}
        {l("M86 97h226M86 55h226", A, 1.8)}
        {note(201, 85, "SUSPECT  #42", 25, K, 0, true)}
        {bug(535, 423, t, 3.1, "sign")}
        {t > 14.47 && (
          <g transform={tr(515, 356 - 81 * (1 - ease((t - 14.48) * 5)), 1, 4)}>
            {l(
              "M-67 -16H67L63 -4Q53 32 14 16L4 -6H-6L-15 14Q-57 32 -63 -6Z",
              K,
              4,
              K,
            )}
            {l("M-49 6l12 -13M-40 7l12 -13M25 7l11 -13M34 7l11 -13", W, 3)}
          </g>
        )}
        {note(214, 487, "Exhibit B", 28, B)}
      </>
    );
  return (
    <>
      {note(
        480,
        72,
        "Run the June regression test on earlier revisions.",
        36,
        K,
        -1,
        true,
      )}
      <g transform={tr(offset, 0)}>
        {l("M-800 401Q700 397 3500 400M-800 413L3500 412", K, 4)}
        {Array.from({ length: 87 }, (_, i) => (
          <g key={i} transform={tr(i * 42 - 700, 399)}>
            {l("M0 -3l-6 21", K, 5)}
          </g>
        ))}
        {l(
          "M-200 398C-110 396 -112 282 -6 282L263 282C348 282 344 400 426 400M784 401Q851 402 892 324T1026 245H1280Q1388 245 1450 396",
          B,
          4,
        )}
        {[0, 203, 974, 1160, 1295].map((x, i) => (
          <g key={i}>{dot(x, i < 2 ? 282 : i === 2 ? 256 : 245, 10, B)}</g>
        ))}
        {["January", "February", "March", "April", "May", "June"].map(
          (month, i) => (
            <g key={i} transform={tr(410 * i, 400)}>
              {dot(0, 0, 15, B)}
              {dot(0, 0, 8, W)}
              {note(0, 65, month, 35, B, 0, true)}
              {i === 4 && bug(0, -8, t, 1.6, "moustache", 1)}
              {i === 3 && (
                <>
                  {bug(0, -183, t, 1.4)}
                  {l("M-64 -204h40l16 12h68l-8 55h-108Z", K, 3, W)}
                  {note(0, -153, "src/", 26)}
                </>
              )}
              {i === 1 && bug(8, -36, t, 1.38, "sign", 1)}
            </g>
          ),
        )}
      </g>
      <g transform={tr(599 - 57 * u, 0)}>
        {actor(0, 368, t, "carry", true, 0.81, -1)}
        {cartridge(-83, 265, 0.74, -11)}
        {l("M-108 300L91 302 72 361 -87 360Z", K, 5, W)}
        {note(-5, 345, "git log", 33, K, -1, true)}
        {wheel(-64, 378, -600 * u, 0.45)}
        {wheel(52, 378, -600 * u, 0.45)}
        {l("M99 321l75 -2 M93 336h49 M105 351h23", A, 3)}
      </g>
    </>
  );
}
export function outcomes(t: number) {
  const u = t - 15.4;
  return (
    <>
      {note(480, 76, "Which revisions show the same failure?", 40, K, -1, true)}
      {actor(
        120,
        402,
        t,
        u < 0.65 ? "pull" : "read",
        true,
        0.83,
        1,
        0,
        ease(u * 2),
      )}
      {[0, 1, 2, 3].map((i) => {
        const d = u - i * 0.45,
          active = d > 0.26,
          x = 278 + i * 180;
        return (
          <g
            key={i}
            transform={tr(
              x,
              292,
              1,
              i === 1 && d > 0.26 && d < 0.55 ? Math.sin(d * 61) * 6 : 0,
            )}
          >
            {d > 0 &&
              i !== 3 &&
              !(active && i === 1) &&
              cartridge(
                i === 2 ? 160 * ease((d - 0.27) * 2) : 0,
                -146 +
                  ease(d * 4) * 86 -
                  (i === 2 ? 550 * ease((d - 0.27) * 1.9) : 0),
                0.8,
                i === 2 ? 670 * ease((d - 0.27) * 1.9) : 0,
              )}
            {l("M-71 -71L69 -73 72 69 -68 70Z", K, 3, W)}
            {l("M-44 -62h88", K, 6)}
            {active &&
              [
                tick(0, 0, d * 3),
                eject(d),
                note(0, 26, "?", 83, K, Math.sin(11 * d) * 20),
                null,
              ][i]}
            {active &&
              note(
                0,
                117,
                ["PASS", "FAIL", "INCOMPATIBLE", "UNTESTED"][i],
                i === 2 ? 20 : 27,
                [G, R, K, A][i],
                0,
                true,
              )}
            {active && i === 1 && note(0, 146, "signature match", 21, R)}
          </g>
        );
      })}
      {note(
        480,
        502,
        "An infrastructure error proves nothing about the bug.",
        25,
        A,
      )}
    </>
  );
}
export function finding(t: number) {
  const u = t - 18.3,
    p = ease(u * 1.5),
    n = Math.round(156 * p);
  return (
    <>
      {note(480, 52, "Synthetic case #42  /  expired token accepted", 29, B)}
      {note(480, 162, n + " DAYS", 96, K, -2, true)}
      {note(480, 205, "before the first documented report", 32)}
      {actor(113, 249, t, u < 0.65 ? "read" : "shock", true, 0.72)}
      {actor(
        791 - 33 * ease((u - 0.7) * 2),
        246,
        t,
        u < 0.7 ? "shrug" : "shock",
        false,
        0.61,
        -1,
        86 * ease((u - 0.7) * 2),
        Math.sin(23 * u),
      )}
      {u > 1.14 && (
        <g transform={tr(879, 181)}>
          <ellipse
            rx="51"
            ry="12"
            fill="none"
            stroke={A}
            strokeWidth="2"
            transform="rotate(-9)"
          />
          {[0, 1, 2].map((i) => {
            const q = u * 9 + i * 2.09;
            return (
              <g
                key={i}
                transform={tr(
                  52 * Math.cos(q),
                  11 * Math.sin(q) - 8 * Math.cos(q),
                  1,
                  126 * u,
                )}
              >
                {l("M0 -11L3 -3 12 0 4 3 0 11 -3 3 -11 0 -3 -3Z", K, 2, W)}
              </g>
            );
          })}
        </g>
      )}
      {l("M64 328Q500 324 893 327", K, 3)}
      {l("M287 292L" + (287 + 361 * p) + " 292", B, 18)}
      {Array.from({ length: 31 }, (_, i) =>
        i < 31 * p ? (
          <g key={i}>
            {l("M" + (287 + i * 12) + " 283v" + (i % 5 === 0 ? 15 : 8), W, 2)}
          </g>
        ) : null,
      )}
      {["Jan 10", "Jan 15", "Jun 20", "Jun 25"].map((date, i) => (
        <g key={date} transform={tr([102, 287, 648, 847][i], 327)}>
          {dot(0, 0, 8, B)}
          {note(0, 46, date, 29, B, 0, true)}
          {note(
            0,
            79,
            ["candidate", "first observed match", "report", "fix + test"][i],
            24,
          )}
        </g>
      ))}
      {bug(556 - 70 * u, 322, t, 1.05, "case")}
      {note(
        480,
        482,
        "Hindsight. Could anyone have predicted it? Unknown.",
        29,
        K,
        -1,
        true,
      )}
    </>
  );
}
