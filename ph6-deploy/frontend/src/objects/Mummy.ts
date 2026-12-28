// src/objects/Mummy.ts
// Gopher wrapped as a mummy. When stomped it unwraps and runs away in its shorts

import Phaser from 'phaser'
import { Goomba } from './Goomba'
import {
  MUMMY_BODY_W,
  MUMMY_BODY_H,
  MUMMY_FLEE_PX,
  MUMMY_FLEE_MS,
  MUMMY_HOP_PX,
  MUMMY_HOP_MS,
  FULL_ALPHA
} from '../data/gameConfig'

export class Mummy extends Goomba {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'gopher', MUMMY_BODY_W, MUMMY_BODY_H)
  }

  stomp(): void {
    if (this.currentState === 'dead') { return }
    this.currentState = 'dead'
    // This frame looks to the right, where the gopher runs
    this.stop().setFrame(2).setFlipX(false)
    this.setVelocity(0, 0)
    ;(this.body as Phaser.Physics.Arcade.Body).enable = false

    // Harmless from here on, so tweens are enough
    this.scene.tweens.add({ targets: this, x: this.x + MUMMY_FLEE_PX, duration: MUMMY_FLEE_MS })
    this.scene.tweens.add({
      targets: this, y: this.y - MUMMY_HOP_PX, duration: MUMMY_HOP_MS, yoyo: true,
      repeat: Math.floor(MUMMY_FLEE_MS / MUMMY_HOP_MS / 2) - 1
    })
    this.scene.tweens.add({
      targets: this, alpha: 0, delay: MUMMY_FLEE_MS * 0.7, duration: MUMMY_FLEE_MS * 0.3,
      onComplete: () => { this.setActive(false).setVisible(false) }
    })
  }

  resetEnemy(): void {
    this.scene.tweens.killTweensOf(this)
    this.setAlpha(FULL_ALPHA)
    super.resetEnemy()
  }
}
