import Phaser from 'phaser'
import { PANEL } from './config'
import type { Panel } from './panels'
import { INK, PAPER, type ViewScene } from './view'

const STEP_X = PANEL.w + PANEL.gutter
const STEP_Y = PANEL.h + PANEL.gutter

interface Shown {
  panel: Panel; box: Phaser.GameObjects.Container; bg: Phaser.GameObjects.Image
  /** 0 pencil only, 1 all colours */
  color: number; from: 'left' | 'right'
  bridge?: Phaser.GameObjects.Graphics
}

/** The paper page with all panels, and the eye that moves over it */
export class Page {
  readonly root: Phaser.GameObjects.Container
  /** Everybody who lives in the current panel: its corner is the zero */
  readonly cast: Phaser.GameObjects.Container
  readonly shown: Shown[]
  private readonly eye = { x: 0, y: 0, scale: 1 }
  private place: number | 'all' = 0
  private shaking = 0

  constructor(private readonly scene: ViewScene, panels: Panel[]) {
    this.root = scene.add.container(0, 0)
    const rows = Math.max(...panels.map((p) => p.row)) + 1
    const paper = scene.add.tileSprite(-700, -700, STEP_X * 2 + 1400, STEP_Y * rows + 1400, 'halftone').setOrigin(0)
    this.root.add(paper)
    this.shown = panels.map((panel) => this.build(panel))
    this.cast = scene.add.container(0, 0)
    this.root.add(this.cast)
  }

  private build(panel: Panel): Shown {
    const { scene } = this
    const size = [PANEL.w, PANEL.h] as const
    const sketch = scene.add.image(0, 0, `sketch_${panel.picture}`).setOrigin(0).setDisplaySize(...size)
    const bg = scene.add.image(0, 0, `bg_${panel.picture}`).setOrigin(0).setDisplaySize(...size).setVisible(false)
    const shadow = scene.add.rectangle(9, 11, ...size, INK, 0.35).setOrigin(0)
    const box = scene.add.container(panel.column * STEP_X, panel.row * STEP_Y, [shadow, sketch, bg])
    const shown: Shown = { panel, box, bg, color: 0, from: panel.start > PANEL.w / 2 ? 'right' : 'left' }
    if (panel.gap) { this.roof(shown, panel.gap) }
    box.add(scene.add.graphics().lineStyle(7, INK).strokeRect(0, 0, ...size))
    this.root.add(box)
    return shown
  }

  /** A roof to run on, with a piece that was never drawn */
  private roof(shown: Shown, [left, right]: [number, number]): void {
    const top = PANEL.floor - 12
    const g = this.scene.add.graphics()
    const part = (x: number, w: number): void => {
      g.fillStyle(0x2c2440).fillRect(x, top, w, PANEL.h - top)
      g.fillStyle(0x5b4f86).fillRect(x, top, w, 9)
      g.lineStyle(2, INK, 0.8)
      for (let row = 0; row < 3; row++) {
        const y = top + 12 + row * 16
        g.lineBetween(x, y, x + w, y)
        for (let i = (row % 2) * 24 + 24; i < w; i += 48) { g.lineBetween(x + i, y, x + i, Math.min(PANEL.h, y + 16)) }
      }
      g.lineStyle(4, INK).strokeRect(x, top, w, PANEL.h - top)
    }
    part(0, left)
    part(right, PANEL.w - right)
    // Bare paper with the first pencil lines
    g.fillStyle(PAPER).fillRect(left, top - 4, right - left, PANEL.h - top + 4)
    g.lineStyle(2, 0x6d6880, 0.8)
    for (let x = left + 6; x < right - 10; x += 22) { g.lineBetween(x, top, x + 12, top); g.lineBetween(x + 4, top + 18, x + 14, top + 18) }
    g.lineStyle(3, INK)
    for (const x of [left, right]) { for (let y = top; y < PANEL.h; y += 12) { g.lineBetween(x + (y % 24 ? 4 : -4), y, x + (y % 24 ? -4 : 4), Math.min(PANEL.h, y + 12)) } }
    shown.bridge = this.scene.add.graphics()
    shown.box.add([g, shown.bridge])
  }

