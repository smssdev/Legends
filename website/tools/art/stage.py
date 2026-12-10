#!/usr/bin/env python3
"""[Sprint 83 S2] The painted stadium behind the scenes: a picture (or a sheet of them) becomes the WebP the match draws
behind every scene, and says where its grass begins (its horizon), the one number match/feed/paint.ts needs to put the
code's boards, lines and goal on its grass.

    python3 tools/art/stage.py SOURCE NAME
    python3 tools/art/stage.py SHEET '{}' --grid 2x3 --names night,night-rain,dusk,dusk-rain,day,day-rain

Writes public/sim/stage/NAME.webp and prints `NAME: [width, height, horizon]` for paint.ts.
[Sprint 84] --plain for the painted moments: no horizon, `NAME: [width, height]` for MOMENTS, and --out public/sim/moments:
    python3 tools/art/stage.py SHEET '{}' --plain --out public/sim/moments --grid 2x2 --names M01a,M02a,M03a,M04a

With --grid the sheet is
cut into equal cells, and the magenta (#FF00FF) separators between them are trimmed off each cell's edges.
"""
import argparse
import os

import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'sim', 'stage')


def trim_magenta(img: Image.Image) -> Image.Image:
    a = np.asarray(img.convert('RGB')).astype(np.int16)
    m = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) > 90  # a magenta pixel

    def edge(v):  # rows (or columns) at the edges that are mostly magenta
        lo, hi = 0, len(v)
        while lo < hi and v[lo] > 0.3:
            lo += 1
        while hi > lo and v[hi - 1] > 0.3:
            hi -= 1
        return lo, hi

    y0, y1 = edge(m.mean(1))
    x0, x1 = edge(m.mean(0))
    # A thin band more: the separator's soft edge.
    p = 3
    return img.crop((x0 + p if x0 else 0, y0 + p if y0 else 0, x1 - p if x1 < img.width else x1, y1 - p if y1 < img.height else y1))


def horizon(img: Image.Image) -> int:
    """The first row, going down, from which the middle of the picture stays grass: green well over blue and not under
    red (so the golden grass of a sunset counts too)."""
    a = np.asarray(img.convert('RGB')).astype(np.int16)
    h, w, _ = a.shape
    r, g, b = (a[:, w // 4 : 3 * w // 4, i] for i in range(3))
    grass = ((g - b > 15) & (g >= r - 10)).mean(1) > 0.6
    for y in range(h // 3, h - 10):
        if grass[y : y + 10].all():
            return y
    raise SystemExit('no grass found: is it a stadium with grass at the bottom?')


def save(img: Image.Image, name: str, quality: int, out: str = OUT, plain: bool = False):
    os.makedirs(out, exist_ok=True)
    img = img.convert('RGB')
    img.save(os.path.join(out, f'{name}.webp'), 'WEBP', quality=quality, method=6)
    print(f"  {name}: [{img.width}, {img.height}]," if plain else f"  '{name}': [{img.width}, {img.height}, {horizon(img)}],")


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('src')
    p.add_argument('name')
    p.add_argument('--grid', help='COLSxROWS')
    p.add_argument('--names', help='comma-separated, one per cell (left to right, top to bottom)')
    p.add_argument('--quality', type=int, default=80)
    p.add_argument('--plain', action='store_true', help='a painted moment: no horizon')
    p.add_argument('--out', default=OUT, help='the folder (public/sim/stage by default)')
    o = p.parse_args()
    src = Image.open(o.src)
    if not o.grid:
        save(trim_magenta(src), o.name, o.quality, o.out, o.plain)
    else:
        cols, rows = (int(v) for v in o.grid.split('x'))
        names = o.names.split(',')
        assert len(names) == cols * rows, f'{cols * rows} cells, {len(names)} names'
        cw, ch = src.width / cols, src.height / rows
        for i, n in enumerate(names):
            c, r = i % cols, i // cols
            cell = src.crop((round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch)))
            save(trim_magenta(cell), o.name.format(n), o.quality, o.out, o.plain)
