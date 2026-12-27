import Phaser from 'phaser'
import { VIEW } from './config'

export interface View { w: number; h: number; ratio: number; portrait: boolean; ground: number; ninja: number }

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
  const h = Math.round(w * height / width)
  const ratio = Phaser.Math.Clamp(width * (window.devicePixelRatio || 1) / w, 1, sharpest)
  return {
    w, h, ratio, portrait,
    ground: Math.round(h * (portrait ? VIEW.groundPortrait : VIEW.groundLandscape)),
    ninja: Math.round(w * (portrait ? VIEW.ninjaPortrait : VIEW.ninjaLandscape))
  }
}

export const FONT = '"Russo One", "Trebuchet MS", sans-serif'

/** A scene drawn in design pixels, laid out again whenever the screen changes. */
export abstract class ViewScene extends Phaser.Scene {
  protected view!: View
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

  protected label(text: string, size: number, color = '#ffffff'): Phaser.GameObjects.Text {
    return this.add.text(0, 0, text, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center' })
      .setResolution(2).setOrigin(0.5).setScrollFactor(0)
  }

  /** A neon button; the whole box is the target */
  protected button(text: string, width: number, color: number, action: () => void, size = 24): Phaser.GameObjects.Container {
    const height = size * 2.2
    const box = this.add.graphics()
    box.fillStyle(color, 0.16).fillRoundedRect(-width / 2 - 5, -height / 2 - 5, width + 10, height + 10, 17)
    box.fillStyle(0x160c38, 0.96).fillRoundedRect(-width / 2, -height / 2, width, height, 13)
    box.lineStyle(3, color).strokeRoundedRect(-width / 2, -height / 2, width, height, 13)
    const button = this.add.container(0, 0, [box, this.label(text, size)]).setScrollFactor(0).setSize(width, height)
    button.setInteractive({ useHandCursor: true })
    button.on('pointerdown', () => { button.setScale(0.95) })
    button.on('pointerout', () => { button.setScale(1) })
    button.on('pointerup', () => { button.setScale(1); action() })
    return button
  }
}
