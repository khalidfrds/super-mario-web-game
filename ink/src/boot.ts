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
    this.canvas('shield', 128, (c) => {
      // A crumpled page of a notebook, stuck together with tape
      c.fillStyle = '#f2ebda'; c.strokeStyle = '#14101c'; c.lineWidth = 6; c.lineJoin = 'round'
      c.beginPath()
      for (const [x, y] of [[26, 8], [70, 13], [104, 6], [100, 46], [107, 84], [92, 121], [56, 116], [22, 122], [28, 78], [20, 40]]) { c.lineTo(x, y) }
      c.closePath(); c.fill(); c.stroke()
      c.strokeStyle = '#8fb4dc'; c.lineWidth = 2
      for (let y = 28; y < 112; y += 13) { c.beginPath(); c.moveTo(30, y); c.lineTo(98, y + 2); c.stroke() }
      c.strokeStyle = '#d8433a'; c.beginPath(); c.moveTo(42, 14); c.lineTo(40, 114); c.stroke()
      c.strokeStyle = '#14101c'; c.lineWidth = 7; c.lineCap = 'round'
      c.beginPath(); c.moveTo(50, 46); c.lineTo(84, 88); c.moveTo(84, 46); c.lineTo(50, 88); c.stroke()
      c.fillStyle = 'rgba(255,214,90,.85)'; c.fillRect(8, 58, 34, 13); c.fillRect(88, 26, 32, 13)
    })
    this.canvas('hat', 96, (c) => {
      // A boat of newspaper
      c.strokeStyle = '#14101c'; c.lineWidth = 5; c.lineJoin = 'round'
      c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(48, 14); c.lineTo(78, 62); c.lineTo(18, 62); c.closePath(); c.fill(); c.stroke()
      c.fillStyle = '#f2ebda'; c.beginPath(); c.moveTo(3, 58); c.lineTo(93, 58); c.lineTo(78, 82); c.lineTo(18, 82); c.closePath(); c.fill(); c.stroke()
      c.fillStyle = '#8d8798'
      for (let i = 0; i < 3; i++) { c.fillRect(24, 64 + i * 6, 20, 2.5); c.fillRect(52, 64 + i * 6, 20, 2.5) }
      c.fillStyle = '#8d4dff'; c.beginPath(); c.arc(48, 44, 8, 0, 7); c.fill()
    })
    this.canvas('bin', 128, (c) => {
      c.strokeStyle = '#ffffff'; c.lineWidth = 13; c.lineJoin = 'round'
      const body = (): void => { c.beginPath(); c.moveTo(28, 38); c.lineTo(100, 38); c.lineTo(92, 118); c.lineTo(36, 118); c.closePath() }
      const lid = (): void => { c.beginPath(); c.moveTo(20, 38); c.quadraticCurveTo(64, 8, 108, 38); c.closePath() }
      body(); c.stroke(); lid(); c.stroke()
      c.strokeStyle = '#14101c'; c.lineWidth = 6
      const steel = c.createLinearGradient(28, 0, 100, 0)
      steel.addColorStop(0, '#7f8aa0'); steel.addColorStop(0.35, '#d3dae8'); steel.addColorStop(1, '#5d667c')
      c.fillStyle = steel; body(); c.fill(); c.stroke()
      c.lineWidth = 4
      for (const x of [46, 64, 82]) { c.beginPath(); c.moveTo(x, 50); c.lineTo(x + (x - 64) * -0.14, 108); c.stroke() }
      c.lineWidth = 6; lid(); c.fill(); c.stroke()
      c.beginPath(); c.arc(64, 20, 9, Math.PI, 0); c.stroke()
    })
    this.canvas('ball', 96, (c) => {
      c.beginPath()
      for (let i = 0; i <= 60; i++) {
        const angle = i / 60 * Math.PI * 2
        const r = 31 + 4 * Math.sin(angle * 5) + 3 * Math.sin(angle * 8 + 1)
        c.lineTo(48 + Math.cos(angle) * r, 48 + Math.sin(angle) * r)
      }
      c.strokeStyle = '#ffffff'; c.lineWidth = 8; c.stroke()
      c.fillStyle = '#14101c'; c.fill()
      c.strokeStyle = '#8d4dff'; c.lineWidth = 6; c.lineCap = 'round'
      c.beginPath(); c.arc(48, 48, 19, 3.4, 5.2); c.stroke(); c.beginPath(); c.arc(48, 48, 11, 0.4, 2.4); c.stroke()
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
