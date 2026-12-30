"""Half-open edit ranges at 30 fps, shared by FFmpeg and the sound mix."""

TEASER = [
    (0, 60),
    (132, 192),
    (228, 276),
    (411, 456),
    (600, 657),
    (759, 807),
    (1188, 1320),
]
assert sum(b - a for a, b in TEASER) == 450
