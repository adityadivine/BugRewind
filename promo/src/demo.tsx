import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import targets from "./targets.json";
import { ease, tr, line as l, K, R, W } from "./ink";

// Camera coordinates are measured in CSS pixels at the recorded viewport.
export function Demo({ t }: { t: number }) {
  const shot = t < 22 ? "landing" : t < 22.87 ? "overview" : "evidence";
  const target = targets[shot];
  const dolly = ease((t - 22.96) / 0.39);
  const [x, y, width] =
    shot === "landing"
      ? [0, 0, 933]
      : shot === "overview"
        ? [217, 293, 1223]
        : [511 + 314 * dolly, 49 + 116 * dolly, 929 - 314 * dolly];
  const s = 960 / width;
  const cx = (target.x + target.width * 0.67 - x) * s,
    cy = (target.y + target.height * 0.58 - y) * s;
  const timeLeft = (shot === "landing" ? 22 : 22.87) - t;
  const arc = ease((timeLeft - 0.15) / 0.56);
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "white" }}>
      <Img
        src={staticFile(shot + ".png")}
        style={{
          position: "absolute",
          width: 2880 * s,
          left: -2 * x * s,
          top: -2 * y * s,
        }}
      />
      <svg
        viewBox="0 0 960 540"
        style={{ position: "absolute", width: "100%" }}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {shot === "evidence" ? (
          <g
            transform={tr(
              (target.x - x) * s,
              (target.y + target.height - y + 2) * s,
              s,
            )}
          >
            {l("M-3 2 Q83 -2 225 0", R, 2.8, "none", (t - 23.32) * 3)}
          </g>
        ) : (
          <g
            transform={tr(
              cx + 167 * arc,
              cy + 60 * arc - 42 * Math.sin(Math.PI * arc),
              1,
              -7,
            )}
          >
            {timeLeft < 0.17 && (
              <circle
                r={26 - 110 * timeLeft}
                fill="none"
                stroke={R}
                strokeWidth={3}
              />
            )}
            {l("M1 0L3 35 11 27 19 43 25 40 17 24 30 23Z", W, 4, K)}
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
}
