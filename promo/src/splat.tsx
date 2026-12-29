import React from "react";
import { tr, line, dot, R, W, clamp } from "./ink";
export function splat(t: number) {
  const u = clamp((t - 5.33) * 2),
    flash = t < 5.45,
    c = flash ? "#820d18" : R;
  return (
    <g transform={tr(608, 308)}>
      {line(
        "M-97 0Q-104 -7 -53 -5L-80 -20Q-45 -6 -11 -9L44 -16L25 -9L99 -7Q115 -3 68 1Q45 1 38 10Q31 18 23 9Q17 3 12 18Q7 25 3 11Q-6 4 -26 8Q-47 13 -48 5Z",
        c,
        2,
        c,
      )}
      {line(
        "M8 12v" + Math.round(29 * u) + " M-41 5v" + Math.round(13 * u),
        c,
        5,
      )}
      {Array.from({ length: 23 }, (_, i) => {
        const sign = i % 2 ? 1 : -1,
          dist = 28 + ((i * 29) % 180),
          h = 40 + ((i * 61) % 190);
        return (
          <g
            key={i}
            transform={tr(
              sign * (46 + dist * Math.sqrt(u)),
              Math.min(-3, -4 * h * u * (1 - u) + (i % 4) * 4) +
                Math.max(0, u - 0.6) * Math.max(0, dist - 97) * 11,
              0.45 + (i % 5) * 0.22,
              sign * (35 + 112 * u),
            )}
          >
            {line("M0 13Q-10 -6 0 -7Q10 -5 0 13", c, 1, c)}
            {dot(6, -14, 2, c)}
          </g>
        );
      })}
      {flash &&
        [0, 28, 55, 84, 111, 138, 166, 191, 212, 236, 264, 304, 330].map(
          (a) => (
            <g key={a} transform={tr(0, 0, 1, a)}>
              {line("M0 -154L-9 -682 13 -681Z", W, 1, W)}
            </g>
          ),
        )}
    </g>
  );
}