  /** The bridge appears under the pencil: `share` from 0 to 1 */
  drawBridge(index: number, share: number, face: number): void {
    const { bridge, panel } = this.shown[index]
    if (!bridge || !panel.gap) { return }
    const [left, right] = panel.gap
    const top = PANEL.floor - 12
    const w = (right - left + 12) * share
    const x = face > 0 ? left - 6 : right + 6 - w
    bridge.clear().fillStyle(0xffc81e).fillRect(x, top - 2, w, 20).lineStyle(4, INK).strokeRect(x, top - 2, w, 20)
    for (let i = 18; i < w - 6; i += 26) { bridge.lineBetween(x + i, top, x + i - 8, top + 17) }
  }

  corner(index: number): { x: number; y: number } {
    const { box } = this.shown[index]
    return { x: box.x, y: box.y }
  }

  /** Colours flow over the pencil drawing */
  paint(index: number): void {
    const shown = this.shown[index]
    if (shown.color > 0) { return }
    shown.bg.setVisible(true).setCrop(0, 0, 0, 0)
    this.scene.tweens.add({ targets: shown, color: 1, duration: 850, ease: 'Sine.InOut', onUpdate: () => { this.crop(shown) }, onComplete: () => { shown.bg.setCrop() } })
  }

  private crop({ bg, color, from }: Shown): void {
    const w = bg.width * color
    bg.setCrop(from === 'left' ? 0 : bg.width - w, 0, w, bg.height)
  }

  // ---- The eye

  private goal(): { x: number; y: number; scale: number } {
    const { w, h, portrait } = this.scene.view
    if (this.place === 'all') {
      const rows = Math.max(...this.shown.map((s) => s.panel.row)) + 1
      const wide = STEP_X * 2 - PANEL.gutter
      const tall = STEP_Y * rows - PANEL.gutter
      // The result stands on the right, or below
      const scale = portrait ? (w - 40) / wide : Math.min((h - 24) / tall, (w * 0.62 - 28) / wide)
      return { x: portrait ? wide / 2 : (w / 2 - 14) / scale, y: portrait ? tall / 2 + h * 0.2 / scale : tall / 2, scale }
    }
    const { x, y } = this.corner(this.place)
    const scale = portrait ? (w - 24) / PANEL.w : Math.min((w - 26) / PANEL.w, (h - 24) / PANEL.h)
    return { x: x + PANEL.w / 2, y: y + PANEL.h / 2 + (portrait ? h * 0.12 / scale : 0), scale }
  }

  layout(): void { this.scene.tweens.killTweensOf(this.eye); Object.assign(this.eye, this.goal()); this.update(0) }

  look(place: number | 'all', duration = 0): void {
    this.place = place
    if (duration === 0) { this.layout(); return }
    this.scene.tweens.add({ targets: this.eye, ...this.goal(), duration, ease: 'Cubic.InOut' })
  }

  shake(power: number): void { this.shaking = Math.max(this.shaking, power) }

  update(dt: number): void {
    this.shaking = Math.max(0, this.shaking - dt * 40)
    const { w, h } = this.scene.view
    const { x, y, scale } = this.eye
    const wild = (): number => (Math.random() - 0.5) * this.shaking * 2
    this.root.setScale(scale).setPosition(w / 2 - x * scale + wild(), h / 2 - y * scale + wild())
  }

  /** A point of the current panel on the screen */
  toScreen(x: number, height: number): { x: number; y: number } {
    const { scale } = this.eye
    return { x: this.root.x + (this.cast.x + x) * scale, y: this.root.y + (this.cast.y + PANEL.floor - height) * scale }
  }

  get zoom(): number { return this.eye.scale }
}
