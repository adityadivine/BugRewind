import { duel, ghost } from "./stunts";
import { splat } from "./splat";
import React from "react";
import { actor } from "./cast";
import { line as l, tr, clamp, ease, note, bug, tick, W, K, R, A } from "./ink";
export function laptop(x: number, y: number, u: number) {
  return (
    <g transform={tr(x, y)}>
      {l("M0 0l118 -2 5 -5L9 -6Z", K, 3, W)}
      <g transform={tr(116, -7, 1, -180 + 108 * u)}>
        {l("M0 1l96 -1 1 -7L0 -5Z", K, 3, W)}
      </g>
    </g>
  );
}
export function desk() {
  return (
    <>
      {l("M352 310 Q508 312 710 309 L709 320 Q527 322 353 319 Z", K, 3.5, W)}
      {l(
        "M373 321l-4 119 M386 322L380 440 M680 321l4 119 M692 321l3 118 M282 365l-6 74 M330 366l4 74 M254 287l8 78 80 1 M258 357h80",
        K,
        4,
      )}
    </>
  );
}
export function opening(t: number) {
  if (t >= 3.07 && t < 4.8) return duel(t);
  if (t < 0.23) return null;
  const walk = t < 1.25,
    leave = t > 6.89,
    hit = t >= 5.33,
    hammer = t > 4.83 && t < 5.93;
  const x = walk
    ? -185 + 490 * clamp((t - 0.16) / 1.09)
    : leave
      ? 305 - 320 * (t - 6.89)
      : 305;
  const pose = walk
    ? "carry"
    : leave
      ? "walk"
      : hammer
        ? "hammer"
        : t >= 5.93
          ? "cheer"
          : t > 2.73
            ? "stare"
            : t > 1.76
              ? "type"
              : "sit";
  const lift = hammer
    ? t < 5.1
      ? -44 - 6 * ease((t - 4.83) / 0.27)
      : -50 + 50 * ease((t - 5.1) / 0.23)
    : 0;
  const phase = hammer
    ? ease((t - 5.1) / 0.23)
    : t > 5.93
      ? Math.sin(16 * t)
      : ease((t - 2.73) * 5);
  return (
    <>
      {l("M88 441Q386 438 843 441", K, 2.6, "none", (t - 0.2) * 1.5)}
      {t > 0.43 && note(158, 105, "Tuesday.", 44, K, -7, true)}
      {t > 1.17 && desk()}
      {actor(
        x,
        440 -
          (pose === "cheer" ? 26 * Math.max(0, Math.sin(13 * (t - 5.93))) : 0),
        t,
        pose,
        false,
        1,
        leave ? -1 : 1,
        0,
        phase,
      )}
      {t < 4.83 &&
        laptop(walk ? x + 56 : 365, walk ? 327 : 309, ease((t - 1.37) * 3))}
      {t > 1.8 &&
        t < 2.65 &&
        note(441, 218, "...".slice(0, Math.floor((t - 1.8) * 5) + 1), 42)}
      {t >= 2.33 &&
        !hit &&
        bug(
          514 + 88 * ease((t - 2.33) / 0.5),
          309 - 58 * (1 - ease((t - 2.33) / 0.5)),
          Math.min(t, 2.9),
          1.25,
          "",
          t < 2.83 ? 1 : -1,
        )}
      {t >= 3.83 && t < 4.62 && note(464, 176, "...", 43, A)}
      {hit && l("M564 307q18 -6 31 0t31 -2m-40 0l-10 -7m34 6l11 -9", R, 3)}
      {hammer && (
        <g transform={tr(396, 245, 1, lift)}>
          {l("M-6 -7L216 -10 216 10 -6 7Z", K, 4, W)}
          {l("M145 -65Q214 -69 292 -63L294 61Q213 66 146 63Z", K, 5, W)}
          {l(
            "M158 -63L159 62M280 -63l2 124M153 -45l5 -6M153 -36l6 -7M284 43l7 -7M285 51l6 -7",
            K,
            2,
          )}
          {note(220, 12, "BUG FIX", 30, K, -4, true)}
        </g>
      )}
      {t > 5.14 &&
        t < 5.45 &&
        l(
          "M557 53Q672 90 692 209 M618 44Q683 94 699 148 M721 282l60 -21M716 268l31 -31",
          K,
          3,
        )}
      {hit && splat(t)}
      {t > 5.86 && ghost(t)}
      {t > 5.88 && tick(606, 249, (t - 5.88) * 6)}
      {t > 6.15 && note(615, 144, "Problem solved.", 39, K, -4, true)}
    </>
  );
}
