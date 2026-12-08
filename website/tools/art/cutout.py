#!/usr/bin/env python3
"""[Sprint 82 A2] The painted broadcast's cutout: a picture painted on flat magenta (#FF00FF) becomes a transparent
WebP of the game's size, its figure standing on the bottom edge, so it drops in where the old one was.

    python3 tools/art/cutout.py SOURCE OUT.webp [--size 340x442] [--quality 86]
    python3 tools/art/cutout.py SHEET 'c2-{}.webp' --grid 3x3 --names idle,joy,cheer,angry,worried,sad,surprise,think,sleep

With --grid the source is a sheet of equal cells (columns x rows, read left to right then top to bottom), one figure in
each, and every cell becomes its own picture named by --names in the out pattern. One sheet keeps every mood at the
same size, which separate pictures from Gemini do not.

The magenta is keyed out by how magenta each pixel is (the lower of red and blue above green), with a soft edge, and the
magenta that bled into the figure's edge is taken out of it (despill). Nothing else in the picture changes.
"""
import argparse

import numpy as np
from PIL import Image

LO, HI = 40, 120  # magenta-ness under LO is the figure, over HI the background, between them the soft edge


def key(img: Image.Image) -> Image.Image:
    a = np.asarray(img.convert('RGB')).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.minimum(r, b) - g
    alpha = np.clip((HI - m) / (HI - LO), 0, 1)
    spill = np.clip(m, 0, None)
    out = np.stack([np.clip(r - spill, 0, 255), g, np.clip(b - spill, 0, 255), (alpha * 255).round()], -1)
    return Image.fromarray(out.astype(np.uint8), 'RGBA')


def fit(img: Image.Image, w: int, h: int) -> Image.Image:
    # The whole painted frame is scaled, not the figure's box: every mood is painted in the same frame (the first one
    # is attached as its reference), so the head keeps its size and place when the mood changes.
    fig = img
    s = min(w / fig.width, h / fig.height)
    fig = fig.resize((max(1, round(fig.width * s)), max(1, round(fig.height * s))), Image.LANCZOS)
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    out.alpha_composite(fig, ((w - fig.width) // 2, h - fig.height))
    return out


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('src')
    p.add_argument('out')
    p.add_argument('--size', default='340x442')
    p.add_argument('--quality', type=int, default=86)
    p.add_argument('--grid', help='COLSxROWS: the source is a sheet of equal cells')
    p.add_argument('--names', help='comma-separated, one per cell, put in the {} of OUT')
    o = p.parse_args()
    w, h = (int(v) for v in o.size.split('x'))
    src = Image.open(o.src)
    if not o.grid:
        fit(key(src), w, h).save(o.out, 'WEBP', quality=o.quality, method=6)
    else:
        cols, rows = (int(v) for v in o.grid.split('x'))
        names = o.names.split(',')
        assert len(names) == cols * rows, f'{cols * rows} cells, {len(names)} names'
        cw, ch = src.width / cols, src.height / rows
        for i, name in enumerate(names):
            c, r = i % cols, i // cols
            cell = src.crop((round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch)))
            fit(key(cell), w, h).save(o.out.format(name), 'WEBP', quality=o.quality, method=6)
            print(o.out.format(name), cell.size)
