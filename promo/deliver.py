"""Render final HD cuts from Remotion exposures and the mixed score."""

import itertools
import subprocess

import imageio_ffmpeg as video
import numpy as np

from cuts import TEASER


def run(*args):
    subprocess.run(
        [video.get_ffmpeg_exe(), "-y", "-loglevel", "error", *args], check=True
    )


src = "out/final.mp4"
base = ["-i", src]
encode = [
    "-c:v",
    "libx264",
    "-crf",
    "19",
    "-pix_fmt",
    "yuv420p",
    "-preset",
    "veryfast",
    "-movflags",
    "+faststart",
]


def mux(name, audio, duration, filters="fps=30"):
    run(
        *base,
        "-i",
        "out/" + audio + ".wav",
        "-vf",
        filters,
        *encode,
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-t",
        str(duration),
        "out/" + name + ".mp4",
    )


def check_shades(path):
    # Once the sunglasses land, their brow and the left antenna must have
    # identical vertical travel. Measure decoded pixels, not rig coordinates.
    frames = video.read_frames(
        path,
        pix_fmt="rgb24",
        output_params=[
            "-vf",
            "trim=start_frame=472:end_frame=492,setpts=PTS-STARTPTS,crop=420:330:850:550",
        ],
    )
    next(frames)
    positions = []
    for frame in frames:
        rgb = np.frombuffer(frame, dtype=np.uint8).reshape(330, 420, 3)
        red = (rgb[:110, :90, 0] > 145) & (rgb[:110, :90, 1] < 100)
        black = np.max(rgb[90:220, 110:235], axis=2) < 65
        positions.append((np.where(red)[0].min(), np.where(black)[0].min()))
    antenna, glasses = np.asarray(positions).T
    assert len(positions) == 20 and np.ptp(antenna) >= 10, path
    assert np.ptp(antenna - glasses) <= 2, (path, positions)


