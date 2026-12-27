"""Cuts the drawings in art/ into game textures in src/assets/. Needs Pillow and numpy.

Run from the project folder: python3 tools/build_art.py, or only a part: python3 tools/build_art.py enemies
"""
import random
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ART, OUT = ROOT / 'art', ROOT / 'src' / 'assets'
WINDOW_GROUPS = 4


def save(image, name, quality=88):
    image.save(OUT / f'{name}.webp', quality=quality, method=6)
    print(name, image.size, (OUT / f'{name}.webp').stat().st_size // 1024, 'KB')


# ---- Ninja: four poses on equal frames, lined up by the head
FRAME_W, FRAME_H, HEAD_X, FOOT_Y = 330, 270, 228, 262
#        left  right  head centre  feet line
POSES = [(83, 215, 165, 493), (334, 625, 553, 498), (703, 987, 923, 488), (1056, 1364, 1274, 462)]


def ninja(source, name):
    sheet = Image.open(ART / source).convert('RGBA')
    out = Image.new('RGBA', (FRAME_W * 4, FRAME_H))
    for i, (x0, x1, head, foot) in enumerate(POSES):
        pose = sheet.crop((x0 - 2, 200, x1 + 2, 505))
        frame = Image.new('RGBA', (FRAME_W, FRAME_H + 60))
        frame.paste(pose, (HEAD_X - (head - x0 + 2), FOOT_Y - (foot - 200) + 30))
        frame = frame.crop((0, 30, FRAME_W, 30 + FRAME_H))
        # Light rim: the dark suit would get lost against dark houses
        alpha = frame.getchannel('A')
        rim = Image.new('RGBA', frame.size, (150, 190, 255, 255))
        rim.putalpha(alpha.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(0.8)).point(lambda v: int(v * .9)))
        out.paste(Image.alpha_composite(rim, frame), (i * FRAME_W, 0))
    save(out, name)


# ---- Enemies: poses on equal frames, turned to face the runner
def poses(source, name, size, anchor, cells, rim=None):
    """cells: (box of the pose, x of the head or body, y of the ground line, boxes to wipe)"""
    sheet = Image.open(ART / source).convert('RGBA')
    width, height = size
    out = Image.new('RGBA', (width * len(cells), height))
    for i, (box, middle, ground, wipe) in enumerate(cells):
        part = sheet.copy()
        for area in wipe:
            part.paste((0, 0, 0, 0), area)
        part = part.crop(box)
        frame = Image.new('RGBA', size)
        frame.paste(part, (anchor[0] - (middle - box[0]), anchor[1] - (ground - box[1])))
        if rim:
            edge = Image.new('RGBA', size, rim + (255,))
            edge.putalpha(frame.getchannel('A').filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(0.8)))
            frame = Image.alpha_composite(edge, frame)
        out.paste(frame.transpose(Image.FLIP_LEFT_RIGHT), (i * width, 0))
    save(out, name)


def enemies():
    # Walk, walk, run, swing, switched off. The club of the runner and the arm behind it share a few columns
    poses('robots.webp', 'robot', (300, 392), (150, 386), [
        ((30, 245, 290, 600), 150, 592, []), ((295, 245, 546, 600), 408, 592, []),
        ((548, 260, 820, 600), 715, 592, [(806, 200, 830, 335)]),
        ((806, 208, 1056, 600), 955, 592, [(800, 335, 819, 500)]), ((1068, 350, 1316, 615), 1195, 609, [])])
    # Calm, angry, broken
    poses('drones.webp', 'drone', (490, 400), (245, 200), [
        ((12, 190, 441, 575), 257, 375, []), ((443, 190, 866, 575), 688, 375, []), ((866, 180, 1310, 575), 1118, 375, [])])
    # Run, run, jump, throw
    poses('rival.webp', 'rival', (310, 292), (205, 280), [
        ((28, 270, 298, 546), 225, 541, []), ((340, 270, 612, 546), 533, 540, []),
        ((655, 220, 932, 502), 842, 488, []), ((932, 270, 1213, 546), 1123, 541, [])], (190, 120, 255))
    rival = Image.open(ART / 'rival.webp').convert('RGBA').crop((1214, 346, 1314, 414))
    save(rival.transpose(Image.FLIP_LEFT_RIGHT), 'rivalStar')
    star = Image.open(ART / 'items.webp').convert('RGBA').crop((46, 274, 268, 496))
    save(star.resize((112, 112), Image.LANCZOS), 'star')


