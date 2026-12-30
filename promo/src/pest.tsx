import React from "react";
import { B, K, R, W, bug, clamp, ease, line, note, tr } from "./ink";

const pi = Math.PI;
const arc = (p: number) => 4 * p * (1 - p);
const pulse = (f: number) => Math.sin(f * 1.7);
function sweat(f: number) {
  return (
    <>
      {[0, 1, 2].map((i) => {
        const u = ((f + 4 * i) % 12) / 12;
        return (
          <g
            key={i}
            opacity={1 - u}
            transform={tr(
              32 + 22 * u,
              -28 - 9 * i - 14 * arc(u) + 20 * u,
              1 - u * 0.3,
              35 + 24 * i,
            )}
          >
            {line("M0 0Q-7 10 0 10Q7 10 0 0", W, 1.4, "#4B9EDD")}
          </g>
        );
      })}
    </>
  );
}
function streaks(n: number) {
  return line(`M36 -13h${n}M43 -6h${n * 0.55}M46 -22h${n * 0.67}`, K, 1.9);
}
function alarm() {
  return (
    <>
      {line("M-25 -44l-7 -11M-13 -47l-2 -14M0 -45l6 -13", R, 3)}
      {line("M-10 -9Q-7 -16 -3 -9Q-5 -4 -10 -9", K, 1.4, K)}
    </>
  );
}
function glove(x: number, y: number) {
  return (
    <g transform={tr(x, y)}>
      {line(
        "M-7 -6Q-8 -14 1 -11Q8 -11 8 -4L10 4Q7 12 -4 9Q-12 8 -10 -2Z",
        K,
        2.4,
        W,
      )}
      {line("M-8 -4l7 -1M-8 1l8 -1", K, 1.8)}
    </g>
  );
}

// The knot and the insect share the pointer's coordinates, including its arc.
export function tug(frame: number, x: number, y: number) {
  const overview = frame >= 48,
    f = overview ? frame - 48 : frame;
  const run = ease(f / 12),
    snap = overview ? clamp((f - 31) / 7) : 0;
  const bx = overview
    ? x + 129 + 60 * arc(clamp(f / 33)) - 225 * snap
    : 1018 - 291 * run - 70 * ease((f - 25) / 17);
  const by = overview
    ? y + 56 - 39 * Math.sin(f * 0.21) - 132 * arc(snap)
    : 469 - 33 * arc(run) - 12 * ease((f - 23) / 18) + pulse(f) * 3;
  const strain = overview || f >= 12;
  const handX = bx - 52,
    handY = by - 27,
    knotX = x + 24,
    knotY = y + 33;
  const cord = `M${knotX} ${knotY} Q${(knotX + handX) / 2} ${(knotY + handY) / 2 + (overview ? 4 : 38 * (1 - ease((f - 12) / 13)))} ${handX} ${handY}`;
  return (
    <>
      {strain && snap === 0 && (
        <>
          {line(cord, W, 7)}
          {line(cord, K, 3.2)}
          {line(`M${knotX - 7} ${knotY + 4}l14 -8`, R, 5)}
          {line(`M${handX} ${handY}l36 -6m-36 6l25 11`, R, 5)}
          {glove(handX, handY)}
        </>
      )}
      <g
        transform={tr(
          bx,
          by,
          1.95,
          (overview ? -18 : 8) + pulse(f) * 3 - 325 * snap,
        )}
      >
        {bug(0, 0, f / 15, 1, "", -1)}
        {strain ? sweat(f) : streaks(20)}
        {snap > 0 && alarm()}
        {!overview &&
          f >= 19 &&
          f < 43 &&
          line("M-31 3h-12M-16 5h-27M8 4h9", K, 1.6)}
      </g>
    </>
  );
}

