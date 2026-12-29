import { boiler } from "./stunts";
import React from "react";
import { line as l, dot, tr, note, K, R, B, W, clamp, ease } from "./ink";
import { actor } from "./cast";
export function wheel(x: number, y: number, a: number, s = 1) {
  return (
    <g transform={tr(x, y, s, a)}>
      {Array.from({ length: 12 }, (_, i) => (
        <g key={i} transform={tr(0, 0, 1, i * 30)}>
          {l("M-7 -38L-6 -47 6 -47 7 -38", K, 3, W)}
        </g>
      ))}
      {l("M-2 -39C49 -41 54 37 1 39C-51 41 -53 -39 0 -39Z", K, 3, W)}
      {[0, 60, 120].map((i) => (
        <g key={i} transform={tr(0, 0, 1, i)}>
          {l("M0 -33L0 33", K, 5)}
        </g>
      ))}
      {dot(0, 0, 10)}
      {dot(0, 0, 6, W)}
    </g>
  );
}
export function cartridge(x: number, y: number, s = 1, a = 0) {
  return (
    <g transform={tr(x, y, s, a)}>
      {l("M-56 -35L45 -36 57 -24 56 35 -55 34Z", K, 3, W)}
      {l("M-43 -33L-41 8 41 7 42 -35 M-28 33v-14h53v14", B, 3)}
      {note(0, -4, "TEST", 26, B, -2, true)}
    </g>
  );
}
export function machine(t: number) {
  const u = t - 9.4,
    p = ease((u - 1.6) * 3),
    r = 120 * u + 400 * p;
  return (
    <>
      {l(
        "M18 445Q358 441 937 445 M230 443L232 198Q230 167 267 166L686 164Q709 163 708 197L711 442",
        K,
        4,
        W,
        u * 2.7,
      )}
      {l(
        "M231 313C100 285 163 158 303 222S428 97 359 104C315 107 343 155 395 138S557 83 592 182",
        K,
        3,
        "none",
        u * 1.8,
      )}
      {u > 0.22 && (
        <>
          {wheel(298, 259, r)}
          {wheel(379, 234, -r, 0.92)}
          {wheel(358, 305, r, 0.74)}
          {l(
            "M271 356L651 355C693 355 696 416 652 415L270 416C229 416 231 354 271 356Z",
            K,
            4,
            W,
          )}
          {[276, 650].map((x) => (
            <g key={x}>{wheel(x, 385, r, 0.54)}</g>
          ))}
          {Array.from({ length: 11 }, (_, i) => (
            <g key={i} transform={tr(311 + i * 30 - ((r / 3) % 30), 363)}>
              {l("M0 0l-6 13", K, 2)}
            </g>
          ))}
          {note(464, 402, "Git history", 31)}
        </>
      )}
      {u > 0.42 && (
        <>
          {l("M446 203L679 202 680 328 446 330Z", K, 3, W)}
          {[504, 613].map((x) => (
            <g key={x}>
              {dot(x, 256, 42)}
              {dot(x, 256, 38, W)}
              {[0, 120, 240].map((n) => (
                <g key={n} transform={tr(x, 256, 1, n - r)}>
                  {dot(0, -22, 11)}
                </g>
              ))}
              {dot(x, 256, 6)}
            </g>
          ))}
          {l("M502 297L612 297 M491 312h135", K, 6)}
          {cartridge(563, 235 + p * 58, 0.7, -4)}
          {l("M460 319h205", K, 8)}
          {l(
            "M708 210L767 208 766 310 710 309 M712 234h53 M724 202v16 M750 201v16",
            K,
            3,
            W,
          )}
          {note(
            738,
            276,
            ["JUN", "MAY", "APR", "MAR", "FEB", "JAN"][Math.round(5 * p)],
            24,
          )}
        </>
      )}
      {u > 0.7 && (
        <>
          {l("M369 115L622 110 625 185 369 190Z", K, 4, W)}
          {note(498, 168, "BUGREWIND", 39, K, -1, true)}
          {l("M690 371l51 -2 3 54 -50 1Z", K, 3, W)}
          {dot(718, 396, 19, R)}
          {l(
            "M230 346L" +
              (160 + 91 * 0.82) +
              " " +
              (440 + (-191 + p * 97) * 0.82),
            K,
            9,
          )}
          {dot(235, 440 + (-191 + p * 97) * 0.82, 12)}
        </>
      )}
      {u > 0.36 && boiler(u)}
      {actor(160, 440, t, u < 0.78 ? "point" : "pull", true, 0.82, 1, 0, p)}
      {actor(864, 441, t, u < 1.6 ? "shrug" : "shock", false, 0.78, -1)}
      {u > 1.2 && note(841, 176, "...why?", 28, K, 8)}
    </>
  );
}
