// src/objects/Backdrop.ts
// Two parallax layers behind the level, drawn in code (no image assets needed)

import Phaser from 'phaser'
import { BackdropTheme } from '../types'
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  BACKDROP_TILE_W,
  BACKDROP_DEPTH,
  BACKDROP_FAR_FACTOR,
  BACKDROP_NEAR_FACTOR,
  BACKDROP_COLORS,
  BACKDROP_CLOUDS,
  BACKDROP_HILLS_FAR,
  BACKDROP_HILLS_NEAR,
  BACKDROP_SPIKES_FAR,
  BACKDROP_SPIKES_NEAR,
  BACKDROP_TOWERS_FAR,
  BACKDROP_TOWERS_NEAR,
  BACKDROP_BATTLEMENT
} from '../data/gameConfig'

type Layer = 'far' | 'near'

export class Backdrop {
  private readonly scene: Phaser.Scene
  private readonly far: Phaser.GameObjects.TileSprite
  private readonly near: Phaser.GameObjects.TileSprite

  constructor(scene: Phaser.Scene, theme: BackdropTheme) {
    this.scene = scene
    this.far = this.createLayer(theme, 'far')
    this.near = this.createLayer(theme, 'near')
  }

  update(): void {
    const scrollX = this.scene.cameras.main.scrollX
    this.far.tilePositionX = scrollX * BACKDROP_FAR_FACTOR
    this.near.tilePositionX = scrollX * BACKDROP_NEAR_FACTOR
  }

  destroy(): void {
    this.far.destroy()
    this.near.destroy()
  }

  private createLayer(theme: BackdropTheme, layer: Layer): Phaser.GameObjects.TileSprite {
    const key = 'backdrop_' + theme + '_' + layer
    if (!this.scene.textures.exists(key)) {
      const g = this.scene.make.graphics({}, false)
      g.fillStyle(BACKDROP_COLORS[theme][layer])
      this.drawShapes(g, theme, layer)
      g.generateTexture(key, BACKDROP_TILE_W, GAME_HEIGHT)
      g.destroy()
    }
    return this.scene.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, key)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(BACKDROP_DEPTH)
  }

  private drawShapes(g: Phaser.GameObjects.Graphics, theme: BackdropTheme, layer: Layer): void {
    const isFar = layer === 'far'

    if (theme === 'hills') {
      const hills = isFar ? BACKDROP_HILLS_FAR : BACKDROP_HILLS_NEAR
      hills.forEach((h) => { g.fillCircle(h.x, GAME_HEIGHT + h.r - h.top, h.r) })
      if (isFar) {
        g.fillStyle(BACKDROP_COLORS.cloud)
        BACKDROP_CLOUDS.forEach((c) => {
          g.fillCircle(c.x - c.r, c.y, c.r * 0.7)
          g.fillCircle(c.x, c.y - c.r * 0.3, c.r)
          g.fillCircle(c.x + c.r, c.y, c.r * 0.7)
        })
      }
    } else if (theme === 'cave') {
      const spikes = isFar ? BACKDROP_SPIKES_FAR : BACKDROP_SPIKES_NEAR
      spikes.forEach((s) => {
        g.fillTriangle(s.x - s.w, 0, s.x + s.w, 0, s.x, s.h)
        g.fillTriangle(s.x - s.w, GAME_HEIGHT, s.x + s.w, GAME_HEIGHT, s.x, GAME_HEIGHT - s.h)
      })
    } else {
      const towers = isFar ? BACKDROP_TOWERS_FAR : BACKDROP_TOWERS_NEAR
      towers.forEach((t) => {
        g.fillRect(t.x, GAME_HEIGHT - t.h, t.w, t.h)
        for (let x = t.x; x < t.x + t.w; x += BACKDROP_BATTLEMENT * 2) {
          g.fillRect(x, GAME_HEIGHT - t.h - BACKDROP_BATTLEMENT, BACKDROP_BATTLEMENT, BACKDROP_BATTLEMENT)
        }
      })
    }
  }
}
