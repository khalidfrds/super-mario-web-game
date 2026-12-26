import Phaser from 'phaser'
import type { View } from './view'

const HOUSES = { height: 454 }
const WINDOW_LAYERS = 4

/** The night behind the roofs. `setGlow` takes it from grey and dark to neon. */
export class City {
  private readonly dark: Phaser.GameObjects.Image
  private readonly bright: Phaser.GameObjects.Image
  private readonly halo: Phaser.GameObjects.Image
  private readonly moon: Phaser.GameObjects.Image
  private readonly layers: Phaser.GameObjects.TileSprite[]
  private readonly depths: Phaser.GameObjects.Rectangle
  private readonly rain: Phaser.GameObjects.TileSprite
  private glow = -1; private size = 1

  constructor(scene: Phaser.Scene) {
    const image = (key: string): Phaser.GameObjects.Image => scene.add.image(0, 0, key).setScrollFactor(0).setDepth(-20)
    this.dark = image('skyDark').setOrigin(0)
    this.bright = image('skyBright').setOrigin(0)
    this.halo = image('glow')
    this.moon = image('moon')
    this.layers = ['houses', ...Array.from({ length: WINDOW_LAYERS }, (_, i) => `windows${i}`)].map((key) =>
      scene.add.tileSprite(0, 0, 10, HOUSES.height, key).setOrigin(0, 1).setScrollFactor(0).setDepth(-18))
    this.depths = scene.add.rectangle(0, 0, 10, 10, 0x0a061c).setOrigin(0).setScrollFactor(0).setDepth(-17)
    this.rain = scene.add.tileSprite(0, 0, 10, 10, 'rain').setOrigin(0).setScrollFactor(0).setDepth(30).setAlpha(0.35)
    this.setGlow(0)
  }

  layout(view: View, moon = { x: 0.7, y: view.portrait ? view.ground - 320 : view.h * 0.24 }): void {
    for (const sky of [this.dark, this.bright]) { sky.setDisplaySize(view.w, view.h) }
    // The skyline stands behind the roofs and leaves the moon free
    const bottom = view.ground + (view.portrait ? 150 : 95)
    this.size = view.portrait ? 1 : 0.8
    for (const layer of this.layers) {
      layer.setPosition(0, bottom).setScale(this.size).setSize(Math.ceil(view.w / this.size), HOUSES.height - 3)
      // Skips the first rows: the lower edge of the picture would show through there as a thin line
      layer.tilePositionY = 1.5
    }
    // Between the houses it is dark all the way down
    this.depths.setPosition(0, bottom - 1).setSize(view.w, Math.max(1, view.h - bottom + 2))
    const moonX = view.w * moon.x
    const moonY = moon.y
    this.moon.setPosition(moonX, moonY).setDisplaySize(130, 130)
    this.halo.setPosition(moonX, moonY).setDisplaySize(340, 340)
    this.rain.setSize(view.w, view.h)
  }

  setGlow(glow: number): void {
    if (Math.abs(glow - this.glow) < 0.002) { return }
    this.glow = glow
    this.bright.setAlpha(glow)
    this.halo.setAlpha(0.1 + glow * 0.4)
    this.moon.setTint(this.mix(0x8d8ba0, 0xffffff, glow))
    this.layers[0].setTint(this.mix(0x6f6c86, 0xffffff, glow))
    this.layers.slice(1).forEach((layer, i) => {
      layer.setAlpha(Phaser.Math.Clamp(glow * WINDOW_LAYERS - i, 0, 1))
    })
  }

  update(distance: number, seconds: number): void {
    for (const layer of this.layers) { layer.tilePositionX = distance * 0.16 / this.size }
    this.rain.tilePositionY = -seconds * 620
    this.rain.tilePositionX = distance * 0.5 + seconds * 150
  }

  private mix(from: number, to: number, share: number): number {
    const color = Phaser.Display.Color.Interpolate.ColorWithColor(
      Phaser.Display.Color.ValueToColor(from), Phaser.Display.Color.ValueToColor(to), 100, Math.round(share * 100))
    return Phaser.Display.Color.GetColor(color.r, color.g, color.b)
  }
}
