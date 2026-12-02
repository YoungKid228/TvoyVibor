"""Рендерит сцену по параметрам локации — так же, как это делает ScenePanel.

Используется для проверки: результат сравнивается с макетом
`preview- того как должно быть`.

Запуск: python scripts/render_scene.py
"""
import json

from PIL import Image, ImageDraw

BG = "src/assets"
SPRITES = "src/assets/squirrel/sprites"
DATA = "src/data/solomon-game.json"

# Константы из src/budget/components/ScenePanel.tsx.
CHARACTER_TO_CANVAS = 296 / 340
FEET_OFFSET = 12 / 340

W, H = 1536, 1024


def render(location, sprite_name="pose-1.png", out_path=None):
    bg = Image.open(f"{BG}/{location['background']}.png").convert("RGBA")
    sprite = Image.open(f"{SPRITES}/{sprite_name}").convert("RGBA")

    c = location["character"]
    canvas_height = (c["height"] / CHARACTER_TO_CANVAS) / 100 * H
    side = canvas_height
    scale = side / sprite.height
    art = sprite.resize(
        (round(sprite.width * scale), round(sprite.height * scale)), Image.LANCZOS
    )
    # Квадратный холст: спрайт вписан по центру, низом на низ холста.
    canvas = Image.new("RGBA", (round(side), round(side)), (0, 0, 0, 0))
    canvas.alpha_composite(art, (round((side - art.width) / 2), round(side - art.height)))

    # Ступни — на линии `y` (% высоты сцены от верхнего края).
    feet_px = c["y"] / 100 * H
    canvas_bottom = feet_px + FEET_OFFSET * canvas_height
    left = c["x"] / 100 * W - side / 2
    top = canvas_bottom - side
    bg.alpha_composite(canvas, (round(left), round(top)))

    scene = bg.convert("RGB")
    draw = ImageDraw.Draw(scene)
    draw.rectangle(
        [left, top, left + side, top + side], outline=(0, 255, 0), width=4
    )
    if out_path:
        scene.save(out_path)
    return scene


if __name__ == "__main__":
    import os

    data = json.load(open(DATA, encoding="utf-8"))
    out_dir = "tmp-probe"
    os.makedirs(out_dir, exist_ok=True)
    for loc_id, loc in data["locations"].items():
        render(loc, out_path=f"{out_dir}/scene-{loc_id}.png")
        print(f"{loc_id}: {loc['character']}")
