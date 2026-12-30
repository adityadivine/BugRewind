import wave
from pathlib import Path

import numpy as np

from cuts import TEASER

rate = 48000


def read(n):
    with wave.open(str(Path("audio") / f"{n}.wav")) as f:
        assert f.getframerate() == rate and f.getnchannels() == 2
        return np.frombuffer(f.readframes(f.getnframes()), "<i2").reshape(-1, 2) / 32768


def trim(x, a, b):
    y = x[round(a * rate) : round(b * rate)].copy()
    r = np.linspace(0, 1, min(700, len(y) // 3))[:, None]
    y[: len(r)] *= r
    y[-len(r) :] *= r[::-1]
    return y


music = read(30)
fx = read(24)
mix = trim(music, 0, 30) * 0.76 / max(abs(music.flatten()))


# Duck only the score. Leave the clock and impact on their original buses.
gain_db = np.interp(
    np.arange(len(mix)) / rate, [2.52, 2.71, 4.94, 5.24], [0, -12, -12, 0]
)
mix *= 10 ** (gain_db[:, None] / 20)


def cue(at, a, b, v, step=1):
    sample = trim(fx, a, b)[::step]

    start = int(at * rate)
    mix[start : start + len(sample)] += sample * v / max(0.001, np.max(abs(sample)))


# Place Foley at its recorded transient. Pitch changes also change duration.
takes = {n: read(n) for n in (1.5, 2, 5, 6, 8)}


def effect(at, take, a, b, gain, speed=1, pan=(0, 0)):
    cut = trim(takes[take], a, b)
    ix = np.arange(0, len(cut) - 1, speed)
    arr = np.column_stack(
        [np.interp(ix, np.arange(len(cut)), channel) for channel in cut.T]
    )
    arr *= gain / max(0.0001, np.max(abs(arr)))
    placement = np.linspace(pan[0], pan[1], len(arr))
    arr *= np.sqrt(np.column_stack((1 - placement, 1 + placement)))
    start = round(at * rate)
    mix[start : start + len(arr)] += arr


# Brief dips leave headroom for the louder stunts. The stare keeps its 12 dB duck.
for hit, duration in [
    (5.2, 0.56),
    (7.18, 0.32),
    (11.5, 2.65),
    (16.02, 0.95),
    (24.77, 1.13),
    (29, 0.59),
]:
    curve = np.interp(
        np.arange(len(mix)) / rate,
        [hit - 0.1, hit, hit + duration, hit + duration + 0.14],
        [1, 0.67, 0.67, 1],
    )
    mix *= curve[:, None]
# Keep Foley on the picture clock, independent of musical edits.
score = mix
mix = np.zeros_like(score)
effect(0, 6, 3.45, 3.96, 0.42, 1.07, (-0.3, -0.3))
effect(0.4, 8, 4.74, 5.64, 0.61, 1.4)
effect(0.56, 2, 0, 1.14, 0.45, 1.4)
effect(1.42, 1.5, 0, 1.14, 0.72, 1.38, (0.8, -0.12))
effect(2.28, 6, 3.41, 3.95, 0.38, 1.38, (0.27, 0.27))
effect(2.88, 1.5, 0.14, 0.98, 0.31, 2.3)
effect(4.17, 6, 3.49, 3.97, 0.23, 0.95, (0.45, 0.45))
effect(4.82, 1.5, 0.12, 1.19, 0.67, 1.28, (-0.38, 0.38))
effect(5.24, 8, 4.73, 6.03, 0.49, 0.79)
effect(5.83, 6, 0.05, 1.58, 0.41, 1.44, (0.18, 0.7))
effect(7.08, 2, 0, 1.2, 0.58, 0.86, (-0.5, -0.5))
effect(8.53, 5, 0.67, 1.34, 0.28, 1.45)
effect(8.88, 2, 0, 0.9, 0.38, 1.65)
effect(9.4, 8, 0.2, 4.79, 0.55, 1.98)
effect(11.13, 1.5, 0, 1.11, 0.58, 1.34, (-0.44, 0.72))
effect(11.65, 8, 4.77, 6.84, 0.62, 1.23)
effect(12.66, 1.5, 0.1, 1.2, 0.68, 1.02, (0.86, -0.86))
effect(13.21, 6, 0.02, 1.52, 0.6, 1.68, (-0.65, 0.69))
effect(13.7, 8, 4.13, 5.77, 0.67, 1.38, (0.44, -0.56))
effect(14.46, 6, 3.42, 4.1, 0.41, 0.83, (0.35, 0.35))
effect(16.01, 2, 0, 1.38, 0.71, 0.91)
effect(16.54, 6, 0.15, 1.48, 0.49, 1.68, (0.24, 0.89))
effect(18.89, 8, 4.74, 5.89, 0.65, 0.78)
effect(19.22, 6, 0.01, 1.58, 0.38, 1.35, (0.5, 0.78))
effect(20.68, 1.5, 0.04, 1, 0.42, 2.1)


effect(24.73, 5, 0.0, 2.8, 0.88, 1.08, (0.21, -0.09))
effect(25.28, 1.5, 0.12, 1, 0.25, 1.59, (0.72, -0.8))
effect(26.18, 2, 0, 1, 0.48, 1.7)
effect(28.61, 6, 3.42, 4.12, 0.45, 1.64, (0.65, 0.92))
effect(28.99, 1.5, 0.04, 1.12, 0.58, 1.39, (0.91, -0.31))


for i in range(5):
    cue(0.24 + 0.19 * i, 5.36, 5.55, 0.09)
cue(0.39, 18.5, 18.8, 0.61)
cue(1.79, 0.16, 0.63, 0.35)
# Maintain the chase motif under the stare, with a dry alternating tick.
for i in range(5):
    start = 5.35 if i % 2 else 7.51
    cue(2.72 + 0.5 * i, start, start + 0.22, 0.31)
cue(5.3, 3.17, 3.65, 0.85)
cue(5.31, 20.57, 20.89, 0.52)
cue(5.9, 22.59, 23.9, 0.36)


def save(name, x):
    with wave.open("out/" + name + ".wav", "w") as f:
        f.setparams((2, 2, rate, 0, "NONE", ""))
        f.writeframes((np.tanh(x) * 32000).astype("<i2").tobytes())


impact = read(3)


def slam(at, v):
    start = round(at * rate)
    mix[start : start + len(impact)] += impact * v / np.max(abs(impact))


slam(5.33, 1.25)
slam(7.24, 0.56)
cue(7.65, 0, 1, 0.16)
cue(8.92, 9.77, 10.1, 0.32)
for i in range(5):
    cue(9.54 + 0.2 * i, 7.53, 7.7, 0.18)
cue(11.23, 18.49, 18.88, 0.56)
cue(11.66, 13.7, 16.04, 0.26)
for i in range(12):
    cue(11.8 + i * 0.29, 5.35, 5.52, 0.18)
cue(15.6, 22.61, 23.88, 0.24)
cue(16.08, 20.57, 21, 0.56)
cue(16.48, 7.45, 7.78, 0.3, -1)
cue(18.26, 13.8, 14.52, 0.46)
slam(18.99, 0.55)

slam(24.91, 0.42)
cue(25.58, 3.15, 3.6, 0.43)
cue(26.28, 9.77, 10, 0.44)
cue(27, 22.6, 23.7, 0.4)
cue(29.04, 14.3, 15.23, 0.42, -1)
cue(14.65, 9.8, 10.0, 0.48)
cue(19.51, 22.6, 23.74, 0.39)
# Preserve both picture extensions and the final pause for the moustache.
mix = np.concatenate(
    [
        trim(mix, 0, 8.3),
        np.zeros((rate, 2)),
        trim(mix, 8.3, 21.6),
        np.zeros((round(1.6 * rate), 2)),
        trim(mix, 21.6, 30),
        np.zeros((round(1.4 * rate), 2)),
    ]
)

# The percussion ostinato repeats every four beats at 168 BPM.
# Blend aligned beats under the cart's aftermath, before the demo begins.
bar = round(rate * 4 * 60 / 168)
join = round(rate * 20.45)
span = round(rate * 0.24)
fade = np.sin(np.linspace(0, np.pi / 2, span)[:, None]) ** 2
blend = (
    score[join : join + span] * (1 - fade)
    + score[join - bar : join - bar + span] * fade
)
bed = np.concatenate(
    [
        trim(score, 0, 8.3),
        trim(music, 16.2, 17.2) * 0.56,
        score[round(8.3 * rate) : join],
        blend,
        score[join - bar + span :],
    ]
)
# Keep the original score continuous through the initial site reveal.
demo = 22 * rate
assert np.array_equal(bed[demo : 26 * rate], score[demo - rate - bar : 25 * rate - bar])
# Leave space for the contact and its short wooden resonance.
contact = 948 / 30
bed *= np.interp(
    np.arange(len(bed)) / rate - contact,
    [-0.15, -0.025, 0.16, 0.36],
    [1, 0.28, 0.28, 1],
)[:, None]
mix[: len(bed)] += bed
effect(7.34, 8, 4.12, 4.71, 0.29, 1.34, (0.8, 0.25))
effect(8.03, 1.5, 0.1, 0.92, 0.28, 1.85)
for j in range(6):
    cue(8.4 + 0.132 * j, 5.37, 5.5, 0.21)
cue(23.46, 11.86, 12.08, 0.36)
cue(24.75, 7.53, 7.77, 0.39)
cue(25.91, 22.59, 23.69, 0.25)
# Nib strokes, rewind, rubber stamp and the address being keyed in.
effect(29.61, 5, 0.82, 1.98, 0.13, 1.25, (-0.53, 0.49))
effect(30.5, 1.5, 0.22, 0.98, 0.18, 2.36, (0.46, -0.45))
stamp = read("stamp")
onset = np.flatnonzero(np.max(abs(stamp), axis=1) > 0.03)[0]
start = round(contact * rate) - onset
mix[start : start + len(stamp)] += stamp * 1.65 / np.max(abs(stamp))
cue(31.78, 0.14, 0.63, 0.14)
effect(32.16, 2, 0, 1.2, 0.26, 1.96, (0.62, 0.62))
for i in range(6):
    cue(32.92 + i * 0.102, 0.2, 0.29, 0.14)
effect(33.03, 6, 3.41, 4.29, 0.43, 1.4, (0.51, 0.98))

# Extend only the music under the new screens. Seven bars are exactly ten
# seconds. Crossfade matching phrases and keep the paper crash on its own cut.
paper = 808 * rate // 30
extra = 10 * rate
join = round(25.38 * rate)
span = round(0.38 * rate)
assert join + span < paper
extended = np.concatenate([bed[:join], bed[join - extra :]])
fade = np.sin(np.linspace(0, np.pi / 2, span)[:, None]) ** 2
extended[join : join + span] = (
    bed[join : join + span] * (1 - fade) + extended[join : join + span] * fade
)
fx_only = mix.copy()
fx_only[: len(bed)] -= bed
mix = np.concatenate([fx_only[:paper], np.zeros((extra, 2)), fx_only[paper:]])
mix[: len(extended)] += extended
assert np.array_equal(extended[paper + extra :], bed[paper:])
assert np.array_equal(extended[demo : 25 * rate], bed[demo : 25 * rate])

# Pencil, page turn, date clicks, results and export.
effect(26.94, 1.5, 0.13, 0.82, 0.25, 1.85, (0.4, -0.3))
cue(27.32, 5.37, 5.56, 0.22)
effect(28.45, 5, 0.86, 1.4, 0.22, 1.2, (-0.1, 0.32))
cue(29.12, 7.53, 7.79, 0.23)
effect(29.8, 1.5, 0.15, 0.94, 0.23, 1.96)
cue(30.84, 11.86, 12.08, 0.35)
cue(31.03, 18.5, 18.8, 0.23)
cue(32.22, 5.35, 5.57, 0.3)
cue(32.39, 7.53, 7.78, 0.31)
cue(35.46, 11.86, 12.08, 0.35)
cue(34.64, 7.53, 7.78, 0.23)
cue(36.72, 11.86, 12.08, 0.41)


# Match the bug's actions to frames relative to the start of the demo.
def beat(frame):
    return (658 + frame) / 30


takes["panic"] = read("panic")
effect(beat(3), 6, 3.41, 3.88, 0.26, 1.58, (0.8, 0.36))
effect(beat(18), 6, 0.08, 1.42, 0.22, 1.38, (0.45, -0.05))
effect(beat(78), 2, 0, 1.2, 0.39, 1.75, (0.34, -0.21))
effect(beat(104), 1.5, 0.08, 1.02, 0.34, 1.77, (0.62, -0.42))
for frame in (172, 175, 178, 181, 184, 187):
    cue(beat(frame), 0.2, 0.29, 0.11)
effect(beat(208), 2, 0, 0.91, 0.22, 1.89, (-0.28, 0.35))
cue(beat(281), 7.53, 7.74, 0.19)
effect(beat(301), "panic", 0, 0.46, 0.44, 0.83, (0.32, 0.32))
effect(beat(310), "panic", 1.87, 2.58, 0.58, 0.94, (0.43, -0.32))
effect(beat(314), 6, 0.22, 1.45, 0.21, 2.24, (0.41, 0.7))
effect(beat(366), "panic", 0, 0.33, 0.3, 1.34, (0.78, 0.44))
effect(beat(424), 6, 0.11, 1.21, 0.25, 1.81, (0.48, 0.12))
effect(beat(443), 2, 0, 0.41, 0.38, 2.1, (0.37, 0.88))
save("opening", trim(mix, 0, 8))
save("score", mix)

save("short", np.concatenate([trim(mix, a / 30, b / 30) for a, b in TEASER]))
Path("public/score.wav").write_bytes(Path("out/score.wav").read_bytes())
