import React from "react";
import { line as l, K, A, R, W, tr, dot, note, clamp, ease } from "./ink";
import { puff } from "./stunts";

function key(x: number, y: number, label: string, s = 1) {
  return (
    <g transform={tr(x, y, s)}>
      {l(
        "M-123 78L-127 33 -95 -37 Q-88 -49 -72 -50L91 -53Q106 -52 110 -37L129 28 128 74Q123 89 110 87L-111 91Q-124 92 -123 78Z",
        K,
        6,
        W,
      )}
      {l(
        "M-94 -28L-109 20Q-115 38 -93 39L98 36Q116 35 112 21L100 -28 M-112 44l-9 29 M116 39l6 32",
        K,
        3,
      )}
      {l(
        "M-92 74l15 -23M-79 74l14 -22M-67 74l13 -22M77 69l14 -21M89 69l13 -21",
        A,
        2.3,
      )}
      {note(0, 21, label, 64, K, -2, true)}
    </g>
  );
}

function finger(y: number) {
  return (
    <g transform={tr(255, y, 1, 13)}>
      {l(
        "M-71 -450L-73 -168Q-88 -154 -81 -115L-74 -65C-67 25 54 20 65 -52L79 -154Q83 -175 74 -192L73 -470",
        K,
        7,
        W,
      )}
      {l(
        "M-51 -107Q-46 -122 5 -120Q55 -121 47 -102L39 -49Q35 -29 -3 -32Q-40 -28 -46 -50Z",
        K,
        4,
      )}
      {l("M-54 -167q36 13 91 -1M-44 -151q25 9 42 3M-32 -93l-2 31", A, 3)}
    </g>
  );
}
export function escape(t: number) {
  const slam = ease((t - 0.23) * 5),
    release = ease((t - 0.62) * 2.7);
  const dip = slam * (1 - release);
  const exit = clamp((t - 0.18) / 0.64);
  const scuttle = ease((t - 0.81) / 0.55);
  const jump = ease((t - 1.35) / 0.65);
  const x = 268 + 247 * exit + 175 * scuttle - 213 * jump;
  const y =
    391 - 122 * exit * (1 - exit) * 4 + 61 * exit - 20 * scuttle + 21 * jump;
  const s = 1 + 0.14 * scuttle + 2.12 * jump;
  const press = 145 * ease((t - 0.22) * 4.65) + 20 * dip;
  const leg = Math.floor(t * 15) % 4;
  return (
    <>
      {l("M-18 400Q490 385 992 396L1000 552 -15 552Z", K, 6, W)}
      {l("M-12 491L979 478 M-2 502L989 490", K, 3)}
      {key(-55, 340, "~")}
      {key(612, 348, "F1", 0.84)}
      {key(866, 347, "F2", 0.84)}
      {l("M79 429L132 359L390 353 464 420Z", K, 5, K)}
      {l("M121 416L151 375 375 371 420 413", A, 4)}
      {t < 1.47 && (
        <g transform={tr(700, 147, 1, -6)}>
          {note(0, 16, "156", 180, K, 0, true)}
          {note(0, 115, "DAYS?!", 103, K, 0, true)}
          {l("M-156 132Q-15 112 147 135", R, 7, "none", t * 4)}
        </g>
      )}
      {key(267, 151 + press, "ESC", 1.35)}
      {finger(-20 + 260 * slam - 395 * release)}
      {t > 0.38 && t < 0.7 && (
        <>
          {l(
            "M80 261L21 221M102 221L61 151M426 183L464 101M447 211l55 -33",
            K,
            7,
          )}
          {puff(100 - 170 * (t - 0.4), 368, 3.7 * (t - 0.38), 1.45)}
          {puff(391 + 180 * (t - 0.4), 361, 3.7 * (t - 0.38), 1.13)}
        </>
      )}
      {t > 0.52 &&
        t < 1.4 &&
        l("M" + (x - 213) + " " + (y - 74) + "l93 -6m-54 37l71 -6", K, 5)}
      <g
        transform={tr(
          x,
          y,
          s,
          -21 * Math.sin(Math.PI * exit) + 9 * Math.sin(jump * Math.PI),
        )}
      >
        {[1, -1].map((j) => (
          <g key={j} transform={"scale(" + j + " 1)"}>
            {[-1, 0, 1].map((k, i) => {
              const step = [-14, 4, 15, 0][(leg + i) % 4];
              const knee = 56 + 24 * k + step * 0.3,
                foot = 68 + 28 * k + step;
              const rise =
                (i === 2 ? 45 : 0) * (1 - ease(t * 4)) + jump * (67 - 39 * i);
              return (
                <g key={k}>
                  {l(
                    "M" +
                      (27 + k * 13) +
                      " -36L" +
                      knee +
                      " " +
                      (-29 - rise) +
                      "L" +
                      foot +
                      " " +
                      -rise +
                      "l11 -3",
                    R,
                    6,
                  )}
                </g>
              );
            })}
          </g>
        ))}
        <g
          transform={
            "scale(" +
            (1 + 0.12 * Math.sin(Math.PI * jump)) +
            " " +
            (1 - 0.25 * Math.sin(Math.PI * scuttle)) +
            ")"
          }
        >
          {l("M-27 -68Q-42 -128 -66 -116 M18 -74Q34 -133 61 -115", R, 5)}
          {dot(-66, -116, 7, R)}
          {dot(61, -115, 7, R)}
          {l(
            "M-69 -41 C-67 -115 58 -119 70 -48Q83 -6 7 -11Q-72 -5 -69 -41",
            R,
            4,
            R,
          )}
          {[-24, 23].map((dx, i) => (
            <g key={i}>
              {dot(dx, -57, 23, W)}
              {dot(
                dx + (t < 0.22 ? -4 : t < 1.25 ? 9 : 0),
                -57 - (t < 0.24 ? 10 : 0),
                10,
              )}
              {dot(
                dx + (t < 0.22 ? -7 : t < 1.25 ? 6 : -3),
                -61 - (t < 0.24 ? 10 : 0),
                3,
                W,
              )}
            </g>
          ))}
          {t < 1.34
            ? l("M-11 -21q11 -19 21 0Z", K, 2, K)
            : l("M-20 -29q15 26 39 1q-21 8 -39 -1Z", K, 2, W)}
        </g>
      </g>
    </>
  );
}
