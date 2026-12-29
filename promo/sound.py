import wave
from pathlib import Path

import numpy as np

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


for i in range(5):
    cue(0.24 + 0.19 * i, 5.36, 5.55, 0.09)
cue(1.26, 18.5, 18.8, 0.28)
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
cue(11.66, 13.7, 16.85, 0.51)
for i in range(12):
    cue(11.8 + i * 0.29, 5.35, 5.52, 0.18)
cue(15.6, 22.61, 23.88, 0.24)
cue(16.08, 20.57, 21, 0.56)
cue(16.48, 7.45, 7.78, 0.3, -1)
cue(18.26, 13.8, 14.52, 0.46)
slam(18.99, 0.55)
cue(22.41, 11.86, 12.1, 0.4)
slam(24.91, 0.83)
cue(25.58, 3.15, 3.6, 0.43)
cue(26.28, 9.77, 10, 0.44)
cue(27, 22.6, 23.7, 0.4)
cue(29.04, 14.3, 15.23, 0.42, -1)
save("opening", trim(mix, 0, 8))
save("score", mix)
save(
    "short",
    np.concatenate(
        [
            trim(mix, a, b)
            for a, b in [(2.4, 6.9), (7.4, 9.4), (12.5, 14.5), (18.3, 21.8), (27, 30)]
        ]
    ),
)

Path("public/score.wav").write_bytes(Path("out/score.wav").read_bytes())
