"""Cuts the drawings from ink/art into pictures for the game. Usage: python3 tools/build_art.py
Every pose gets the same frame; its hips stand in the middle and its feet on one line."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
ART, OUT = ROOT / 'art', ROOT / 'src/assets'
PANEL = (1200, 516)


def save(image, name, quality=86):
    path = OUT / f'{name}.webp'
    image.save(path, quality=quality, method=6)
    print(name, image.size, path.stat().st_size // 1024, 'KB')


def open_clear(name):
    """The picture without its green background"""
    image = Image.open(ART / name)
    if image.mode == 'RGBA':
        return image
    a = np.asarray(image.convert('RGB')).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    other = np.maximum(r, b)
    alpha = np.clip(1.08 - (g - other) / 185, 0, 1)
    alpha[alpha < 0.12] = 0
    # The green that shone through is taken out of the half-clear edges
    solid = np.maximum(alpha, 0.05)[..., None]
    back = np.array([0, 250, 0])
    color = np.clip((a - back * (1 - solid)) / solid, 0, 255)
    color[..., 1] = np.minimum(color[..., 1], np.maximum(color[..., 0], color[..., 2]) + 4)
    return Image.fromarray(np.dstack([color, alpha * 255]).astype('uint8'), 'RGBA')


def rim(image, size):
    """A white edge like on a sticker, so that dark clothes stay visible at night"""
    edge = image.getchannel('A').filter(ImageFilter.MaxFilter(size)).filter(ImageFilter.GaussianBlur(0.8))
    out = Image.new('RGBA', image.size, (255, 255, 255, 0))
    out.putalpha(edge)
    out.alpha_composite(image)
    return out


def sheet(name, poses, frame, foot, columns, edge=0):
    """poses: (picture, box, x of the hips, y of the feet). In rows, because phones refuse very wide pictures"""
    out = Image.new('RGBA', (frame[0] * columns, frame[1] * -(-len(poses) // columns)))
    for i, (picture, box, hips, feet) in enumerate(poses):
        part = picture.crop(box)
        cell = Image.new('RGBA', frame)
        x = round(frame[0] / 2 - (hips - box[0]))
        y = round(foot - (feet - box[1]))
        seen = part.getchannel('A').point(lambda v: 255 if v > 90 else 0).getbbox()
        if x + seen[0] < 0 or y + seen[1] < 0 or x + seen[2] > frame[0] or y + seen[3] > frame[1]:
            raise SystemExit(f'{name}: pose {i} does not fit in its frame')
        cell.paste(part, (x, y))
        out.paste(rim(cell, edge) if edge else cell, (i % columns * frame[0], i // columns * frame[1]))
    save(out, name)


def people():
    move, fight = open_clear('move.webp'), open_clear('fight.webp')
    sheet('hero', [
        (move, (140, 25, 380, 385), 243, 376), (move, (538, 25, 808, 385), 675, 372), (move, (935, 25, 1222, 385), 1085, 374),
        (move, (112, 395, 368, 712), 245, 702), (move, (500, 400, 848, 730), 670, 719), (move, (908, 405, 1232, 726), 1065, 712),
        (fight, (138, 25, 412, 385), 243, 376), (fight, (560, 15, 800, 385), 672, 376), (fight, (916, 28, 1232, 388), 1050, 377),
        (fight, (108, 400, 486, 738), 215, 726), (fight, (552, 384, 846, 736), 675, 726), (fight, (955, 385, 1206, 738), 1090, 726),
    ], (544, 392), 382, 4, 7)
    ink = open_clear('scribble.jpg')
    sheet('scribble', [
        (ink, (135, 40, 400, 378), 278, 368), (ink, (515, 40, 840, 378), 700, 362), (ink, (912, 55, 1275, 378), 1095, 364),
        (ink, (45, 405, 480, 728), 345, 716), (ink, (520, 400, 865, 730), 690, 720), (ink, (895, 540, 1295, 728), 1095, 712),
    ], (610, 380), 368, 3)
    blot = open_clear('blot.jpg')
    sheet('blot', [
        (blot, (190, 18, 480, 432), 285, 420), (blot, (568, 48, 1125, 415), 895, 404),
        (blot, (142, 440, 535, 848), 290, 836), (blot, (690, 480, 1092, 842), 880, 828),
    ], (690, 440), 428, 2)


def streets():
    city = Image.open(ART / 'city.jpg').convert('RGB')

    def panel(name, box, mirror=False, tint=None, power=0.0, light=1.0):
        part = city.crop(box)
        ratio = PANEL[0] / PANEL[1]
        assert abs(part.width / part.height - ratio) < 0.02, (name, part.size)
        part = part.resize(PANEL, Image.LANCZOS)
        if mirror:
            part = ImageOps.mirror(part)
        part = ImageEnhance.Brightness(part).enhance(light)
        if tint:
            grey = ImageOps.grayscale(part)
            part = Image.blend(part, ImageOps.colorize(grey, (8, 6, 20), (255, 250, 235), tint), power)
        # Printed dots in the shadows
        a = np.asarray(part).astype(float)
        yy, xx = np.mgrid[0:PANEL[1], 0:PANEL[0]]
        dots = (np.sin((xx + yy) * 0.62) * np.sin((xx - yy) * 0.62)) > 0.35
        dark = np.clip(1 - a.mean(axis=2) / 110, 0, 1)
        a *= (1 - 0.22 * dots * dark)[..., None]
        part = Image.fromarray(a.clip(0, 255).astype('uint8'))
        save(part, f'bg_{name}', 80)
        # The same place before the hero comes: a pencil sketch
        grey = ImageOps.grayscale(part.resize((600, 258), Image.LANCZOS))
        g = np.asarray(ImageOps.autocontrast(grey)).astype(float)
        soft = np.asarray(Image.fromarray(255 - g.astype('uint8')).filter(ImageFilter.GaussianBlur(5))).astype(float)
        line = np.clip(g * 255 / np.maximum(255 - soft, 1), 0, 255)
        line = 255 - (255 - line) * 0.75
        paper = np.array([246, 241, 228]) / 255
        save(Image.fromarray((line[..., None] * paper).astype('uint8')), f'sketch_{name}', 60)

    panel('street', (0, 290, 1248, 827))
    panel('alley', (388, 455, 1248, 825), True, (30, 90, 130), 0.45)
    panel('roofs', (150, 0, 1150, 430), False, (60, 60, 150), 0.25, 1.05)
    panel('fight', (0, 442, 890, 825), False, (190, 40, 50), 0.6, 1.1)
    panel('door', (380, 480, 1180, 824), True, (200, 120, 50), 0.45, 1.1)
    panel('boss', (0, 290, 1248, 827), True, (110, 40, 170), 0.65, 0.95)


if __name__ == '__main__':
    people()
    streets()
