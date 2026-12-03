#!/usr/bin/env python3
"""Convert GIFs to lossless animated WebP, and prove nothing changed.

    python3 scripts/gif-to-webp.py public/images/demo.gif [more.gif ...]

Writes demo.webp beside each GIF (needs Pillow and numpy), then checks it against the GIF:
same canvas, same loop count, and the same picture on screen at every instant. A file that
fails the check is deleted. The WebP is typically a fifth to four fifths of the GIF's size;
slow on long animations (minutes). Reference the .webp in the post and delete the .gif.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageSequence


def convert(gif, webp):
    im = Image.open(gif)
    frames = [f.convert("RGBA") for f in ImageSequence.Iterator(im)]
    durations = [f.info.get("duration", 100) for f in ImageSequence.Iterator(Image.open(gif))]
    frames[0].save(
        webp, save_all=True, append_images=frames[1:], duration=durations, loop=im.info.get("loop", 0),
        lossless=True, quality=100, method=6, minimize_size=True, exact=True,
    )


def timeline(path):
    """What is on screen and for how long: consecutive identical frames merged, since an
    encoder may fold them into one longer frame."""
    im = Image.open(path)
    out = []
    for f in ImageSequence.Iterator(im):
        a = np.asarray(f.convert("RGBA")).copy()
        a[a[..., 3] == 0] = 0
        d = f.info.get("duration", 0)
        if out and np.array_equal(out[-1][0], a):
            out[-1][1] += d
        else:
            out.append([a, d])
    return out, im.size, im.info.get("loop", 0)


def difference(gif, webp):
    (a, size_a, loop_a), (b, size_b, loop_b) = timeline(gif), timeline(webp)
    if size_a != size_b:
        return f"canvas {size_a} became {size_b}"
    if loop_a != loop_b:
        return f"loop count {loop_a} became {loop_b}"
    if len(a) != len(b):
        return f"{len(a)} distinct frames became {len(b)}"
    for i, ((x, dx), (y, dy)) in enumerate(zip(a, b)):
        if dx != dy:
            return f"frame {i} lasts {dy} ms, was {dx}"
        if not np.array_equal(x, y):
            return f"frame {i} has different pixels"
    return None


if __name__ == "__main__":
    failed = False
    for gif in sys.argv[1:]:
        webp = os.path.splitext(gif)[0] + ".webp"
        convert(gif, webp)
        problem = difference(gif, webp)
        if problem:
            os.remove(webp)
            failed = True
            print(f"{gif}: NOT converted, {problem}")
        else:
            before, after = os.path.getsize(gif), os.path.getsize(webp)
            print(f"{gif}: {before:,} -> {after:,} bytes ({100 * after / before:.0f}%), identical")
    sys.exit(1 if failed else 0)
