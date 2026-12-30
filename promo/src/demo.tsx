import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import targets from "./targets.json";
import { tug, chase, cover, lastStand } from "./pest";
import { ease, tr, line as l, K, R, W, G, B } from "./ink";

// Camera coordinates are measured in CSS pixels at the recorded viewport.
export function Demo({ t, frame }: { t: number; frame: number }) {
  const shot = t < 22 ? "landing" : t < 22.87 ? "overview" : "evidence";
  const target = targets[shot];
  const dolly = ease((frame - 96) / 16);
  const [x, top, width] =
    shot === "landing"
      ? [0, 0, 933]
      : shot === "overview"
        ? [192, 56, 1248]
        : [190 + 635 * dolly, target.y - 573 + 345 * dolly, 1250 - 635 * dolly];
  // Follow the inspector when the guidance above the matrix changes height.
  const y = Math.max(0, Math.min(top, 810 - (width * 9) / 16));
  const s = 960 / width;
  const cx = (target.x + target.width * 0.67 - x) * s,
    cy = (target.y + target.height * 0.58 - y) * s;
  const timeLeft = (shot === "landing" ? 22 : 22.87) - t;
  const arc = ease((timeLeft - 0.15) / 0.56);
  const px = cx + 167 * arc,
    py = cy + 60 * arc - 42 * Math.sin(Math.PI * arc);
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
          <>
            {cover(
              frame,
              (target.x - x) * s,
              (target.y + target.height - y + 2) * s,
              225 * s,
            )}
            <g
              transform={tr(
                (target.x - x) * s,
                (target.y + target.height - y + 2) * s,
                s,
              )}
            >
              {l("M-3 2 Q83 -2 225 0", R, 2.8, "none", (t - 23.32) * 3)}
            </g>
          </>
        ) : (
          <>
            <g transform={tr(px, py, 1, -7)}>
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
            {tug(frame, px, py)}
          </>
        )}
      </svg>
    </AbsoluteFill>
  );
}

// Keep the annotations in the page's CSS coordinate system as the camera moves.
export function Investigation({ frame: f }: { frame: number }) {
  const shot =
    f < 44
      ? "lifecycle"
      : f < 87
        ? "debt"
        : f < 120
          ? "assistant"
          : f < 161
            ? "early"
            : f < 206
              ? "citation"
              : f < 266
                ? "model"
                : "reports";
  const enter = ease((f - 220) / 14);
  const focus = ease((f - 4) / 11);
  const observed = targets.lifecycle.y + targets.lifecycle.height / 2;
  const reported = targets.reported.y + targets.reported.height / 2;
  const exportButton = targets.reports;
  const [x, y, w] = {
    lifecycle: [222, 54 + (observed - 310) * focus, 1158 - 284 * focus],
    debt: [226, 54, 880],
    assistant: [217, 49, 838],
    early: [221, 230, 1045],
    citation: [221, 230, 1045],
    model: [234, 282 + 155 * enter, 846 - 300 * enter],
    reports: [219, 54, 946],
  }[shot];
  const s = 960 / w;
  function ring(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    at: number,
    color = R,
  ) {
    return (
      <g transform={tr(cx, cy, 1, -3)}>
        {l(
          "M" +
            -rx * 0.42 +
            " " +
            -ry +
            " C" +
            -rx * 1.23 +
            " " +
            -ry +
            " " +
            -rx * 1.26 +
            " " +
            ry +
            " 0 " +
            ry +
            " C" +
            rx * 1.33 +
            " " +
            ry +
            " " +
            rx * 1.36 +
            " " +
            -ry * 1.38 +
            " " +
            -rx * 0.61 +
            " " +
            -ry * 0.85,
          color,
          3.1,
          "none",
          ease((f - at) / 9),
        )}
      </g>
    );
  }
  function pointer(tx: number, ty: number, hit: number) {
    const left = hit - f;
    const arc = ease((left - 2) / 18);
    const px = tx + 150 * arc,
      py = ty + 65 * arc - 52 * Math.sin(Math.PI * arc);
    return (
      <>
        <g transform={tr(px, py, 0.88, -7)}>
          {Math.abs(left) < 5 && (
            <circle
              r={26 - 3 * left}
              stroke={R}
              fill="none"
              strokeWidth={3}
              opacity={ease((left + 5) / 4)}
            />
          )}
          {l("M1 0L3 35 11 27 19 43 25 40 17 24 30 23Z", W, 4, K)}
        </g>
        {shot === "reports" && lastStand(f - 266, px, py)}
      </>
    );
  }
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: W }}>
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
        <g transform={tr(-x * s, -y * s, s)}>
          {shot === "lifecycle" && (
            <>
              {ring(300, observed, 46, 17, 7, B)}
              {ring(300, reported, 46, 17, 20)}
              {l(
                `M251 ${observed}Q231 ${(observed + reported) / 2} 252 ${reported}l-12 -6m12 6l3 -12`,
                K,
                2.7,
                "none",
                ease((f - 13) / 11),
              )}
            </>
          )}
          {shot === "debt" && (
            <>
              {ring(690, 383, 52, 19, 44)}
              {l("M310 399q118 5 273 -1", R, 3, "none", ease((f - 53) / 12))}
            </>
          )}
          {shot === "assistant" &&
            pointer(targets.assistant.x + 33, targets.assistant.y + 16, 118)}
          {(shot === "early" || shot === "citation") && (
            <>
              {ring(
                810,
                313,
                59,
                19,
                shot === "early" ? 120 : 161,
                shot === "early" ? R : G,
              )}
              {shot === "early" ? (
                l("M275 536q145 2 327 -2", R, 3.5, "none", ease((f - 128) / 11))
              ) : (
                <>
                  {l(
                    "M275 536q71 3 161 -1",
                    G,
                    3.5,
                    "none",
                    ease((f - 168) / 10),
                  )}
                  {l(
                    "M665 611q103 2 251 -1",
                    B,
                    3,
                    "none",
                    ease((f - 177) / 11),
                  )}
                </>
              )}
            </>
          )}
          {shot === "model" && (
            <>
              {ring(553, 495, 81, 16, 234, G)}
              {pointer(443, 684, 258)}
            </>
          )}
          {shot === "reports" && (
            <>
              {pointer(
                exportButton.x + exportButton.width * 0.65,
                exportButton.y + 18,
                294,
              )}
            </>
          )}
        </g>
        {chase(f)}
      </svg>
    </AbsoluteFill>
  );
}
