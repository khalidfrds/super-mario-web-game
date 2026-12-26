// src/objects/bonusTextures.ts
// Draws the fire flower, star, fireball and boss textures in code (no image assets)

import Phaser from 'phaser'
import {
  FLOWER_TEXTURE,
  STAR_TEXTURE,
  FIREBALL_TEXTURE,
  BOSS_TEXTURE,
  BOSS_ANGRY_TEXTURE,
  BOSS_ORB_TEXTURE
} from '../data/gameConfig'

const ITEM_SIZE = 48
const FIREBALL_SIZE = 16

export function createBonusTextures(scene: Phaser.Scene): void {
  const g = scene.make.graphics({}, false)
  const mid = ITEM_SIZE / 2

  // Flower: stem, leaves, petals, face
  g.fillStyle(0x2e9e4f).fillRect(mid - 3, 26, 6, 22)
  g.fillEllipse(mid - 10, 40, 18, 9).fillEllipse(mid + 10, 40, 18, 9)
  g.fillStyle(0xe8432e).fillEllipse(mid, 16, 44, 30)
  g.fillStyle(0xffb52e).fillEllipse(mid, 16, 32, 21)
  g.fillStyle(0xfff6d8).fillEllipse(mid, 16, 20, 13)
  g.fillStyle(0x222222).fillRect(mid - 5, 12, 3, 7).fillRect(mid + 2, 12, 3, 7)
  g.generateTexture(FLOWER_TEXTURE, ITEM_SIZE, ITEM_SIZE)

  // Star
  const points: Phaser.Math.Vector2[] = []
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? 23 : 11
    const angle = -Math.PI / 2 + i * Math.PI / 5
    points.push(new Phaser.Math.Vector2(
      mid + Math.cos(angle) * radius,
      mid + 1 + Math.sin(angle) * radius
    ))
  }
  g.clear().fillStyle(0xffd93b).fillPoints(points, true)
  g.lineStyle(2, 0xd98e00).strokePoints(points, true, true)
  g.fillStyle(0x222222).fillRect(mid - 6, 20, 3, 8).fillRect(mid + 3, 20, 3, 8)
  g.generateTexture(STAR_TEXTURE, ITEM_SIZE, ITEM_SIZE)

  // Fireball
  const r = FIREBALL_SIZE / 2
  g.clear().fillStyle(0xe8432e).fillCircle(r, r, r)
  g.fillStyle(0xffb52e).fillCircle(r, r, r * 0.65)
  g.fillStyle(0xfff6d8).fillCircle(r, r, r * 0.3)
  g.generateTexture(FIREBALL_TEXTURE, FIREBALL_SIZE, FIREBALL_SIZE)

  // Boss orb
  g.clear().fillStyle(0x5b1f8a).fillCircle(13, 13, 13)
  g.fillStyle(0xb04be0).fillCircle(13, 13, 9)
  g.fillStyle(0xf0c8ff).fillCircle(10, 10, 4)
  g.generateTexture(BOSS_ORB_TEXTURE, 26, 26)

  drawBoss(g, BOSS_TEXTURE, false)
  drawBoss(g, BOSS_ANGRY_TEXTURE, true)
  g.destroy()
}

// Slime King, facing left: crown, dome body, drips, eyes and mouth
function drawBoss(g: Phaser.GameObjects.Graphics, key: string, angry: boolean): void {
  g.clear()
  g.fillStyle(0xffc92e)
  g.fillRect(36, 18, 48, 14)
  g.fillTriangle(36, 20, 36, 2, 52, 20)
  g.fillTriangle(48, 20, 60, 0, 72, 20)
  g.fillTriangle(68, 20, 84, 2, 84, 20)
  g.fillStyle(0xe8432e).fillCircle(60, 24, 4)

  g.fillStyle(angry ? 0xa3265f : 0x7a3bb5)
  g.fillEllipse(60, 74, 104, 96)
  g.fillRoundedRect(4, 74, 112, 36, 16)
  g.fillStyle(angry ? 0xc94a80 : 0x9a5cd6).fillEllipse(42, 50, 34, 16)

  g.fillStyle(0xffffff).fillEllipse(36, 66, 22, 24).fillEllipse(68, 66, 22, 24)
  g.fillStyle(0x1a1a2e).fillCircle(32, 68, 5).fillCircle(64, 68, 5)
  // Brows
  g.lineStyle(6, 0x35124f)
  g.lineBetween(22, angry ? 48 : 52, 46, angry ? 60 : 53)
  g.lineBetween(82, angry ? 48 : 52, 58, angry ? 60 : 53)
  // Mouth
  g.fillStyle(0x35124f)
  if (angry) {
    g.fillEllipse(52, 94, 40, 20)
    g.fillStyle(0xffffff).fillTriangle(38, 87, 48, 87, 43, 95).fillTriangle(56, 87, 66, 87, 61, 95)
  } else {
    g.fillRoundedRect(34, 90, 36, 6, 3)
  }
  g.generateTexture(key, 120, 110)
}
