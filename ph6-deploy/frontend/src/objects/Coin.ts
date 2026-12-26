// src/objects/Coin.ts
// Collectible coin with spinning animation

import Phaser from 'phaser'
import { COIN_W, COIN_H, COIN_SPIN_MIN_SCALE, COIN_SPIN_DURATION_MS } from '../data/gameConfig'

export class Coin extends Phaser.Physics.Arcade.Sprite {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'coinGold')

    scene.add.existing(this)
    scene.physics.add.existing(this, true)

    const body = this.body as Phaser.Physics.Arcade.StaticBody
    body.setSize(COIN_W, COIN_H, true)

    this.play('coin_spin')
    // Static body, so squeezing the sprite does not affect the hitbox
    scene.tweens.add({
      targets: this,
      scaleX: COIN_SPIN_MIN_SCALE,
      duration: COIN_SPIN_DURATION_MS,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1
    })
  }

  collect(): void {
    this.disableBody(true, true)
  }
}
