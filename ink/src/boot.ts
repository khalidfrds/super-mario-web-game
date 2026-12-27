import Phaser from 'phaser'
import handCyrillic from '@fontsource/neucha/files/neucha-cyrillic-400-normal.woff2'
import handLatin from '@fontsource/neucha/files/neucha-latin-400-normal.woff2'
import titleCyrillic from '@fontsource/rubik-mono-one/files/rubik-mono-one-cyrillic-400-normal.woff2'
import titleLatin from '@fontsource/rubik-mono-one/files/rubik-mono-one-latin-400-normal.woff2'

const pictures = import.meta.glob<string>('./assets/*.webp', { eager: true, import: 'default', query: '?url' })
/** Pictures with several poses: size of one pose, the same as in tools/build_art.py */
const FRAMES: Record<string, [number, number]> = { hero: [544, 392], scribble: [610, 380], blot: [690, 440] }
const CYRILLIC = 'U+0400-04FF'
const LATIN = 'U+0000-00FF, U+2000-206F'

/** Loads the pictures and draws the small textures. */
export class BootScene extends Phaser.Scene {
  constructor() { super('Boot') }

  create(): void {
    this.canvas('dot', 32, (c) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(16, 16, 15, 0, 7); c.fill() })
    this.canvas('blob', 48, (c) => {
      c.fillStyle = '#fff'
      c.beginPath()
      for (let i = 0; i <= 40; i++) {
        const angle = i / 40 * Math.PI * 2
        const r = 16 + 5 * Math.sin(angle * 3 + 1) + 2 * Math.sin(angle * 5)
        c.lineTo(24 + Math.cos(angle) * r, 24 + Math.sin(angle) * r)
      }
      c.fill()
    })
    this.canvas('scrap', 32, (c) => { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(4, 10); c.lineTo(25, 3); c.lineTo(29, 24); c.lineTo(10, 28); c.fill() })
    this.canvas('drop', 64, (c) => {
      c.fillStyle = '#14101c'; c.strokeStyle = '#b48cff'; c.lineWidth = 3
      c.beginPath(); c.moveTo(32, 3); c.bezierCurveTo(38, 24, 52, 32, 50, 45); c.bezierCurveTo(47, 63, 17, 63, 14, 45); c.bezierCurveTo(12, 32, 26, 24, 32, 3); c.fill(); c.stroke()
    })
    this.canvas('halftone', 64, (c) => {
      c.fillStyle = 'rgba(20,16,28,.075)'
      for (let y = 0; y < 8; y++) { for (let x = 0; x < 4; x++) { c.beginPath(); c.arc(x * 16 + (y % 2) * 8 + 4, y * 8 + 4, 2, 0, 7); c.fill() } }
    })
    const fonts = ([['Neucha', handCyrillic, CYRILLIC], ['Neucha', handLatin, LATIN], ['Rubik Mono One', titleCyrillic, CYRILLIC], ['Rubik Mono One', titleLatin, LATIN]])
      .map(([name, url, unicodeRange]) => new FontFace(name, `url(${url})`, { unicodeRange }).load().then((font) => { document.fonts.add(font) }))
    // The game starts with a system font if this one fails
    void Promise.all([this.pictures(), Promise.allSettled(fonts)]).then(() => { this.scene.start('Menu') })
  }

  /** Phaser's loader refuses pictures that are built into the page, so the browser decodes them */
  private async pictures(): Promise<void> {
    await Promise.all(Object.entries(pictures).map(async ([path, url]) => {
      const key = path.replace(/^.*\/|\.webp$/g, '')
      const image = new Image()
      image.src = url
      await image.decode()
      const frame = FRAMES[key]
      if (frame) { this.textures.addSpriteSheet(key, image, { frameWidth: frame[0], frameHeight: frame[1] }) } else { this.textures.addImage(key, image) }
    }))
  }

  private canvas(key: string, size: number, draw: (c: CanvasRenderingContext2D) => void): void {
    const texture = this.textures.createCanvas(key, size, size) as Phaser.Textures.CanvasTexture
    draw(texture.context)
    texture.refresh()
  }
}
