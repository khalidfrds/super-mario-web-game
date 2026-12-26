#!/usr/bin/env python3
"""Recolours the grass and stone tiles into sand and snow tiles.

Usage: python3 tools/make_tiles.py      Needs numpy and Pillow.
"""
from pathlib import Path

import numpy as np
from PIL import Image

SPRITES = Path(__file__).resolve().parent.parent / 'frontend/public/assets/sprites'
# new prefix: (source prefix, colour of the top layer, colour of the body)
THEMES = {
    'sand': ('grass', (250, 214, 120), (214, 150, 84)),
    'snow': ('stone', (246, 251, 255), (132, 178, 220)),
}


def recolour(image, prefix, top, body):
    pixels = np.asarray(image.convert('RGBA')).astype(float)
    r, g, b = pixels[..., 0], pixels[..., 1], pixels[..., 2]
    is_top = g > r + 8 if prefix == 'grass' else r > g + 8
    light = pixels[..., :3].mean(axis=2)
    for mask, colour in ((is_top, top), (~is_top, body)):
        solid = mask & (pixels[..., 3] > 0)
        if solid.any():
            # Keep the original shading around the new colour
            pixels[solid, :3] = np.outer(light[solid] / np.median(light[solid]), colour)
    return Image.fromarray(pixels.clip(0, 255).astype('uint8'))


for name, (source, top, body) in THEMES.items():
    for part in ('Left', 'Mid', 'Right', 'Center'):
        recolour(Image.open(SPRITES / f'{source}{part}.png'), source, top, body).save(SPRITES / f'{name}{part}.png')
