import Phaser from 'phaser'
import { City } from './city'
import { NINJAS } from './config'
import { cityShare, percent, save, store } from './save'
import { sound } from './sound'
import { ViewScene } from './view'

export class MenuScene extends ViewScene {
  private city!: City
  private title!: Phaser.GameObjects.Text
  private story!: Phaser.GameObjects.Text
  private share!: Phaser.GameObjects.Text
  private bar!: Phaser.GameObjects.Graphics
  private cards: { box: Phaser.GameObjects.Graphics; ninja: Phaser.GameObjects.Image; name: Phaser.GameObjects.Text; best: Phaser.GameObjects.Text; zone: Phaser.GameObjects.Zone }[] = []
  private start!: Phaser.GameObjects.Container
  private mute!: Phaser.GameObjects.Text

  constructor() { super('Menu') }

  create(): void {
    sound.stop()
    this.city = new City(this)
    this.city.setGlow(cityShare())
    this.title = this.label('НИНДЗЯ СВЕТА', 52).setShadow(0, 0, '#ff2e88', 18, true, true)
    this.story = this.label('Город погас. Собирай огоньки и зажигай окна!', 18, '#d9d2ff')
    this.share = this.label(`Город светится на ${percent(cityShare())}`, 17, '#ffd66e')
    this.bar = this.add.graphics().setScrollFactor(0)
    this.cards = NINJAS.map((ninja) => ({
      box: this.add.graphics().setScrollFactor(0),
      ninja: this.add.image(0, 0, `ninja_${ninja.id}`, 0).setScrollFactor(0).setOrigin(0.62, 1).setScale(0.52),
      name: this.label(ninja.name, 20),
      best: this.label(save.best[ninja.id] > 0 ? `рекорд ${save.best[ninja.id]} м` : 'рекорда пока нет', 15, '#ffd66e'),
      zone: this.add.zone(0, 0, 170, 205).setScrollFactor(0).setInteractive({ useHandCursor: true })
        .on('pointerdown', () => { save.ninja = ninja.id; store(); sound.unlock(); sound.jump(); this.layout() })
    }))
    this.start = this.button('БЕЖАТЬ', 230, 0x00f0ff, () => { this.run() }, 30)
    this.tweens.add({ targets: this.start, scale: 1.04, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.InOut' })
    this.mute = this.label('', 16, '#d9d2ff').setPadding(12, 12, 12, 12).setInteractive({ useHandCursor: true })
      .on('pointerup', () => { sound.unlock(); sound.toggle(); this.layout() })
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (event.repeat) { return }
      if (event.code === 'Space' || event.code === 'Enter') { this.run() }
      if (event.code === 'ArrowLeft' || event.code === 'ArrowRight') {
        save.ninja = NINJAS[event.code === 'ArrowLeft' ? 0 : 1].id
        store()
        this.layout()
      }
      if (event.code === 'KeyM') { sound.unlock(); sound.toggle(); this.layout() }
    })
    this.watchView()
  }

  update(time: number): void { this.city.update(time * 0.05, time / 1000) }

  private run(): void {
    sound.unlock()
    this.scene.start('Game')
  }

  protected layout(): void {
    const { w, h, portrait } = this.view
    const middle = w / 2
    const top = portrait ? h / 2 - 330 : 0
    this.city.layout({ ...this.view, ground: portrait ? h - 200 : h - 60 }, portrait ? { x: 0.5, y: top - 60 } : { x: 0.86, y: 118 })
    this.title.setPosition(middle, top + 46).setFontSize(portrait ? 62 : 48)
    this.story.setPosition(middle, top + (portrait ? 104 : 86)).setFontSize(portrait ? 22 : 18)
    const cardY = top + (portrait ? 260 : 212)
    this.cards.forEach((card, i) => {
      const x = middle + (i === 0 ? -95 : 95)
      const chosen = NINJAS[i].id === save.ninja
      const color = NINJAS[i].scarf
      card.box.clear().fillStyle(0x120a30, chosen ? 0.95 : 0.88).fillRoundedRect(x - 85, cardY - 100, 170, 205, 14)
        .lineStyle(chosen ? 4 : 2, chosen ? color : 0x5a5290).strokeRoundedRect(x - 85, cardY - 100, 170, 205, 14)
      card.ninja.setPosition(x, cardY + 48).setAlpha(chosen ? 1 : 0.6)
      card.name.setPosition(x, cardY + 65)
      card.best.setPosition(x, cardY + 88)
      card.zone.setPosition(x, cardY + 2)
    })
    const barY = cardY + (portrait ? 145 : 128)
    this.share.setPosition(middle, barY)
    this.bar.clear().fillStyle(0x120a30, 0.9).fillRoundedRect(middle - 160, barY + 14, 320, 12, 6)
    if (save.lights > 0) { this.bar.fillStyle(0xffd66e).fillRoundedRect(middle - 160, barY + 14, Math.max(12, 320 * cityShare()), 12, 6) }
    this.start.setPosition(middle, portrait ? barY + 95 : h - 44)
    this.mute.setText(save.muted ? 'Звук: выкл' : 'Звук: вкл').setOrigin(1, 0).setPosition(w - 6, 4)
  }
}
