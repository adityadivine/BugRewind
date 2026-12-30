import { Demo, Investigation } from "./demo";
import React from "react";
import {
  Composition,
  registerRoot,
  useCurrentFrame,
  useVideoConfig,
  AbsoluteFill,
  Audio,
  staticFile,
} from "remotion";
import "@fontsource/kalam/latin-700.css";
import "@fontsource/patrick-hand/latin-400.css";
import { opening } from "./open";
import { question } from "./question";
import { rail, outcomes, finding } from "./chase";
import { machine } from "./machine";
import { paperwork, title } from "./ending";
import { actor } from "./cast";
import { note, bug, K, B, line, R } from "./ink";
function Frame() {
  const f = useCurrentFrame(),
    { fps, id } = useVideoConfig();
  // Insert the investigation between the evidence reveal and the paper gag.
  const extra = f >= 808 && f < 1108;
  if (extra) {
    return (
      <AbsoluteFill>
        {id === "Friday" && <Audio src={staticFile("score.wav")} />}
        <Investigation frame={f - 808} />
      </AbsoluteFill>
    );
  }
  const original = f < 808 ? f : f - 300;
  const cel = Math.floor((15 * original) / fps);
  const t =
    cel < 156
      ? cel / 15
      : cel < 329
        ? (cel - 15) / 15
        : cel < 404
          ? (314 + ((cel - 329) * 51) / 75) / 15
          : (cel - 39) / 15;
  const demo = t >= 20.93 && t < 24.3;
  return (
    <AbsoluteFill style={{ background: t >= 5.33 && t < 5.45 ? R : "white" }}>
      {id === "Friday" && <Audio src={staticFile("score.wav")} />}
      {demo && <Demo t={t} frame={f - 658} />}
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 960 540"
        style={{ position: "absolute" }}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {t < 7
          ? opening(t, f / fps)
          : cel < 156
            ? question(t)
            : t < 11.7
              ? machine(t)
              : t < 15.4
                ? rail(t)
                : t < 18.3
                  ? outcomes(t)
                  : t < 20.93
                    ? finding(t)
                    : demo
                      ? null
                      : t < 27
                        ? paperwork(t)
                        : title(t, original / fps)}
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
    {["Cels", "Friday"].map((id) => (
      <Composition
        key={id}
        id={id}
        component={Frame}
        width={1920}
        height={1080}
        fps={30}
        durationInFrames={44 * 30}
      />
    ))}
  </>
));
