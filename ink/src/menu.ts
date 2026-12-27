import Phaser from 'phaser'
import { fillForRun, hasHub, offersFull, toHub, toggleFull } from './screen'
import { save, store } from './save'
import { sound } from './sound'
import { HAND, INK, PAPER, YELLOW, ViewScene } from './view'

export class MenuScene extends ViewScene {
  private all!: Phaser.GameObjects.Container
  constructor() { super('Menu') }

  create(): void {
    this.all = this.add.container(0, 0)
    this.input.on('pointerup', () => { sound.unlock() })
    sound.heat = 0
    sound.play()
    const start = (event: KeyboardEvent): void => { if (event.code === 'Enter' || event.code === 'Space') { sound.unlock(); this.start() } }
    window.addEventListener('keydown', start)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { window.removeEventListener('keydown', start) })
    this.watchView()
  }

  private start(): void { fillForRun(); sound.tap(); this.scene.start('Game') }

  protected layout(): void {
    const { w, h, portrait } = this.view
    this.tweens.killAll()
    this.all.removeAll(true)
    const add = <T extends Phaser.GameObjects.GameObject>(item: T): T => { this.all.add(item); return item }
    add(this.add.tileSprite(0, 0, w, h, 'halftone').setOrigin(0))

    // The cover is a panel too
    const [px, py, pw, ph] = portrait ? [20, h * 0.27, w - 40, Math.min(h * 0.36, 520)] : [w * 0.42, 22, w * 0.58 - 22, h - 44]
    add(this.add.rectangle(px + 8, py + 10, pw, ph, INK, 0.35).setOrigin(0))
    const picture = add(this.add.image(px, py, 'bg_boss').setOrigin(0))
    const cover = Math.max(pw / picture.width, ph / picture.height)
    const [cw, ch] = [pw / cover, ph / cover]
    const [cx, cy] = [(picture.width - cw) / 2, (picture.height - ch) / 2]
    picture.setCrop(cx, cy, cw, ch).setScale(cover).setPosition(px - cx * cover, py - cy * cover)
    add(this.add.graphics().lineStyle(7, INK).strokeRect(px, py, pw, ph))
    const size = ph / 440
    const blot = add(this.add.sprite(px + pw * 0.64, py + ph * 0.97, 'blot', 1).setOrigin(0.5, 0.97).setScale(size * 0.94))
    const hero = add(this.add.sprite(px + pw * 0.18, py + ph * 1.02, 'hero', 10).setOrigin(0.5, 0.97).setScale(size * 0.92))
    this.tweens.add({ targets: hero, y: '-=14', angle: 3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' })
    this.tweens.add({ targets: blot, scaleY: size * 0.97, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' })

    const mid = portrait ? w / 2 : w * 0.21
    const wide = portrait ? 400 : Math.min(300, w * 0.36)
    const big = portrait ? 84 : Math.min(54, w * 0.058)
    const title = add(this.label('КЛЯКСА', big, '#ffc81e').setStroke('#14101c', 15).setShadow(5, 7, '#14101c', 0, true, false).setAngle(-4))
    title.setPosition(mid, portrait ? h * 0.115 : 74)
    add(this.label('Комикс, который даёт сдачи', portrait ? 32 : 22, '#14101c', HAND)).setPosition(mid, portrait ? h * 0.185 : 126)

    const at = portrait ? py + ph + 78 : 196
    const gap = portrait ? 104 : 72
    const s = portrait ? 1.35 : 1
    add(this.button('ИГРАТЬ', wide, YELLOW, () => { this.start() }, 26 * s)).setPosition(mid, at)
    add(this.button(save.master ? 'МАСТЕР' : 'ОБЫЧНЫЙ', wide, save.master ? 0xff6a5c : 0xffffff, () => {
      save.master = !save.master
      store()
      sound.tap()
      this.layout()
    }, 17 * s)).setPosition(mid, at + gap)
    const best = save.best[save.master ? 'master' : 'normal']
    add(this.label(best > 0 ? `Рекорд: ${best}${save.grade ? `   Стиль: ${save.grade}` : ''}` : save.master ? 'Враги быстрее и бьют больнее' : 'Первая страница: проба', portrait ? 30 : 20, '#14101c', HAND)).setPosition(mid, at + gap * 1.72)

    const small: [string, () => void][] = [[save.muted ? 'ЗВУК: НЕТ' : 'ЗВУК: ДА', () => { sound.toggle(); this.layout() }]]
    if (offersFull()) { small.push(['ЭКРАН', toggleFull]) }
    if (hasHub) { small.push(['ВСЕ ИГРЫ', toHub]) }
    const each = Math.min((portrait ? w - 60 : w * 0.4 - 8) / small.length, 170 * s) - 10
    small.forEach(([text, action], i) => {
      add(this.button(text, each, PAPER, action, (portrait ? 15 : 11), portrait ? 62 : 40))
        .setPosition(mid + (i - (small.length - 1) / 2) * (each + 10), portrait ? Math.min(h - 70, at + gap * 2.75) : h - 46)
    })
  }

  update(_time: number, delta: number): void { this.keepSmooth(delta) }
}
