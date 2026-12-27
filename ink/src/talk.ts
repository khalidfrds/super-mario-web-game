import Phaser from 'phaser'
import type { Line, Who } from './panels'
import { sound } from './sound'
import { HAND, INK, YELLOW, type ViewScene } from './view'

const LOOK: Record<Who, { fill: number; text: string; line: number }> = {
  hero: { fill: 0xffffff, text: '#14101c', line: INK }, blot: { fill: 0x1d1030, text: '#eadcff', line: 0xb48cff }, note: { fill: YELLOW, text: '#14101c', line: INK }
}

/** Speech bubbles. A tap shows the next one. */
export class Talk {
  private box: Phaser.GameObjects.Container | null = null
  private lines: Line[] = []
  private done: () => void = () => { /* nobody waits */ }
  private shownAt = 0

  constructor(private readonly scene: ViewScene, private readonly layer: Phaser.GameObjects.Container, private readonly mouth: (who: Who) => { x: number; y: number } | null) {}

  get busy(): boolean { return this.lines.length > 0 }

  say(lines: Line[], done: () => void): void {
    this.lines = [...lines]
    this.done = done
    if (this.busy) { this.show() } else { done() }
  }

  next(): void {
    if (!this.busy || this.scene.time.now - this.shownAt < 220) { return }
    sound.tap()
    this.lines.shift()
    if (this.busy) { this.show() } else { this.clear(); this.done() }
  }

  layout(): void { if (this.busy) { this.show() } }

  clear(): void { this.box?.destroy(); this.box = null; this.lines = [] }

  private show(): void {
    this.box?.destroy()
    this.shownAt = this.scene.time.now
    const { scene } = this
    const { w, h, portrait } = scene.view
    const { who, text } = this.lines[0]
    const look = LOOK[who]
    const size = portrait ? 33 : 24
    const words = scene.label(text, size, look.text, HAND).setWordWrapWidth(portrait ? 440 : 330).setLineSpacing(2)
    const bw = words.width + size * 1.6
    const bh = words.height + size * 1.1
    const from = this.mouth(who)
    const top = portrait ? 80 : 58
    const x = who === 'note' ? w / 2 : Phaser.Math.Clamp(from ? from.x + (from.x < w / 2 ? 1 : -1) * (who === 'blot' ? bw / 2 - 20 : 60) : w * 0.7, bw / 2 + 14, w - bw / 2 - 14)
    const y = who === 'note' ? top + bh / 2 : Phaser.Math.Clamp(from ? from.y - bh / 2 - 34 : top + bh / 2, top + bh / 2, h - bh / 2 - 30)
    const g = scene.add.graphics()
    const draw = (grow: number, color: number, dx = 0, dy = 0): void => {
      g.fillStyle(color)
      if (who === 'note') { g.fillRect(-bw / 2 - grow + dx, -bh / 2 - grow + dy, bw + grow * 2, bh + grow * 2) } else {
        g.fillRoundedRect(-bw / 2 - grow + dx, -bh / 2 - grow + dy, bw + grow * 2, bh + grow * 2, Math.min(bh / 2, 26) + grow)
        const tip = from ? { x: Phaser.Math.Clamp(from.x - x, -bw / 2 - 20, bw / 2 + 20), y: Math.max(bh / 2 + 16, Math.min(from.y - y - 6, bh / 2 + 44)) } : { x: bw / 2 - 40, y: -bh / 2 - 28 }
        const foot = Phaser.Math.Clamp(tip.x, -bw / 2 + 40, bw / 2 - 40)
        const base = (tip.y > 0 ? 1 : -1) * (bh / 2 - 4)
        g.fillTriangle(foot - 13 - grow + dx, base + dy, foot + 13 + grow + dx, base + dy, tip.x + dx, tip.y + Math.sign(tip.y) * grow * 1.6 + dy)
      }
    }
    draw(4, INK, 4, 5)
    draw(4, look.line)
    draw(0, look.fill)
    const more = scene.label('▼', size * 0.55, look.text, HAND).setPosition(bw / 2 - size * 0.85, bh / 2 - size * 0.42)
    scene.tweens.add({ targets: more, y: '+=4', duration: 420, yoyo: true, repeat: -1 })
    this.box = scene.add.container(x, y, [g, words, more]).setScale(0.7)
    this.layer.add(this.box)
    scene.tweens.add({ targets: this.box, scale: 1, duration: 160, ease: 'Back.Out' })
  }
}