mux("BugRewind", "score", 44)
mux("Hammer", "opening", 8)
# Select exact frames on the doubled 30fps timeline.
sel = "+".join(f"between(n,{a},{b - 1})" for a, b in TEASER)
mux("Teaser", "short", 15, "fps=30,select='" + sel + "',setpts=N/(30*TB)")
run(
    *base,
    "-vf",
    "fps=30,subtitles=Silent.srt:force_style='FontName=Arial,FontSize=10,PrimaryColour=&H00171717,OutlineColour=&H00FFFFFF,Outline=1,Shadow=0,MarginV=4'",
    *encode,
    "-an",
    "out/Silent.mp4",
)
for name, duration in [
    ("BugRewind", 44),
    ("Teaser", 15),
    ("Silent", 44),
    ("Hammer", 8),
]:
    path = "out/" + name + ".mp4"
    if duration == 44:
        check_shades(path)
    frames = video.read_frames(
        path, pix_fmt="rgb24", output_params=["-vf", "scale=160:90"]
    )
    meta = next(frames)
    assert meta["source_size"] == (1920, 1080) and meta["fps"] == 30, meta
    assert bool(meta.get("audio_codec")) == (name != "Silent"), meta
    red = []
    spray = []
    title_ink = []
    address_ink = []
    wood = []
    seal = []
    branches = []
    chase = []
    for i, buf in enumerate(frames):
        rgb = np.frombuffer(buf, dtype=np.uint8).reshape(-1, 3)
        if duration >= 15 and i >= duration * 30 - 132:
            picture = rgb.reshape(90, 160, 3)
            title_ink.append(np.count_nonzero(picture[6:25, 25:135, 0] < 110))
            address_ink.append(np.count_nonzero(picture[69:76, 48:112, 0] < 205))
            r, g, b = picture[25:66, 36:124].astype(int).transpose(2, 0, 1)
            wood.append(np.count_nonzero((r > 190) & (g - b > 35) & (g > 130)))
            crimson = (r > 110) & (g < 90) & (b < 110)
            seal.append(np.count_nonzero(crimson.any(axis=0)))
            # Green above main and purple below it, measured in the decoded graph.
            branches.append(
                (
                    np.count_nonzero((g - r)[10:14] > 25),
                    np.count_nonzero((b - g)[18:22] > 25),
                )
            )
        if name == "BugRewind" and i == 0:
            # The bug's solid fill is crimson, not the earlier orange-red.
            body = rgb[(rgb[:, 0] > 160) & (rgb[:, 1] < 85) & (rgb[:, 2] < 90)]
            assert len(body) > 100 and np.median(body[:, 1]) < 30
        if name == "BugRewind" and 164 <= i < 176:
            spray.append((rgb[:, 0] > 150) & (rgb[:, 1] < 90))
        if duration == 44 and 658 <= i < 1108:
            # Track the moving crimson body across the walkthrough. Cursor
            # rings alone are too thin to pass the area check.
            body = (rgb[:, 0] > 145) & (rgb[:, 1] < 55) & (rgb[:, 2] < 105)
            chase.append(body.sum())
        if duration == 44 and i in (953, 999):
            # At the same on-screen date field, the June 19 cutoff is ringed
            # red before the June 20 search returns its green citation.
            date = rgb.reshape(90, 160, 3)[8:19, 78:102].astype(int)
            contrast = date[:, :, 0] - date[:, :, 1]
            assert (
                np.count_nonzero(contrast > 35 if i == 953 else contrast < -20) > 12
            ), name
        if i >= 8:
            assert rgb.min() < 150, (name, i)
        if ((rgb[:, 0] > 160) & (rgb[:, 1] < 100)).mean() > 0.45:
            red.append(i)
    if name == "BugRewind":
        # Motion must continue between paired character exposures.
        assert all(np.count_nonzero(a != b) > 2 for a, b in itertools.pairwise(spray))
    assert i + 1 == duration * 30, (name, i)
    if chase:
        assert len(chase) == 450 and np.count_nonzero(np.array(chase) > 22) > 365, name
    if title_ink:
        # All three edits start with a blank page, trace the title and hold the URL.
        assert title_ink[0] < title_ink[14] < title_ink[30], name
        assert address_ink[58] < address_ink[73] < min(address_ink[-50:]), name
        # Keep the wood base visible through the windup and press. Leave red ink.
        assert min(wood[46:68]) > 150 and max(wood[-45:]) < 10, name
        assert min(seal[-45:]) >= 56 and max(seal[-45:]) <= 64, name
        green, purple = np.asarray(branches).T
        assert green[73] < green[82] < min(green[-36:]), name
        assert purple[78] < purple[87] < min(purple[-36:]), name
    assert len(red) == 4 and red[-1] - red[0] == 3, (name, red)
    print(name, i + 1, "frames, impact at", red[0])
    if name != "Silent":
        # Verify the encoded stare, including its position in the shortened edit.
        start, length = ("0", "2.6") if name == "Teaser" else ("2", "3")
        pcm = subprocess.check_output(
            [
                video.get_ffmpeg_exe(),
                "-loglevel",
                "error",
                "-i",
                path,
                "-ss",
                start,
                "-t",
                length,
                "-ac",
                "1",
                "-ar",
                "16000",
                "-f",
                "s16le",
                "-",
            ]
        )
        windows = np.frombuffer(pcm, "<i2").astype(float).reshape(-1, 1600)
        assert len(windows) == round(float(length) * 10)
        assert np.min(np.sqrt(np.mean(windows**2, axis=1))) > 100, name
        if duration >= 15:
            # Compare the 40 ms on either side of the stamp's contact frame.
            hit = subprocess.check_output(
                [
                    video.get_ffmpeg_exe(),
                    "-loglevel",
                    "error",
                    "-i",
                    path,
                    "-ss",
                    str(duration - 2.44),
                    "-t",
                    "0.08",
                    "-ac",
                    "1",
                    "-ar",
                    "16000",
                    "-f",
                    "s16le",
                    "-",
                ]
            )
            samples = np.frombuffer(hit, "<i2").astype(float).reshape(2, 640)
            before, attack = np.sqrt(np.mean(samples**2, axis=1))
            assert attack > 4 * before and attack > 8000, name
