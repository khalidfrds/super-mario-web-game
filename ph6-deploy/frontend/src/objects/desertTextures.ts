// src/objects/desertTextures.ts
// Draws everything special about the desert level in code (no image assets)

import Phaser from 'phaser'
import {
  TILE_SIZE,
  SNAKE_HIDDEN_TEXTURE,
  SNAKE_TEXTURE,
  MUMMY_TEXTURE,
  MUMMY_STEP_TEXTURE,
  MUMMY_BARE_TEXTURE,
  DIAMOND_TEXTURE,
  BOULDER_TEXTURE,
  BOULDER_RADIUS,
  SLAB_TEXTURE,
  SLAB_HEIGHT,
  QUICKSAND_TEXTURE,
  PYRAMID_WALL_TEXTURE,
  SAND_GRAIN_TEXTURE
} from '../data/gameConfig'

export function createDesertTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists(SNAKE_TEXTURE)) { return }
  const g = scene.make.graphics({}, false)
  drawSnake(g)
  drawMummy(g, MUMMY_TEXTURE, 0)
  drawMummy(g, MUMMY_STEP_TEXTURE, 5)
  drawBareMummy(g)
  drawDiamond(g)
  drawBoulder(g)
  drawScenery(g)
  g.destroy()
}

function drawSnake(g: Phaser.GameObjects.Graphics): void {
  // Hidden: a mound with two eyes
  g.fillStyle(0xe0a85e).fillEllipse(24, 58, 44, 16)
  g.fillStyle(0xffffff).fillCircle(17, 48, 6).fillCircle(31, 48, 6)
  g.fillStyle(0xc0182b).fillCircle(16, 48, 3).fillCircle(30, 48, 3)
  g.generateTexture(SNAKE_HIDDEN_TEXTURE, 48, 60)

  // Up, facing left
  g.clear().lineStyle(14, 0x2f9e5a)
  g.beginPath().moveTo(30, 60).lineTo(34, 46).lineTo(24, 34).lineTo(26, 16).strokePath()
  g.fillStyle(0x2f9e5a).fillCircle(34, 46, 7).fillCircle(24, 34, 7)
  g.fillStyle(0xf2d15c).fillRect(27, 50, 9, 4).fillRect(20, 36, 9, 4).fillRect(21, 26, 9, 4)
  g.fillStyle(0x37b86a).fillEllipse(22, 13, 32, 22)
  g.fillStyle(0xffffff).fillCircle(17, 9, 5).fillCircle(27, 9, 5)
  g.fillStyle(0x1a1a2e).fillCircle(16, 9, 2.5).fillCircle(26, 9, 2.5)
  g.lineStyle(2, 0xe8432e).lineBetween(7, 17, 0, 20).lineBetween(3, 18, 1, 15)
  g.fillStyle(0xffffff).fillTriangle(12, 20, 16, 20, 14, 26)
  g.generateTexture(SNAKE_TEXTURE, 48, 60)
}

function drawMummy(g: Phaser.GameObjects.Graphics, key: string, step: number): void {
  g.clear().fillStyle(0xd9cfae)
  g.fillRect(12, 44, 8, 14 - step).fillRect(24, 44, 8, 9 + step)
  g.fillRoundedRect(9, 18, 26, 30, 6)
  // Arms stretched forward (left)
  g.fillRect(0, 24 - step * 0.6, 16, 7).fillRect(0, 32 + step * 0.4, 16, 7)
  g.fillRoundedRect(8, 0, 28, 22, 9)
  g.lineStyle(2, 0xa3946a)
  for (let y = 5; y < 46; y += 7) { g.lineBetween(10, y, 34, y + 3) }
  g.fillStyle(0x2a2117).fillRect(10, 8, 20, 7)
  g.fillStyle(0xffe066).fillCircle(15, 11, 2.5).fillCircle(24, 11, 2.5)
  // Loose end of the bandage
  g.lineStyle(3, 0xd9cfae).lineBetween(34, 6, 43, 14 + step)
  g.generateTexture(key, 44, 58)
}

// Unwrapped: a small embarrassed fellow in spotted shorts
function drawBareMummy(g: Phaser.GameObjects.Graphics): void {
  g.clear().fillStyle(0x9ccf8a)
  g.fillRect(12, 40, 6, 14).fillRect(24, 40, 6, 14)
  g.fillRoundedRect(11, 20, 20, 20, 5)
  g.fillRect(4, 8, 5, 20).fillRect(33, 8, 5, 20)
  g.fillCircle(21, 12, 12)
  g.fillStyle(0xe8432e).fillRect(10, 34, 22, 11)
  g.fillStyle(0xffffff).fillCircle(15, 38, 2).fillCircle(22, 41, 2).fillCircle(28, 37, 2)
  g.fillCircle(16, 10, 5).fillCircle(26, 10, 5)
  g.fillStyle(0x1a1a2e).fillCircle(16, 10, 2).fillCircle(26, 10, 2).fillEllipse(21, 19, 7, 5)
  g.generateTexture(MUMMY_BARE_TEXTURE, 42, 54)
}

