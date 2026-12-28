// src/objects/Backdrop.ts
// Background picture that moves slower than the level

import Phaser from 'phaser'
import { BackdropTheme } from '../types'
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  BACKDROP_W,
  BACKDROP_H,
  BACKDROP_DEPTH,
  BACKDROP_FACTOR,
  CENTER_ORIGIN
} from '../data/gameConfig'

export class Backdrop {
  private readonly scene: Phaser.Scene
  private readonly parts: Phaser.GameObjects.Image[] = []
  // The edges of the forest picture match. The others are joined with their mirrored copies
  private readonly isMirrored: boolean

  constructor(scene: Phaser.Scene, theme: BackdropTheme) {
    this.scene = scene
    this.isMirrored = theme !== 'hills'
    const count = Math.ceil(GAME_WIDTH / BACKDROP_W) + 1
    for (let i = 0; i < count; i++) {
      this.parts.push(scene.add.image(0, (GAME_HEIGHT - BACKDROP_H) * CENTER_ORIGIN, 'bg_' + theme)
        .setOrigin(0)
        // One unit wider, so that no gap shows between the parts
        .setDisplaySize(BACKDROP_W + 1, BACKDROP_H)
        .setScrollFactor(0)
        .setDepth(BACKDROP_DEPTH))
    }
    this.update()
  }

  update(): void {
    const shift = this.scene.cameras.main.scrollX * BACKDROP_FACTOR
    const first = Math.floor(shift / BACKDROP_W)
    this.parts.forEach((part, i) => {
      part.setX((first + i) * BACKDROP_W - shift)
      part.setFlipX(this.isMirrored && (first + i) % 2 === 1)
    })
  }

  destroy(): void {
    this.parts.forEach((part) => { part.destroy() })
  }
}