// A planted sign comes loose as the red pencil reaches the assertion.
export function cover(frame: number, x: number, y: number, w: number) {
  const f = frame - 86,
    fly = clamp((f - 20) / 17),
    drop = clamp(f / 8);
  const approach = ease(f / 7);
  const size = clamp(w / 350);
  const bx = x + w + 28 + 48 * size - 21 * fly;
  const by = y + 11 - 150 * (1 - drop) ** 2 - 59 * arc(fly) - 38 * fly;
  const lean = (1 - approach) * 17 + Math.sin(f * 0.72) * 2;
  return (
    <>
      <g transform={tr(bx, by, 0.58 + 1.17 * size, lean)}>
        {bug(0, 0, f / 20, 1, "", -1)}
        {fly > 0 && (
          <>
            {alarm()}
            {sweat(f)}
          </>
        )}
      </g>
      {fly < 1 && (
        <g
          transform={tr(
            x + w / 2 - 530 * fly,
            y - 18 - 490 * fly * fly - 80 * arc(fly) - 180 * (1 - drop) ** 2,
            1,
            lean * 0.48 - 151 * fly,
          )}
        >
          {line(`M${w * 0.5} 2h51`, K, 6)}
          {line(
            `M${-w * 0.5 - 9} -28l${w + 22} -5l-4 62l-${w + 17} -2Z`,
            K,
            4,
            W,
          )}
          {note(0, 12, "MOVE ALONG.", Math.min(37, w * 0.119), K, -1, true)}
          {glove(w * 0.5 + 23, 1)}
        </g>
      )}
    </>
  );
}

function coffee(f: number) {
  const sip = ease((f - 26) / 10),
    shock = f >= 41,
    jump = clamp((f - 41) / 23);
  const x = 741 + 57 * ease((f - 41) / 6),
    y = 205 - 53 * arc(jump) + 4 * pulse(f) * Number(shock);
  return (
    <>
      <g transform={tr(x, y, 2.15, shock ? 8 * pulse(f) * arc(jump) : 0)}>
        {bug(0, 0, f / 30, 1, "", -1, shock ? undefined : ease((f - 4) / 8))}
        {shock && (
          <>
            {sweat(f)}
            {alarm()}
          </>
        )}
        {!shock && f > 9 && (
          <g transform={tr(0, -55, ease((f - 9) / 5))}>
            {line(
              "M-34 -18Q-62 -10 -39 6L-14 8L-17 15L-4 8Q56 13 44 -9Q44 -21 -34 -18Z",
              K,
              1.6,
              W,
            )}
            {note(0, 1, "Phew.", 17, K, -3, true)}
          </g>
        )}
      </g>
      {!shock && (
        <>
          {line(`M699 186L${678 + 14 * sip} ${195 - 7 * sip}`, R, 6)}
          {line(
            `M${653 + 12 * sip} ${174 - 11 * sip}l8 -22L${680 + 50 * sip} ${155 + 27 * sip}`,
            K,
            4,
          )}
        </>
      )}
      {jump < 1 && (
        <>
          {shock && (
            <g
              transform={tr(
                x + 160 * jump,
                y - 47 - 170 * arc(jump) + 260 * jump * jump,
                2.1,
                525 * jump,
              )}
            >
              {line("M-20 -5L20 -5L18 -1L14 5L5 5L0 -2L-5 5L-16 5Z", K, 2, K)}
              {line("M-13 2l4 -4M9 2l4 -4", W, 1.3)}
            </g>
          )}
          <g
            transform={tr(
              651 + 14 * sip - 237 * jump,
              199 - 11 * sip - 70 * arc(jump) + 395 * jump * jump,
              1.04,
              -9 * sip - 435 * jump,
            )}
          >
            {line("M15 -15C39 -22 33 7 12 4", K, 4, W)}
            {line("M-20 -24Q-17 26 14 13L20 -24Z", K, 3, W)}
            {line("M-19 -24Q1 -30 20 -24Q0 -18 -19 -24", K, 2, "#7E4530")}
            {line("M-10 -9H9", B, 4)}
          </g>
        </>
      )}
      {shock &&
        Array.from({ length: 15 }, (_, i) => {
          const p = clamp((f - 41 - (i % 4)) / 14),
            dx = -(143 + 26 * (i % 6)) * p;
          const dy = ((i % 5) - 2) * p * 34 + 51 * p * p;
          return (
            p > 0 &&
            p < 1 && (
              <g
                key={i}
                transform={tr(
                  x - 24 + dx,
                  y - 21 + dy,
                  1 - p * 0.55,
                  (Math.atan2(dy, dx) * 180) / pi,
                )}
              >
                {line("M-14 0L0 0", "#955528", 3 + (i % 4))}
              </g>
            )
          );
        })}
    </>
  );
}