# ---- Friends of the story, their faces, and the Shadow as a runner
def friends():
    sheet = Image.open(ART / 'cast.webp').convert('RGBA')
    items = Image.open(ART / 'items.webp').convert('RGBA')

    def cut(source, box, name, height):
        part = source.crop(box)
        save(part.resize((round(part.width * height / part.height), height), Image.LANCZOS), name)

    def face(source, box, name):
        """A round portrait for the conversations"""
        size = 168
        picture = Image.new('RGBA', (size, size), (74, 62, 140, 255))
        picture.alpha_composite(source.crop(box).resize((size, size), Image.LANCZOS))
        yy, xx = np.mgrid[0:size, 0:size] - (size - 1) / 2
        picture.putalpha(Image.fromarray((np.clip(size / 2 - np.hypot(yy, xx), 0, 1) * 255).astype('uint8')))
        save(picture, name)

    cut(sheet, (894, 298, 1082, 616), 'granny', 240)
    cut(sheet, (1133, 329, 1270, 618), 'boy', 220)
    cut(sheet, (574, 152, 858, 590), 'shadow', 400)
    face(sheet, (922, 298, 1062, 438), 'grannyFace')
    face(sheet, (1133, 329, 1247, 443), 'boyFace')
    face(sheet, (664, 190, 864, 390), 'shadowFace')
    cut(items, (308, 296, 572, 508), 'kittenRun', 130)
    cut(items, (610, 262, 814, 520), 'kittenSit', 150)
    cut(items, (1048, 230, 1318, 552), 'lanternOn', 180)
    for color in ('blue', 'red'):
        face(Image.open(ART / f'ninja_{color}.webp').convert('RGBA'), (100, 246, 226, 372), f'{color}Face')

    # The Shadow has one drawing: leaning it makes the poses
    shadow = sheet.crop((574, 152, 858, 590))
    shadow = shadow.resize((round(shadow.width * 236 / shadow.height), 236), Image.LANCZOS)
    out = Image.new('RGBA', (FRAME_W * 4, FRAME_H))
    for i, lean in enumerate((0, -9, -13, -20)):
        pose = shadow.rotate(lean, Image.BICUBIC, expand=True)
        frame = Image.new('RGBA', (FRAME_W, FRAME_H))
        frame.alpha_composite(pose, (max(0, 204 - pose.width // 2), max(0, FOOT_Y - 8 - pose.height)))
        out.paste(frame, (i * FRAME_W, 0))
    save(out, 'ninja_shadow')


# ---- City: houses without sky, windows off, and windows as separate layers
def city():
    rgb = np.array(Image.open(ART / 'city.jpg').convert('RGB')).astype(int)
    h, w, _ = rgb.shape
    top = 250
    # Far houses first, then near ones: (x0, x1, y of the roof)
    far = [(56, 168, 337), (173, 243, 358), (247, 336, 360), (678, 746, 257), (751, 846, 291),
           (850, 958, 280), (866, 940, 269), (963, 1078, 301), (1082, 1191, 332), (618, 674, 455)]
    near = [(0, 161, 373), (166, 354, 409), (358, 508, 321), (512, 619, 393), (624, 748, 496),
            (753, 918, 356), (921, 1040, 409), (1041, 1182, 384), (1188, 1350, 392), (1354, 1408, 393),
            # Boxes on the roofs
            (18, 52, 360), (123, 137, 356), (188, 236, 401), (276, 327, 393), (376, 491, 310), (530, 556, 384),
            (646, 673, 486), (678, 710, 482), (771, 818, 346), (860, 899, 346), (946, 977, 401), (1005, 1021, 396),
            (1062, 1119, 373), (1209, 1245, 380), (1251, 1259, 374)]
    mask = np.zeros((h, w), bool)
    for x0, x1, y in far + near:
        mask[y:, x0:x1] = True
    mask[615:, :] = True
    # Water towers and aerials: darker than the sky around them
    luma = rgb.sum(2)
    for x0, x1, y0, y1 in ((572, 602, 348, 394), (1295, 1323, 338, 393), (455, 459, 264, 311), (401, 405, 289, 311),
                           (1024, 1029, 268, 302), (876, 881, 237, 270), (836, 840, 318, 357), (979, 984, 368, 409)):
        area = luma[y0:y1, x0:x1]
        mask[y0:y1, x0:x1] |= area < np.median(luma[y0:y1, x0 - 8:x0 - 3]) - 40
    alpha = Image.fromarray((mask * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.6))

    # Lit windows are the only bright saturated spots on the houses
    spread = rgb.max(2) - rgb.min(2)
    lit = mask & (rgb.max(2) > 175) & (spread > 60)
    grown = np.array(Image.fromarray((lit * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5))) > 0
    base = rgb.copy()
    base[grown] = (52, 34, 92)
    houses = Image.fromarray(base.astype('uint8')).convert('RGBA')
    houses.putalpha(alpha)
    save(houses.crop((0, top, w, h)), 'houses', 90)

    # Every window on a near house, found by its regular grid of lighter squares
    dark = np.array(Image.fromarray(base.astype('uint8')).convert('L')).astype(float)
    soft = np.array(Image.fromarray(base.astype('uint8')).convert('L').filter(ImageFilter.BoxBlur(9))).astype(float)
    spot = ((dark - soft) > 4) & mask | grown
    seen = np.zeros_like(spot)
    windows = []
    for y in range(300, h - 2):
        for x in range(1, w - 1):
            if not spot[y, x] or seen[y, x]:
                continue
            stack, cells = [(y, x)], []
            seen[y, x] = True
            while stack:
                cy, cx = stack.pop()
                cells.append((cy, cx))
                for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                    if 0 <= ny < h and 0 <= nx < w and spot[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        stack.append((ny, nx))
            ys, xs = [c[0] for c in cells], [c[1] for c in cells]
            cw, ch = max(xs) - min(xs) + 1, max(ys) - min(ys) + 1
            if 6 <= cw <= 15 and 8 <= ch <= 17:
                windows.append(((min(xs) + max(xs)) // 2, (min(ys) + max(ys)) // 2))
    print('windows', len(windows))
    rng = random.Random(4)
    rng.shuffle(windows)
    colours = [(255, 206, 104), (255, 206, 104), (255, 226, 150), (92, 220, 255), (255, 112, 200)]
    windows = windows[:int(len(windows) * .8)]
    for g in range(WINDOW_GROUPS):
        layer = Image.new('RGBA', (w, h))
        for x, y in windows[g::WINDOW_GROUPS]:
            layer.paste(rng.choice(colours) + (255,), (x - 4, y - 5, x + 5, y + 6))
        glow = layer.filter(ImageFilter.GaussianBlur(5))
        save(Image.alpha_composite(glow, layer).crop((0, top, w, h)), f'windows{g}', 80)

    # Moon: the houses hide its lower edge, so that part is mirrored from the top
    cx, cy, r = 985, 197, 101
    box = rgb[cy - r - 1:cy + r + 1, cx - r - 1:cx + r + 1].copy()
    size = box.shape[0]
    hidden = mask[cy - r - 1:cy + r + 1, cx - r - 1:cx + r + 1]
    hidden = np.array(Image.fromarray((hidden * 255).astype('uint8')).filter(ImageFilter.MaxFilter(7))) > 0
    box[hidden] = box[::-1][hidden]
    moon = Image.fromarray(box.astype('uint8')).convert('RGBA')
    yy, xx = np.mgrid[0:size, 0:size] - (size - 1) / 2
    disc = np.clip(r - 1 - np.hypot(yy, xx), 0, 1)
    moon.putalpha(Image.fromarray((disc * 255).astype('uint8')))
    save(moon, 'moon', 92)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    parts = {'ninjas': lambda: (ninja('ninja_blue.webp', 'ninja_blue'), ninja('ninja_red.webp', 'ninja_red')),
             'enemies': enemies, 'friends': friends, 'city': city}
    for part in sys.argv[1:] or parts:
        parts[part]()
