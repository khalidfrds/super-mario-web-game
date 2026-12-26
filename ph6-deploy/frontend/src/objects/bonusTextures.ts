// src/objects/bonusTextures.ts
// Draws the fire flower, star and fireball textures in code (no image assets)

import Phaser from 'phaser'
import { FLOWER_TEXTURE, STAR_TEXTURE, FIREBALL_TEXTURE } from '../data/gameConfig'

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
  g.destroy()
}
