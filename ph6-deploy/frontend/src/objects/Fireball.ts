// src/objects/Fireball.ts
// Bouncing projectile thrown by the player with the fire power

import Phaser from 'phaser'
import {
  FIREBALL_SIZE,
  FIREBALL_SPIN,
  ART_SCALE,
  FIREBALL_SPEED,
  FIREBALL_BOUNCE_VELOCITY,
  FIREBALL_LIFETIME_MS
} from '../data/gameConfig'

export class Fireball extends Phaser.Physics.Arcade.Sprite {
  private lifetime: number = FIREBALL_LIFETIME_MS

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'fireball')
    this.setScale(ART_SCALE)
    scene.add.existing(this)
  }

  // Call after adding to a physics group: the group creates and resets the body
  launch(direction: number): void {
    this.setBodySize(FIREBALL_SIZE / ART_SCALE, FIREBALL_SIZE / ART_SCALE)
    this.setVelocity(direction * FIREBALL_SPEED, 0)
    this.setAngularVelocity(direction * FIREBALL_SPIN)
  }

  update(_time: number, delta: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body
    this.lifetime -= delta

    if (this.lifetime <= 0 || body.blocked.left || body.blocked.right) {
      this.destroy()
      return
    }
    if (body.blocked.down || body.touching.down) {
      this.setVelocityY(FIREBALL_BOUNCE_VELOCITY)
    }
  }
}
