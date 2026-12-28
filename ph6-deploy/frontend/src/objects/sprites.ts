// src/objects/sprites.ts
// Characters stand on the bottom edge of their frames with the body in the middle

import Phaser from 'phaser'
import { ART_SCALE, CENTER_ORIGIN } from '../data/gameConfig'

// Hitbox of the given size in game units at the feet of the sprite
export function standBody(sprite: Phaser.Physics.Arcade.Sprite, width: number, height: number): void {
  const body = sprite.body as Phaser.Physics.Arcade.Body
  const w = width / sprite.scaleX
  const h = height / sprite.scaleY
  body.setSize(w, h, false)
  body.setOffset((sprite.width - w) * CENTER_ORIGIN, sprite.height - h)
}

const PUFF_MS = 350

// Small cloud where an enemy has disappeared
export function puff(scene: Phaser.Scene, x: number, y: number): void {
  const cloud = scene.add.image(x, y, 'dust').setScale(ART_SCALE * 0.6)
  scene.tweens.add({
    targets: cloud, scale: ART_SCALE * 1.4, alpha: 0, duration: PUFF_MS, onComplete: () => { cloud.destroy() }
  })
}
