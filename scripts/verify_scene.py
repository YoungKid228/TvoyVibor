"""Сверяет положение и размер белки в сцене с макетом preview.

Метрика одна и та же для сцены и макета: «оранжевые» пиксели (мех и лапы)
в области, где картинка отличается от пустого фона. Систематическая ошибка
метрики одинакова для обеих картинок и сокращается в разности.

Запуск: python scripts/verify_scene.py
"""
import json
import os
import sys
from collections import deque

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

from render_scene import render

BG = "src/assets/backgrounds"
PREVIEW = "src/assets/backgrounds/preview- того как должно быть"
DATA = "src/data/solomon-game.json"
H = 1024


def fur_mask(rgb, bg):
    """Оранжевый мех и лапы — в отличие от холодной падающей тени."""
    changed = np.abs(rgb - bg).sum(axis=2) > 90
    orange = (rgb[:, :, 0] - rgb[:, :, 2]) > 10
    return changed & orange


def largest_bbox(mask):
    seen = np.zeros_like(mask, dtype=bool)
    best, best_size = None, 0
    ys, xs = np.where(mask)
    for y, x in zip(ys, xs):
        if seen[y, x]:
            continue
        q = deque([(y, x)])
        seen[y, x] = True
        pts = []
        while q:
            cy, cx = q.popleft()
            pts.append((cy, cx))
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ny, nx = cy + dy, cx + dx
                if (
                    0 <= ny < mask.shape[0]
                    and 0 <= nx < mask.shape[1]
                    and mask[ny, nx]
                    and not seen[ny, nx]
                ):
                    seen[ny, nx] = True
                    q.append((ny, nx))
        if len(pts) > best_size:
            best_size, best = len(pts), pts
    arr = np.array(best)
    return (
        int(arr[:, 1].min()),
        int(arr[:, 1].max()),
        int(arr[:, 0].min()),
        int(arr[:, 0].max()),
    )


data = json.load(open(DATA, encoding="utf-8"))
for loc_id, loc in data["locations"].items():
    name = loc["background"].split("/")[-1]
    bg = np.asarray(Image.open(f"{BG}/{name}.png").convert("RGB"), dtype=int)
    scene = np.asarray(render(loc), dtype=int)
    preview = np.asarray(
        Image.open(f"{PREVIEW}/{name}.webp").convert("RGB"), dtype=int
    )

    sx0, sx1, sy0, sy1 = largest_bbox(fur_mask(scene, bg))
    px0, px1, py0, py1 = largest_bbox(fur_mask(preview, bg))

    s_h = sy1 - sy0 + 1
    p_h = py1 - py0 + 1
    print(
        f"{loc_id}: сцена x {sx0}-{sx1} y {sy0}-{sy1} (h {s_h}) | "
        f"макет x {px0}-{px1} y {py0}-{py1} (h {p_h})"
    )
    print(
        f"    -> height {loc['character']['height'] * p_h / s_h:.1f}%, "
        f"x {(sx0 + sx1) / 2 * 0 + ((px0 + px1) / 2 - (sx0 + sx1) / 2) + (sx0 + sx1) / 2:.0f} "
        f"(центр макета {(px0 + px1) / 2:.0f}, сцены {(sx0 + sx1) / 2:.0f}), "
        f"y {py1 / H * 100:.1f}%"
    )
