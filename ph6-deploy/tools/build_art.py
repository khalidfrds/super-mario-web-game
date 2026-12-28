#!/usr/bin/env python3
"""Cuts the drawings in art/ into the pictures of the game.

Usage: python3 tools/build_art.py, or only some parts: python3 tools/build_art.py ground things
Needs numpy and Pillow.
Pictures have two pixels per game unit (ART_SCALE in gameConfig.ts), a character stands on the
bottom edge of its frame with its body in the middle.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ART, OUT = ROOT / 'art', ROOT / 'frontend/public/assets/sprites'
ICONS, HUB = ROOT / 'frontend/public/icons', ROOT.parent / 'app/public'
DENSITY = 2


def save(image, name, quality=90):
    path = OUT / f'{name}.webp'
    image.save(path, quality=quality, method=6)
    print(f'{name:14}', image.size, path.stat().st_size // 1024, 'KB')


def open_clear(name):
    """A sheet without the faint specks that the editor left on the clear background"""
    image = Image.open(ART / name).convert('RGBA')
    image.putalpha(image.getchannel('A').point(lambda v: max(0, min(255, round((v - 60) * 255 / 160)))))
    return image


def cells(sheet, rows):
    """Finds the drawings. rows: (top, bottom, how many), read from left to right"""
    solid = np.asarray(sheet.getchannel('A')) > 90
    found = []
    for top, bottom, count in rows:
        filled = np.r_[0, (solid[top:bottom].sum(0) > 1).astype(int), 0]
        edges = np.flatnonzero(np.diff(filled))
        spans = [(a, b) for a, b in zip(edges[::2], edges[1::2]) if solid[top:bottom, a:b].sum() > 900]
        if len(spans) != count:
            raise SystemExit(f'expected {count} drawings between {top} and {bottom}, found {spans}')
        for left, right in spans:
            lines = np.flatnonzero(solid[top:bottom, left:right].sum(1) > 1)
            found.append((int(left), int(top + lines[0]), int(right), int(top + lines[-1] + 1)))
    return found


def small(image, scale):
    size = max(1, round(image.width * scale)), max(1, round(image.height * scale))
    return image.resize(size, Image.LANCZOS)


def frames(name, sheet, poses, scale, size, columns=None):
    """poses: (box, x of the body in the sheet). Clear borders keep neighbour frames from showing through"""
    columns = columns or len(poses)
    out = Image.new('RGBA', (size[0] * columns, size[1] * -(-len(poses) // columns)))
    for i, (box, middle) in enumerate(poses):
        part = small(sheet.crop(box), scale)
        x, y = round(size[0] / 2 - (middle - box[0]) * scale), size[1] - part.height
        if x < 1 or y < 1 or x + part.width > size[0] - 1:
            raise SystemExit(f'{name}: pose {i} does not fit: x {x}, y {y}, size {part.size}')
        out.paste(part, (i % columns * size[0] + x, i // columns * size[1] + y))
    save(out, name)


# ---- Characters

def heroes():
    rows = [(0, 512, 4), (512, 1024, 4)]
    # x of the body in the yellow sheet
    middles = [229, 595, 982, 1370, 222, 598, 981, 1357]
    boxes = cells(open_clear('hero.webp'), rows)
    for source, name in (('hero.webp', 'hero'), ('hero_fire.webp', 'heroFire')):
        sheet = open_clear(source)
        # The other sheet has the same poses, only moved a little
        poses = [(box, middle - own[0] + box[0]) for box, own, middle in zip(cells(sheet, rows), boxes, middles)]
        frames(name, sheet, poses, 0.344, (152, 142), 4)


def enemies():
    forest, desert = open_clear('enemies_forest.webp'), open_clear('enemies_desert.webp')
    burr = cells(forest, [(0, 500, 3)])
    frames('burr', forest, list(zip(burr, [285, 770, 1263])), 0.215, (84, 84))
    crab = cells(forest, [(500, 1024, 3)])
    frames('crab', forest, list(zip(crab, [270, 758, 1285])), 0.285, (128, 112))
    snake = cells(desert, [(0, 500, 3)])
    frames('snake', desert, list(zip(snake, [273, 765, 1263])), 0.35, (128, 130))
    gopher = cells(desert, [(520, 1024, 3)])
    frames('gopher', desert, list(zip(gopher, [240, 735, 1275])), 0.34, (164, 128))


def boss():
    sheet = open_clear('boss.webp')
    poses = cells(sheet, [(0, 490, 3), (490, 1024, 3)])
    frames('boss', sheet, list(zip(poses, [245, 745, 1245, 250, 740, 1245])), 0.66, (324, 278), 3)


# ---- Ground

TILE, OVERHANG, BLEND, BORDER = 140, 16, 28, 2
THEMES = {'grass': 54, 'stone': 348, 'sand': 641, 'snow': 934, 'castle': 1227}


def seamless(pixels, axis):
    """Dissolves the end of a picture into its beginning, so that it can repeat"""
    pixels = np.moveaxis(pixels, axis, 0)
    fade = np.linspace(0, 1, BLEND)[:, None, None]
    out = pixels[:-BLEND].copy()
    out[:BLEND] = pixels[:BLEND] * fade + pixels[-BLEND:] * (1 - fade)
    return np.moveaxis(out, 0, axis)


def shaped(tile, top, left, right, bottom):
    """Rounds the corners of a platform and darkens its open sides. top: first row of the ground itself"""
    height, width = tile.height, tile.width
    block = Image.new('L', (width * 4, height * 4), 0)
    radius = 48
    ImageDraw.Draw(block).rounded_rectangle(
        (0 if left else -200, top * 4 - 200, width * 4 - 1 if right else width * 4 + 200,
         height * 4 - 1 if bottom else height * 4 + 200), radius, fill=255)
    block = np.asarray(block.resize((width, height), Image.LANCZOS)).astype(float) / 255
    y, x = np.mgrid[0:height, 0:width] + 0.5
    away = np.full((height, width), 99.0)
    for is_open, distance in ((left, x), (right, width - x), (bottom, height - y)):
        if is_open:
            away = np.minimum(away, distance)
    shade = 0.35 + 0.65 * np.clip((away - 2) / 9, 0, 1)
    pixels = np.asarray(tile).astype(float)
    # Leaves above the ground keep their light
    pixels[top:, :, :3] *= shade[top:, :, None]
    pixels[..., 3] *= block
    return Image.fromarray(pixels.clip(0, 255).astype('uint8'), 'RGBA')


def ground():
    sheet = Image.open(ART / 'tiles.webp').convert('RGBA')
    for theme, left in THEMES.items():
        scale = TILE / (256 - BLEND)
        above = round(OVERHANG / scale)
        surface = np.asarray(sheet.crop((left, 229 - above, left + 256, 469))).astype(float)
        inside = np.asarray(sheet.crop((left, 592, left + 256, 848))).astype(float)
        inside[..., 3] = 255
        surface[above + 3:, :, 3] = 255
        surface[..., :3] *= surface[..., 3:] / 255
        surface = seamless(surface, 1)
        colour = np.where(surface[..., 3:] > 0, surface[..., :3] * 255 / np.maximum(surface[..., 3:], 1), 0)
        surface = np.dstack([colour, surface[..., 3]])
        inside = seamless(seamless(inside, 1), 0)
        # The bottom of the surface turns into the tile that lies under it
        end = above + 256 - BLEND
        surface = surface[:end]
        fade = np.linspace(0, 1, BLEND)[:, None, None]
        surface[-BLEND:] = surface[-BLEND:] * (1 - fade) + inside[-BLEND:] * fade
        fill = Image.fromarray(inside.astype('uint8'), 'RGBA').resize((TILE, TILE), Image.LANCZOS)
        face = Image.fromarray(surface.clip(0, 255).astype('uint8'), 'RGBA').resize((TILE, TILE + OVERHANG), Image.LANCZOS)
        covered = Image.new('RGBA', face.size)
        covered.paste(fill, (0, OVERHANG))

        # Frame number: 1 covered from above + 2 open on the left + 4 on the right + 8 from below
        step = TILE + BORDER * 2, TILE + OVERHANG + BORDER * 2
        out = Image.new('RGBA', (step[0] * 4, step[1] * 4))
        for i in range(16):
            tile = shaped(covered if i & 1 else face, OVERHANG, i & 2, i & 4, i & 8)
            # Edge pixels are repeated outwards: a moving camera reads a little past the frame
            wide = Image.fromarray(np.pad(np.asarray(tile), ((BORDER, BORDER), (BORDER, BORDER), (0, 0)), 'edge'), 'RGBA')
            out.paste(wide, (i % 4 * step[0], i // 4 * step[1]))
        save(out, f'{theme}Tiles')

        lift = Image.new('RGBA', (TILE * 2, OVERHANG + 26 * DENSITY))
        for x in (0, TILE):
            lift.paste(face, (x, 0))
        save(shaped(lift, OVERHANG, True, True, True), f'{theme}Lift')
        if theme == 'sand':
            save(fill.convert('RGB'), 'sandFill')
            pyramid_slope(fill)
        if theme == 'castle':
            # The inner wall of the pyramid: the same bricks in the colour of dark sandstone
            light = np.asarray(fill.convert('L')).astype(float)[..., None] / 72
            save(Image.fromarray((light * (92, 64, 44)).clip(0, 255).astype('uint8')), 'pyramidWall')


def pyramid_slope(fill):
    """The left side of the pyramid, as high as the screen"""
    width, height = 520, 800
    out = Image.new('RGBA', (width, height))
    for x in range(0, width, TILE):
        for y in range(0, height, TILE):
            out.paste(fill, (x, y))
    y, x = np.mgrid[0:height, 0:width] + 0.5
    # Distance to the edge that goes from the lower left to the upper right corner
    inside = (x * height + y * width - width * height) / np.hypot(width, height)
    pixels = np.asarray(out).astype(float)
    light = np.where(inside < 6, 0.25, np.where(inside < 22, 0.95, 0.72))
    pixels[..., :3] *= light[..., None]
    pixels[..., 3] = np.clip(inside, 0, 1) * 255
    save(Image.fromarray(pixels.astype('uint8'), 'RGBA'), 'pyramidSlope')


# ---- Things

def fitted(sheet, box, size, fill=False):
    part = sheet.crop(box)
    if fill:
        return part.resize(size, Image.LANCZOS)
    part = small(part, min((size[0] - 2) / part.width, (size[1] - 2) / part.height))
    out = Image.new('RGBA', size)
    out.paste(part, ((size[0] - part.width) // 2, (size[1] - part.height) // 2))
    return out


def things():
    items = open_clear('items.webp')
    boxes = cells(items, [(0, 370, 4), (380, 680, 4), (700, 1024, 4)])
    sizes = {
        'crate': (140, 140), 'crateEmpty': (140, 140), 'coin': (68, 68), 'acorn': (80, 80),
        'pepper': (80, 80), 'firefly': (80, 80), 'fireball': (48, 48), 'bubble': (56, 56),
        'heart': (60, 56), 'heartEmpty': (60, 56), 'diamond': (116, 104), 'dust': (80, 80)
    }
    for (name, size), box in zip(sizes.items(), boxes):
        save(fitted(items, box, size, fill=name.startswith('crate')), name)

    objects = open_clear('objects.webp')
    flag, flag_up, lamp, lamp_on, boulder, slab, gate, _ = cells(objects, [(0, 560, 4), (560, 1024, 4)])
    # The pole stands in the middle of both frames
    frames('flag', objects, [(flag, 179), (flag_up, 525)], 0.6, (280, 284))
    frames('lantern', objects, [(lamp, 952), (lamp_on, 1336)], 0.4, (92, 176))
    save(fitted(objects, boulder, (304, 304)), 'boulder')
    save(fitted(objects, slab, (140, 52), fill=True), 'slab')
    save(fitted(objects, gate, (140, 140), fill=True), 'gate')
    sand = np.asarray(Image.open(ART / 'objects.webp').convert('RGB').crop((1203, 623, 1486, 908))).astype(float)
    save(Image.fromarray(seamless(sand, 1).astype('uint8')).resize((140, 140), Image.LANCZOS), 'quicksand')


# ---- Backgrounds and full-screen pictures

# Size in game units with a few spare rows for a shaking camera
VIEW = (900, 412)
BACKGROUNDS = {
    # theme: (file, first row in game units, mist, its power)
    'hills': ('bg_forest.webp', 84, (255, 255, 255), 0.0),
    'cave': ('bg_cave.jpg', 84, (112, 104, 176), 0.30),
    'desert': ('bg_desert.jpg', 89, (246, 214, 222), 0.28),
    'snow': ('bg_snow.jpg', 54, (120, 112, 190), 0.28),
    'castle': ('bg_castle.jpg', 74, (96, 150, 146), 0.28),
}


def backgrounds():
    for theme, (source, top, mist, power) in BACKGROUNDS.items():
        image = Image.open(ART / source).convert('RGB')
        unit = image.width / VIEW[0]
        image = image.crop((0, round(top * unit), image.width, round((top + VIEW[1]) * unit)))
        image = image.resize((1260, round(1260 * VIEW[1] / VIEW[0])), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.8))
        image = Image.blend(image, Image.new('RGB', image.size, mist), power)
        # Gaps in the ground look deep
        pixels = np.asarray(image).astype(float)
        rows = np.arange(image.height) * VIEW[1] / image.height
        pixels *= (1 - 0.88 * np.clip((rows - 326) / 60, 0, 1) ** 0.7)[:, None, None]
        save(Image.fromarray(pixels.astype('uint8')), f'bg_{theme}', 82)


def without_white_outline(image, box):
    """Paints over the white line around a figure with the colours next to it"""
    pixels = np.asarray(image.crop(box)).astype(float)
    white = pixels.min(2) > 178
    for axis in (0, 1):
        white = white | np.roll(white, 1, axis) | np.roll(white, -1, axis)
    known = ~white
    while not known.all():
        total, count = np.zeros_like(pixels), np.zeros(known.shape)
        for axis in (0, 1):
            for step in (1, -1):
                near = np.roll(known, step, axis)
                total += np.roll(pixels, step, axis) * near[..., None]
                count += near
        new = ~known & (count > 0)
        pixels[new] = total[new] / count[new][:, None]
        known |= new
    image.paste(Image.fromarray(pixels.astype('uint8')), box[:2])


def screens():
    # Middle row of what must stay visible: wide phones show only 640 rows
    for source, name, middle in (('menu', 'screenMenu', 555), ('win', 'screenWin', 532), ('gameover', 'screenOver', 480)):
        image = Image.open(ART / f'{source}.webp').convert('RGB').crop((0, middle - 384, 1536, middle + 384))
        if source == 'win':
            # The burr came with a white outline
            without_white_outline(image, (1036, 540, 1214, 710))
        save(image, name, 86)

    menu = Image.open(ART / 'menu.webp').convert('RGB')
    cover = menu.crop((0, 123, 1536, 987)).resize((960, 540), Image.LANCZOS)
    cover.save(HUB / 'covers/mario.webp', quality=86, method=6)
    face = menu.crop((868, 262, 1288, 682))
    for size, path in ((192, ICONS / 'icon-192.png'), (512, ICONS / 'icon-512.png'),
                       (180, ICONS / 'apple-touch-icon.png'), (96, HUB / 'icons/mario-96.png')):
        face.resize((size, size), Image.LANCZOS).save(path, optimize=True)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    parts = {part.__name__: part for part in (heroes, enemies, boss, ground, things, backgrounds, screens)}
    for part in sys.argv[1:] or parts:
        parts[part]()
