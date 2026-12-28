import Phaser from 'phaser'
import { FOES, HERO, INK as FULL } from './config'
import type { Fight } from './fight'
import type { Style } from './style'
import { HAND, INK, YELLOW, type ViewScene } from './view'

/** Strength is a pencil that gets shorter, below it the ink for the super strike */
export class Hud {
  readonly layer: Phaser.GameObjects.Container
  private readonly g: Phaser.GameObjects.Graphics
  private readonly combo: Phaser.GameObjects.Text
  private readonly score: Phaser.GameObjects.Text
  private readonly tip: Phaser.GameObjects.Text
  private readonly name: Phaser.GameObjects.Text
  private lastCombo = 0; private shown = -1; private tipTime = 0; private hp: number = HERO.hp

  constructor(private readonly scene: ViewScene, parent: Phaser.GameObjects.Container, pause: () => void) {
    this.g = scene.add.graphics()
    this.combo = scene.label('', 30, '#ffc81e').setOrigin(0, 0).setStroke('#14101c', 9)
    this.score = scene.label('0', 17, '#ffffff').setOrigin(1, 0.5).setStroke('#14101c', 7)
    this.tip = scene.label('', 24, '#ffffff', HAND).setStroke('#14101c', 8)
    this.name = scene.label('КЛЯКСА', 13, '#ffffff').setStroke('#14101c', 6)
    this.stop = scene.button('II', 44, 0xffffff, pause, 17, 38)
    this.layer = scene.add.container(0, 0, [this.g, this.combo, this.score, this.tip, this.name, this.stop])
    parent.add(this.layer)
  }
  private readonly stop: Phaser.GameObjects.Container

  layout(): void {
    const { w, h, portrait } = this.scene.view
    const s = portrait ? 1.35 : 1
    this.g.setScale(s)
    this.stop.setPosition(w - 32 * s, 28 * s)
    this.score.setPosition(w - 64 * s, 28 * s).setFontSize(17 * s)
    this.combo.setPosition(20, (portrait ? 74 : 68) * s)
    this.tip.setPosition(w / 2, portrait ? h * 0.545 : h - 34).setFontSize(portrait ? 34 : 24).setWordWrapWidth(w - 60)
    this.name.setPosition(w / 2, portrait ? 116 : 22)
  }

  hint(text: string, time = 3.2): void { this.tip.setText(text); this.tipTime = time }

  update(dt: number, fight: Fight, style: Style): void {
    const { g } = this
    const { hero } = fight
    this.hp += (hero.hp - this.hp) * Math.min(1, dt * 10)
    g.clear()
    const long = 150 * this.hp / HERO.hp
    const low = hero.hp <= 3 && Math.floor(fight.time * 5) % 2 === 0
    // The pencil: eraser, metal, wood, tip
    g.fillStyle(INK).fillRoundedRect(12, 14, 40 + long, 26, 5).fillTriangle(48 + long, 13, 48 + long, 41, 82 + long, 27)
    g.fillStyle(0xff8f8f).fillRoundedRect(16, 18, 14, 18, 4).fillStyle(0xb9bfcc).fillRect(28, 18, 14, 18)
    g.fillStyle(low ? 0xff3b30 : YELLOW).fillRect(42, 18, 6 + long, 18).fillStyle(0xffffff, 0.35).fillRect(42, 21, 6 + long, 4)
    g.fillStyle(0xf6d9a8).fillTriangle(48 + long, 18, 48 + long, 36, 72 + long, 27).fillStyle(INK).fillTriangle(63 + long, 23.5, 63 + long, 30.5, 73 + long, 27)
    const ink = hero.ink / FULL.full
    g.fillStyle(INK).fillRoundedRect(12, 44, 158, 15, 6).fillStyle(0xffffff).fillRoundedRect(15, 47, 152, 9, 4)
    if (ink > 0.02) { g.fillStyle(ink >= 1 && Math.floor(fight.time * 8) % 2 ? 0xc9a8ff : 0x8d4dff).fillRoundedRect(15, 47, Math.max(8, 152 * ink), 9, 4) }
    this.bossLine(fight)
    if (style.score !== this.shown) { this.shown = style.score; this.score.setText(String(style.score)) }
    if (style.combo !== this.lastCombo) {
      this.combo.setText(style.combo > 2 ? `x${style.combo}` : '')
      if (style.combo > this.lastCombo) { this.scene.tweens.add({ targets: this.combo, scale: { from: 1.35, to: 1 }, duration: 130 }) }
      this.lastCombo = style.combo
    }
    this.tipTime -= dt
    this.tip.setAlpha(Phaser.Math.Clamp(this.tipTime * 3, 0, 1))
  }

  private bossLine(fight: Fight): void {
    const { boss } = fight
    this.name.setVisible(Boolean(boss) && boss?.state !== 'sad')
    if (!boss || boss.state === 'sad') { return }
    const { w, portrait } = this.scene.view
    const s = portrait ? 1.35 : 1
    const long = portrait ? 380 : 300
    const [x, y] = [(w / 2 - long / 2 * 1) / s, (portrait ? 130 : 34) / s]
    const width = long / s
    const master = Math.max(0, boss.hp / FOES.boss.hp)
    this.g.fillStyle(INK).fillRect(x - 4, y - 1, width + 8, 17).fillStyle(0xffffff).fillRect(x, y + 3, width, 9)
    this.g.fillStyle(boss.state === 'rest' ? 0xff3b30 : 0x8d4dff).fillRect(x, y + 3, width * master, 9)
  }
}
