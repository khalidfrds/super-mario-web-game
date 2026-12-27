import Phaser from 'phaser'
import { FACES, NAMES, storyNinja } from './cast'
import type { Line } from './story'
import { FONT, type View } from './view'
import { dressFace, wornBy } from './wardrobe'

/** The conversation at the bottom of the screen. A tap shows the next line. */
export class Talk {
  private index = -1
  private readonly box: Phaser.GameObjects.Graphics
  private readonly face: Phaser.GameObjects.Image
  private readonly name: Phaser.GameObjects.Text
  private readonly text: Phaser.GameObjects.Text
  private readonly more: Phaser.GameObjects.Text
  private readonly skip: Phaser.GameObjects.Text
  private shownAt = 0

  constructor(private readonly scene: Phaser.Scene, private view: View, private readonly lines: Line[],
    private readonly onLine: (line: Line) => void, private readonly onEnd: () => void) {
    const text = (size: number, color: string): Phaser.GameObjects.Text =>
      scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: `${size}px`, color, lineSpacing: 4 }).setResolution(2).setScrollFactor(0).setDepth(52)
    this.box = scene.add.graphics().setScrollFactor(0).setDepth(51)
    this.face = scene.add.image(0, 0, 'shadowFace').setScrollFactor(0).setDepth(52)
    this.name = text(17, '#ffd66e')
    this.text = text(20, '#ffffff')
    this.more = text(15, '#a99fe0').setText('дальше ›').setOrigin(1, 1)
    this.skip = text(16, '#d9d2ff').setText('Пропустить ››').setOrigin(1, 0).setPadding(14, 12, 14, 12)
    this.layout(view)
    this.next()
  }

  /** x and y in design pixels */
  tap(x: number, y: number): void {
    if (x > this.view.w - 170 && y < 56) { this.finish(); return }
    // A hurried double tap should not swallow a line
    if (this.scene.time.now - this.shownAt > 220) { this.next() }
  }

  next(): void {
    this.index += 1
    const line = this.lines[this.index]
    if (!line) { this.end(); return }
    this.shownAt = this.scene.time.now
    const hero = storyNinja()
    this.face.setTexture(line.who === 'hero' ? dressFace(this.scene, hero.id, wornBy(hero.id)) : FACES[line.who]).setDisplaySize(84, 84)
    this.name.setText(line.who === 'hero' ? hero.name : NAMES[line.who])
    this.text.setText(line.text)
    this.scene.tweens.add({ targets: [this.text, this.name, this.face], alpha: { from: 0, to: 1 }, duration: 160 })
    this.onLine(line)
  }

  /** Skipping still plays what the lines set in motion */
  finish(): void {
    this.lines.slice(this.index + 1).forEach((line) => { this.onLine(line) })
    this.end()
  }

  layout(view: View): void {
    this.view = view
    const width = Math.min(view.w - 24, 700)
    const height = 116
    const x = (view.w - width) / 2
    const y = view.h - height - (view.portrait ? 60 : 8)
    this.box.clear().fillStyle(0x140b33, 0.96).fillRoundedRect(x, y, width, height, 16).lineStyle(3, 0x6a5bd0).strokeRoundedRect(x, y, width, height, 16)
    this.face.setPosition(x + 60, y + height / 2)
    this.name.setPosition(x + 118, y + 12)
    this.text.setPosition(x + 118, y + 36).setWordWrapWidth(width - 136)
    this.more.setPosition(x + width - 14, y + height - 8)
    this.skip.setPosition(view.w - 6, 4)
  }

  private end(): void {
    for (const item of [this.box, this.face, this.name, this.text, this.more, this.skip]) { item.destroy() }
    this.onEnd()
  }
}
