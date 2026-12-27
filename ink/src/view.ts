import Phaser from 'phaser'
import { VIEW } from './config'

export interface View { w: number; h: number; ratio: number; portrait: boolean }
/** Lowered once on a device that cannot keep up */
let sharpest = 2

/** The design size follows the shape of the screen; `ratio` makes the picture sharp on phones. */
export function measure(): View {
  const box = document.getElementById('game') as HTMLElement
  const width = Math.max(1, box.clientWidth)
  const height = Math.max(1, box.clientHeight)
  const portrait = height > width
  const w = Math.round(portrait ? VIEW.portraitWidth
    : Phaser.Math.Clamp(VIEW.landscapeHeight * width / height, VIEW.minWidth, VIEW.maxWidth))
  return { w, h: Math.round(w * height / width), ratio: Phaser.Math.Clamp(width * (window.devicePixelRatio || 1) / w, 1, sharpest), portrait }
}

export const TITLE = '"Rubik Mono One", "Arial Black", sans-serif'
export const HAND = '"Neucha", "Comic Sans MS", cursive'
export const INK = 0x14101c
export const PAPER = 0xf2ebda
export const YELLOW = 0xffc81e
export const css = (color: number): string => `#${color.toString(16).padStart(6, '0')}`

/** A scene drawn in design pixels, laid out again whenever the screen changes. */
export abstract class ViewScene extends Phaser.Scene {
  view!: View
  private slowTime = 0

  protected watchView(): void {
    const update = (): void => {
      this.view = measure()
      const { w, h, ratio } = this.view
      this.scale.setGameSize(Math.round(w * ratio), Math.round(h * ratio))
      this.cameras.main.setSize(Math.round(w * ratio), Math.round(h * ratio)).setOrigin(0, 0).setZoom(ratio)
      this.layout()
    }
    let timer = 0
    const later = (): void => { clearTimeout(timer); timer = window.setTimeout(update, 60) }
    window.addEventListener('resize', later)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      clearTimeout(timer)
      window.removeEventListener('resize', later)
    })
    update()
  }

  protected abstract layout(): void

  /** Call every frame: after three slow seconds the picture gets less sharp and the game gets smoother */
  protected keepSmooth(delta: number): void {
    if (sharpest === 1) { return }
    this.slowTime = this.game.loop.actualFps < 40 ? this.slowTime + delta : 0
    if (this.slowTime > 3000) { sharpest = 1; window.dispatchEvent(new Event('resize')) }
  }

  label(text: string, size: number, color = '#14101c', font = TITLE): Phaser.GameObjects.Text {
    return this.add.text(0, 0, text, { fontFamily: font, fontSize: `${size}px`, color, align: 'center' }).setResolution(2).setOrigin(0.5)
  }

  /** A crooked comic button with a hard shadow; the whole box is the target */
  button(text: string, width: number, color: number, action: () => void, size = 20, height = size * 2.6): Phaser.GameObjects.Container {
    const box = this.add.graphics()
    const shape = (dx: number, dy: number): Phaser.Geom.Point[] => [[-0.5, -0.46], [0.49, -0.5], [0.5, 0.45], [-0.485, 0.5]]
      .map(([x, y]) => new Phaser.Geom.Point(x * width + dx, y * height + dy))
    box.fillStyle(INK).fillPoints(shape(5, 6), true)
    box.fillStyle(color).fillPoints(shape(0, 0), true)
    box.lineStyle(4, INK).strokePoints(shape(0, 0), true, true)
    const button = this.add.container(0, 0, [box, this.label(text, size)]).setSize(width, height)
    button.setInteractive({ useHandCursor: true })
    button.on('pointerdown', () => { button.setScale(0.95) })
    button.on('pointerout', () => { button.setScale(1) })
    button.on('pointerup', () => { button.setScale(1); action() })
    return button
  }
}
