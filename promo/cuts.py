"""Half-open edit ranges at 30 fps, shared by FFmpeg and the sound mix."""

TEASER = [
    (0, 60),
    (132, 192),
    (228, 276),
    (411, 456),
    (600, 657),
    (747, 807),
    (900, 1020),
]
assert sum(b - a for a, b in TEASER) == 450
