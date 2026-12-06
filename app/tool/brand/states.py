"""[Sprint 63 G9] The mascot's state pictures (tool/brand/states/*.png) for the app: WebP, 192 px high
(twice the 96 they show at), into assets/states.

    python3 tool/brand/states.py
"""

import pathlib

from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
APP = HERE.parents[1]
OUT = APP / 'assets' / 'states'
OUT.mkdir(parents=True, exist_ok=True)
for f in sorted((HERE / 'states').glob('*.png')):
    im = Image.open(f).convert('RGBA')
    im = im.crop(im.getbbox())
    h = 192
    im = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    target = OUT / f'{f.stem}.webp'
    im.save(target, 'WEBP', quality=85, alpha_quality=90, method=6)
    print(f'{target.name}: {im.width}x{h}, {target.stat().st_size // 1024} KB')