export function chase(f: number) {
  if (f < 44) {
    // Skid down the page, then chase the arrow from one date to the next.
    const land = clamp(f / 17),
      run = clamp((f - 16) / 29);
    return (
      <g
        transform={tr(
          1005 - 441 * land - 343 * run,
          213 - 128 * arc(land) + 147 * ease(run) + pulse(f) * 5,
          1.72,
          -360 * land - 8,
        )}
      >
        {bug(0, 0, f / 13, 1, "", -1)}
        {streaks(28)}
        {sweat(f)}
      </g>
    );
  }
  if (f < 87) {
    const u = f - 44,
      leap = clamp(u / 18),
      flee = clamp((u - 34) / 9);
    return (
      <g
        transform={tr(
          219 + 415 * leap + 440 * flee * flee,
          356 - 178 * arc(leap) - 31 * leap - 82 * arc(flee),
          1.94,
          15 * arc(leap) + 5 * pulse(f),
        )}
      >
        {bug(0, 0, f / 13, 1, "", flee > 0 ? 1 : -1)}
        {u > 14 && (
          <>
            {sweat(f)}
            {alarm()}
          </>
        )}
        {u > 19 && u < 36 && (
          <g transform={tr(44, -40, ease((u - 19) / 4), 6)}>
            {line("M-30 -18H27Q43 -9 31 9H-31L-41 13L-34 3Z", K, 1.8, W)}
            {note(0, 2, "156?!", 18, K, 0, true)}
          </g>
        )}
      </g>
    );
  }
  if (f < 120) {
    const u = clamp((f - 87) / 32);
    return (
      <g
        transform={tr(
          1015 - 700 * u,
          320 - 69 * arc(u) + 5 * pulse(f),
          1.8,
          -9,
        )}
      >
        {bug(0, 0, f / 12, 1, "case", -1)}
        {sweat(f)}
      </g>
    );
  }
  if (f < 206) return coffee(f - 120);
  if (f < 266) {
    // Unplugging the internet doesn't stop local AI.
    const unplug = ease((f - 215) / 7),
      realize = ease((f - 234) / 6);
    const bx = 805 - 158 * unplug + 3 * pulse(f) * realize,
      by = 253 - 47 * arc(unplug);
    return (
      <g>
        {line("M983 246Q943 244 927 224", K, 7)}
        {line("M936 210H891V238H936Z", K, 3, W)}
        {line(`M${bx + 61} ${by - 29}q-81 52 -184 -4`, K, 5)}
        <g transform={tr(bx, by, 1.9, 14 * arc(unplug))}>
          {bug(0, 0, f / 15, 1, "", realize > 0 ? -1 : 1)}
          {realize > 0 && (
            <>
              {sweat(f)}
              {alarm()}
            </>
          )}
        </g>
        <g transform={tr(bx + 87, by - 29, 1, -unplug * 14)}>
          {line("M-31 0H-56", R, 6)}
          {line("M0 -6H16M0 6H16", K, 4)}
          {line("M0 -16H-23Q-44 1 -22 16H0Z", K, 3, W)}
          {glove(-34, 0)}
        </g>
        {unplug > 0 &&
          unplug < 1 &&
          line("M875 206l-10 -23M886 202l5 -18M874 242l-17 17", "#E59713", 5)}
      </g>
    );
  }
  return null;
}

export function lastStand(f: number, px: number, py: number) {
  const snap = clamp((f - 27) / 6),
    drag = ease((f - 13) / 16);
  const x = 1045 - 151 * drag + 291 * snap * snap + 6 * pulse(f),
    y = 531 - 102 * arc(snap);
  const rope = `M${px + 20} ${py + 31}Q${(px + x) / 2} ${(py + y) / 2 + 51 * (1 - drag)} ${x - 56} ${y - 35}`;
  return (
    <>
      {snap === 0 && (
        <>
          {line(rope, W, 8)}
          {line(rope, K, 3.6)}
          {line(`M${px + 14} ${py + 36}l13 -9`, R, 5)}
          {line(`M${x - 54} ${y - 35}l32 13m-32 -13l28 -3`, R, 6)}
          {glove(x - 55, y - 35)}
        </>
      )}
      <g transform={tr(x, y, 2.07, 9 + pulse(f) * 4 + 245 * snap)}>
        {bug(0, 0, f / 12, 1, "", -1)}
        {sweat(f)}
        {f > 21 && alarm()}
        {f < 26 && (
          <g transform={tr(-91, 12, ease(f / 4), -7)}>
            {note(0, 1, "WAIT!", 21, K, 0, true)}
          </g>
        )}
      </g>
    </>
  );
}
