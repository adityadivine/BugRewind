import React from "react";
import {
  Composition,
  registerRoot,
  useCurrentFrame,
  useVideoConfig,
  AbsoluteFill,
  Audio,
  Img,
  staticFile,
} from "remotion";
import "@fontsource/kalam/latin-700.css";
import "@fontsource/patrick-hand/latin-400.css";
import { opening } from "./open";
import { question, rail, outcomes, finding } from "./chase";
import { machine } from "./machine";
import { paperwork, title } from "./ending";
import { actor } from "./cast";
import { note, bug, K, B, line, R } from "./ink";
function Frame() {
  const f = useCurrentFrame(),
    { fps } = useVideoConfig();
  const t = Math.floor((15 * f) / fps) / 15;
  const demo = t >= 21.8 && t < 24.3;
  return (
    <AbsoluteFill style={{ background: t >= 5.33 && t < 5.45 ? R : "white" }}>
      {fps === 30 && <Audio src={staticFile("score.wav")} />}
      {demo && (
        <Img
          src={staticFile(t < 22.47 ? "matrix.png" : "evidence.png")}
          style={{ width: "100%" }}
        />
      )}
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 960 540"
        style={{ position: "absolute" }}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {t < 7
          ? opening(t)
          : t < 9.4
            ? question(t)
            : t < 11.7
              ? machine(t)
              : t < 15.4
                ? rail(t)
                : t < 18.3
                  ? outcomes(t)
                  : t < 21.8
                    ? finding(t)
                    : demo
                      ? line(
                          t < 23.1
                            ? "M522 193C521 168 606 169 613 190S532 222 522 193"
                            : "M735 286Q814 290 885 284",
                          R,
                          3,
                          "none",
                          t < 23.1 ? (t - 22) * 3 : (t - 23.1) * 3,
                        )
                      : t < 27
                        ? paperwork(t)
                        : title(t)}
      </svg>
    </AbsoluteFill>
  );
}
function Cover() {
  return (
    <AbsoluteFill style={{ background: "white" }}>
      <svg viewBox="0 0 960 540" strokeLinecap="round" strokeLinejoin="round">
        {note(480, 110, "BUGREWIND", 98, K, -2, true)}
        {line("M193 132Q418 116 773 120", K, 5)}
        {actor(214, 475, 0, "shock", true, 1.18)}
        {bug(551, 477, 0, 3.04, "sign")}
        {line("M53 479Q370 473 910 479")}
        {note(352, 416, "156 DAYS?!", 40, B, -12, true)}
      </svg>
    </AbsoluteFill>
  );
}
registerRoot(() => (
  <>
    <Composition
      id="Cover"
      component={Cover}
      width={1920}
      height={1080}
      fps={30}
      durationInFrames={1}
    />
    {[15, 30].map((fps) => (
      <Composition
        key={fps}
        id={fps === 15 ? "Cels" : "Tuesday"}
        component={Frame}
        width={1920}
        height={1080}
        fps={fps}
        durationInFrames={30 * fps}
      />
    ))}
  </>
));