function drawDiamond(g: Phaser.GameObjects.Graphics): void {
  g.clear().fillStyle(0x4fd8f5)
  g.fillTriangle(0, 18, 56, 18, 28, 52).fillRect(12, 2, 32, 16)
  g.fillTriangle(0, 18, 12, 2, 12, 18).fillTriangle(56, 18, 44, 2, 44, 18)
  g.fillStyle(0xb5f3ff).fillTriangle(12, 2, 28, 2, 18, 18).fillTriangle(18, 18, 38, 18, 28, 52)
  g.fillStyle(0xffffff).fillTriangle(6, 16, 12, 6, 14, 16)
  g.generateTexture(DIAMOND_TEXTURE, 56, 54)
}

function drawBoulder(g: Phaser.GameObjects.Graphics): void {
  const r = BOULDER_RADIUS
  g.clear().fillStyle(0x5f5348).fillCircle(r, r, r)
  g.fillStyle(0x8c7b69).fillCircle(r, r, r - 5)
  g.fillStyle(0xa39180).fillEllipse(r - 18, r - 26, 56, 34)
  g.fillStyle(0x6f6154).fillCircle(r + 28, r + 8, 13).fillCircle(r - 30, r + 24, 10).fillCircle(r + 6, r - 40, 8)
  g.lineStyle(4, 0x5f5348)
  g.lineBetween(r - 10, r + 60, r + 4, r + 30).lineBetween(r + 4, r + 30, r - 8, r + 8)
  g.lineBetween(r + 40, r - 40, r + 18, r - 20)
  g.generateTexture(BOULDER_TEXTURE, r * 2, r * 2)
}

function drawScenery(g: Phaser.GameObjects.Graphics): void {
  // Cracked slab
  g.clear().fillStyle(0xb98a55).fillRoundedRect(1, 0, TILE_SIZE - 2, SLAB_HEIGHT, 4)
  g.fillStyle(0xe3bd84).fillRect(3, 1, TILE_SIZE - 6, 6)
  g.lineStyle(2, 0x6b4a28)
  g.lineBetween(20, 0, 27, 12).lineBetween(27, 12, 22, SLAB_HEIGHT)
  g.lineBetween(48, 0, 43, 10).lineBetween(43, 10, 52, SLAB_HEIGHT)
  g.generateTexture(SLAB_TEXTURE, TILE_SIZE, SLAB_HEIGHT)

  // Quicksand: darker than the ground, with swirls
  g.clear().fillStyle(0xa8743c).fillRect(0, 6, TILE_SIZE, TILE_SIZE)
  g.fillEllipse(TILE_SIZE / 2, 7, TILE_SIZE / 2, 12)
  g.lineStyle(3, 0x7d5226)
  g.strokeEllipse(24, 26, 30, 9).strokeEllipse(24, 26, 14, 4).strokeEllipse(48, 48, 30, 9)
  g.generateTexture(QUICKSAND_TEXTURE, TILE_SIZE, TILE_SIZE)

  // Pyramid wall: bricks and a few signs
  const w = TILE_SIZE * 4
  g.clear().fillStyle(0x4b3526).fillRect(0, 0, w, w)
  g.lineStyle(2, 0x3a281c)
  for (let row = 0; row < 8; row++) {
    const y = row * TILE_SIZE / 2
    g.lineBetween(0, y, w, y)
    for (let x = row % 2 * TILE_SIZE / 2; x < w; x += TILE_SIZE) { g.lineBetween(x, y, x, y + TILE_SIZE / 2) }
  }
  g.lineStyle(3, 0x8a6a3f)
  // Eye, bird, waves and sun
  g.strokeEllipse(50, 122, 36, 18).strokeCircle(50, 122, 5).lineBetween(44, 131, 38, 144)
  g.strokeTriangle(112, 130, 142, 112, 138, 132).lineBetween(126, 132, 126, 144)
  for (let i = 0; i < 3; i++) { g.lineBetween(180 + i * 12, 118, 186 + i * 12, 126).lineBetween(186 + i * 12, 126, 192 + i * 12, 118) }
  g.strokeCircle(248, 124, 10).lineBetween(248, 106, 248, 110).lineBetween(248, 138, 248, 142)
  g.generateTexture(PYRAMID_WALL_TEXTURE, w, w)

  g.clear().fillStyle(0xe8c078).fillRect(0, 0, 4, 4)
  g.generateTexture(SAND_GRAIN_TEXTURE, 4, 4)
}
