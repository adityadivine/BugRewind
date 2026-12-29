import React from "react";
export const K = "#171717",
  R = "#D00824",
  B = "#3466A8",
  G = "#36834D",
  A = "#737373",
  W = "white";
export const clamp = (x: number) => Math.min(1, Math.max(0, x)),
  ease = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
export const tr = (x: number, y: number, s = 1, a = 0) =>
  "translate(" + x + " " + y + ") rotate(" + a + ") scale(" + s + ")";
export function line(d: string, c = K, w = 3.6, fill = "none", progress = 1) {
  return (
    <path
      d={d}
      stroke={c}
      strokeWidth={w}
      fill={fill}
      pathLength={1}
      strokeDasharray={progress >= 1 ? undefined : clamp(progress) + " 2"}
      opacity={progress <= 0 ? 0 : 1}
    />
  );
}
export function dot(x: number, y: number, r: number, c = K) {
  return <circle cx={x} cy={y} r={r} fill={c} />;
}
export function note(
  x: number,
  y: number,
  text: string,
  size = 34,
  c = K,
  a = 0,
  bold = false,
) {
  return (
    <text
      transform={tr(x, y, 1, a)}
      fontFamily={bold ? "Kalam" : "Patrick Hand"}
      fontWeight={bold ? 700 : 400}
      fill={c}
      stroke="none"
      fontSize={size}
      textAnchor="middle"
    >
      {text}
    </text>
  );
}
export function tick(x: number, y: number, t: number) {
  return (
    <g transform={tr(x, y)}>
      {line("M-24 2 Q-16 9 -9 23 Q9 -9 34 -29", G, 8, "none", t)}
    </g>
  );
}
export function bug(
  x: number,
  y: number,
  t: number,
  s = 1,
  guise = "",
  look = -1,
  shadesDrop?: number,
) {
  const k = Math.floor(t * 12),
    b = [0, 1, 0, -1][Math.abs(k) % 4];
  return (
    <g transform={tr(x, y, s)}>
      {[-13, -3, 8].map((a, i) => (
        <g key={a}>
          {[-1, 1].map((j) => {
            let n = [-5, 0, 5, 1][Math.abs(k + i + (j + 1)) % 4];
            return (
              <g key={j}>
                {line(
                  "M" +
                    a +
                    " -11 q" +
                    (j * 11 + n) +
                    " -6 " +
                    (j * 15 + n) +
                    " 10",
                  R,
                  2.5,
                )}
              </g>
            );
          })}
        </g>
      ))}
      <g transform={tr(0, b)}>
        {line("M-11 -21 Q-19 -44 -28 -38 M1 -20 Q5 -43 15 -37", R, 2.5)}
        {dot(-28, -38, 2.5, R)}
        {dot(15, -37, 2.5, R)}
        {line(
          "M-21 -13 C-22 -35 16 -37 21 -15 Q23 -4 4 -5 Q-20 -3 -21 -13",
          R,
          2,
          R,
        )}
        {[-12, 2].map((a) => (
          <g key={a}>
            {dot(a, -21, 6.7, W)}
            {dot(a + look * 2, -21, 2.6)}
          </g>
        ))}
        {/* The bridge follows the midpoint of the eyes in head coordinates. */}
        {shadesDrop !== undefined && (
          <g transform={tr(-5, -21 - 26 * (1 - shadesDrop), 1, 2)}>
            {line(
              "M-20 -5 L20 -5 L18 -1 Q15 10 4 5 L1 -2 H-1 L-4 5 Q-16 10 -18 -1Z",
              K,
              1.5,
              K,
            )}
            {line("M-15 2l4 -4M-12 3l4 -4M7 2l4 -4M10 3l4 -4", W, 1)}
          </g>
        )}
        {guise === "moustache" &&
          line(
            "M-6 -13 Q-17 -17 -25 -8 L-31 -11 Q-24 2 -6 -7 Q12 2 20 -11 L13 -8 Q4 -17 -6 -13",
            K,
            2,
            K,
          )}
        {guise === "case" && (
          <g transform={tr(33, -1)}>
            {line(
              "M-14 -9L-26 -15 M-6 -17v-6h11v5 M-14 0l-1 -17 30 -1 1 18Z",
              K,
              2,
              W,
            )}
            {line("M-8 -16v15 M9 -17v15", K, 2)}
          </g>
        )}
        {guise === "sign" && (
          <>
            {line("M15 -14L27 -53 M-53 -88l174 -6 2 39 -176 4Z", K, 2.5, W)}
            {note(35, -65, "Definitely not a bug.", 20, K, -2)}
          </>
        )}
      </g>
    </g>
  );
}
export function book(x: number, y: number, s = 1, a = -8) {
  return (
    <g transform={tr(x, y, s, a)}>
      {line(
        "M-22 -23L-1 -18 Q9 -24 24 -22 L23 18 Q11 16 0 22 L-22 17Z",
        K,
        3,
        W,
      )}
      {line(
        "M0 -17L0 20 M-17 -11l11 3 M-17 -4l10 3 M6 -9l11 -3 M6 -3l11 -3",
        K,
        2,
      )}
    </g>
  );
}
