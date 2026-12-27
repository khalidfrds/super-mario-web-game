import Phaser from 'phaser'
import cyrillic from '@fontsource/russo-one/files/russo-one-cyrillic-400-normal.woff2'
import latin from '@fontsource/russo-one/files/russo-one-latin-400-normal.woff2'

const pictures = import.meta.glob<string>('./assets/*.webp', { eager: true, import: 'default', query: '?url' })

/** Pictures with several poses: size of one pose, the same as in tools/build_art.py */
const FRAMES: Record<string, [number, number]> = {
  ninja_blue: [330, 270], ninja_red: [330, 270], ninja_shadow: [330, 270], robot: [300, 392], drone: [490, 400], rival: [310, 292]
}

/** Loads the pictures and draws the small textures. */
export class BootScene extends Phaser.Scene {
  constructor() { super('Boot') }

  create(): void {
    this.sky('skyDark', ['#07070f', '#12111f', '#24222f'])
    this.sky('skyBright', ['#0d0a2c', '#3a1466', '#d1306f'])
    this.glow()
    this.rain()
    this.trails()
    this.facade()
    this.heart('heart', '#ff3b63')
    this.heart('heartOff', '#3a3358')
    this.vent()
    const fonts = [[cyrillic, 'U+0400-04FF'], [latin, 'U+0000-00FF, U+2000-206F']].map(([url, unicodeRange]) =>
      new FontFace('Russo One', `url(${url})`, { unicodeRange }).load().then((font) => { document.fonts.add(font) }))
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
      if (frame) {
        this.textures.addSpriteSheet(key, image, { frameWidth: frame[0], frameHeight: frame[1] })
      } else {
        this.textures.addImage(key, image)
      }
    }))
  }

  private canvas(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): void {
    const texture = this.textures.createCanvas(key, w, h) as Phaser.Textures.CanvasTexture
    draw(texture.context)
    texture.refresh()
  }

  private sky(key: string, colors: string[]): void {
    this.canvas(key, 1024, 512, (c) => {
      const fill = c.createLinearGradient(0, 0, 0, 512)
      fill.addColorStop(0, colors[0]); fill.addColorStop(0.5, colors[1]); fill.addColorStop(1, colors[2])
      c.fillStyle = fill
      c.fillRect(0, 0, 1024, 512)
      const random = new Phaser.Math.RandomDataGenerator(['stars'])
      for (let i = 0; i < 110; i++) {
        c.fillStyle = `rgba(255,255,255,${random.realInRange(0.15, 0.8)})`
        c.fillRect(random.between(0, 1023), random.between(0, 250), 1.6, 1.6)
      }
    })
  }

  private glow(): void {
    this.canvas('glow', 128, 128, (c) => {
      const fill = c.createRadialGradient(64, 64, 4, 64, 64, 64)
      fill.addColorStop(0, 'rgba(255,255,255,1)'); fill.addColorStop(0.35, 'rgba(255,255,255,.35)'); fill.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = fill
      c.fillRect(0, 0, 128, 128)
    })
    this.canvas('light', 96, 96, (c) => {
      const fill = c.createRadialGradient(48, 48, 3, 48, 48, 48)
      fill.addColorStop(0, 'rgba(255,214,110,.95)'); fill.addColorStop(0.4, 'rgba(255,170,60,.35)'); fill.addColorStop(1, 'rgba(255,150,40,0)')
      c.fillStyle = fill
      c.fillRect(0, 0, 96, 96)
      // A small flame
      for (const [size, color] of [[1, '#ffb52e'], [0.58, '#fff6cf']] as const) {
        c.fillStyle = color
        c.beginPath()
        c.moveTo(48, 54 - 30 * size)
        c.bezierCurveTo(48 + 7 * size, 54 - 14 * size, 48 + 15 * size, 54 - 8 * size, 48 + 13 * size, 54 + 3 * size)
        c.bezierCurveTo(48 + 11 * size, 54 + 15 * size, 48 - 11 * size, 54 + 15 * size, 48 - 13 * size, 54 + 3 * size)
        c.bezierCurveTo(48 - 14 * size, 54 - 6 * size, 48 - 4 * size, 54 - 12 * size, 48, 54 - 30 * size)
        c.fill()
      }
    })
  }

  /** Small shapes for the outfits of the shop */
  private trails(): void {
    this.canvas('flake', 32, 32, (c) => {
      c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.lineCap = 'round'
      for (let i = 0; i < 3; i++) {
        const angle = i * Math.PI / 3
        const x = Math.cos(angle) * 13; const y = Math.sin(angle) * 13
        c.beginPath(); c.moveTo(16 - x, 16 - y); c.lineTo(16 + x, 16 + y); c.stroke()
      }
    })
    this.canvas('spark', 32, 32, (c) => {
      c.fillStyle = '#ffffff'
      c.beginPath(); c.moveTo(16, 0)
      for (const [x, y] of [[32, 16], [16, 32], [0, 16], [16, 0]]) { c.quadraticCurveTo(16, 16, x, y) }
      c.fill()
    })
  }

  private rain(): void {
    this.canvas('rain', 256, 256, (c) => {
      const random = new Phaser.Math.RandomDataGenerator(['rain'])
      c.strokeStyle = 'rgba(190,220,255,.7)'
      for (let i = 0; i < 26; i++) {
        const x = random.between(8, 250); const y = random.between(0, 236)
        c.beginPath(); c.moveTo(x, y); c.lineTo(x - 4, y + 17); c.stroke()
      }
    })
  }

  /** The wall of a near house, and its lit windows as a second picture */
  private facade(): void {
    const each = (draw: (x: number, y: number, on: boolean) => void): void => {
      const random = new Phaser.Math.RandomDataGenerator(['house'])
      for (let y = 0; y < 5; y++) { for (let x = 0; x < 7; x++) { draw(12 + x * 40, 14 + y * 40, random.frac() < 0.62) } }
    }
    this.canvas('wall', 280, 200, (c) => {
      c.fillStyle = '#140c30'; c.fillRect(0, 0, 280, 200)
      each((x, y) => { c.fillStyle = '#21164a'; c.fillRect(x, y, 17, 21) })
    })
    this.canvas('wallLights', 280, 200, (c) => {
      const colors = ['#ffce68', '#ffce68', '#ffe296', '#5cdcff', '#ff70c8']
      let i = 0
      each((x, y, on) => {
        if (!on) { return }
        const color = colors[(i++ * 7) % 5]
        c.shadowColor = color; c.shadowBlur = 9
        c.fillStyle = color; c.fillRect(x, y, 17, 21)
      })
    })
  }

  private heart(key: string, color: string): void {
    this.canvas(key, 56, 52, (c) => {
      c.fillStyle = color
      c.beginPath()
      c.moveTo(28, 48)
      c.bezierCurveTo(-6, 26, 2, 3, 16, 4)
      c.bezierCurveTo(23, 4, 28, 10, 28, 14)
      c.bezierCurveTo(28, 10, 33, 4, 40, 4)
      c.bezierCurveTo(54, 3, 62, 26, 28, 48)
      c.fill()
    })
  }

  private vent(): void {
    this.canvas('vent', 136, 96, (c) => {
      c.fillStyle = '#8f9bd6'; c.fillRect(0, 0, 136, 96)
      c.fillStyle = '#39407a'; c.fillRect(4, 4, 128, 92)
      c.fillStyle = '#6671b4'; c.fillRect(4, 4, 128, 14)
      c.fillStyle = '#171a3c'
      for (let i = 0; i < 6; i++) { c.fillRect(16 + i * 18, 30, 10, 52) }
      c.fillStyle = '#ffce3d'
      for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(8 + i * 22, 18); c.lineTo(19 + i * 22, 18); c.lineTo(27 + i * 22, 5); c.lineTo(16 + i * 22, 5); c.fill() }
    })
  }
}
