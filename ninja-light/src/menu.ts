import Phaser from 'phaser'
import { City } from './city'
import { NINJAS, type NinjaId } from './config'
import { canBuy, cityShare, percent, save, store, storyDone } from './save'
import { fillForRun, hasHub, isFull, offersFull, toHub, toggleFull } from './screen'
import { sound } from './sound'
import { ViewScene } from './view'
import { dress, shimmer, wornBy } from './wardrobe'

export class MenuScene extends ViewScene {
  private city!: City
  private title!: Phaser.GameObjects.Text
  private story!: Phaser.GameObjects.Text
  private share!: Phaser.GameObjects.Text
  private bar!: Phaser.GameObjects.Graphics
  private cards: { box: Phaser.GameObjects.Graphics; ninja: Phaser.GameObjects.Image; name: Phaser.GameObjects.Text; best: Phaser.GameObjects.Text; zone: Phaser.GameObjects.Zone }[] = []
  private start!: Phaser.GameObjects.Container
  private endless!: Phaser.GameObjects.Container
  private shop!: Phaser.GameObjects.Container
  private wallet!: Phaser.GameObjects.Text
  private walletIcon!: Phaser.GameObjects.Image
  private mute!: Phaser.GameObjects.Text
  private full!: Phaser.GameObjects.Text
  private hub!: Phaser.GameObjects.Text

  constructor() { super('Menu') }

  create(): void {
    sound.stop()
    this.city = new City(this)
    this.city.setGlow(cityShare())
    this.title = this.label('НИНДЗЯ СВЕТА', 52).setShadow(0, 0, '#ff2e88', 18, true, true)
    this.story = this.label(storyDone() ? 'Город снова светится, и Тень теперь твой друг!' : 'Город погас. Собирай огоньки и зажигай окна!', 18, '#d9d2ff')
    this.share = this.label(`Город светится на ${percent(cityShare())}`, 17, '#ffd66e').setDepth(1)
    this.bar = this.add.graphics().setScrollFactor(0)
    this.cards = NINJAS.map((ninja) => ({
      box: this.add.graphics().setScrollFactor(0),
      ninja: this.add.image(0, 0, this.open(ninja.id) ? dress(this, ninja.id, wornBy(ninja.id)) : `ninja_${ninja.id}`, 0).setScrollFactor(0).setOrigin(0.62, 1).setScale(0.52),
      name: this.label(this.open(ninja.id) ? ninja.name : '???', 20),
      best: this.label(!this.open(ninja.id) ? 'пройди историю' : save.best[ninja.id] > 0 ? `рекорд ${save.best[ninja.id]} м` : 'рекорда пока нет', 14, '#ffd66e'),
      zone: this.add.zone(0, 0, 156, 205).setScrollFactor(0).setInteractive({ useHandCursor: true })
        .on('pointerdown', () => {
          sound.unlock()
          if (!this.open(ninja.id)) { return }
          save.ninja = ninja.id
          store()
          sound.jump()
          this.layout()
        })
    }))
    this.start = this.button('ИСТОРИЯ', 194, 0x00f0ff, () => { this.openStory() }, 24)
    this.endless = this.button('ЗАБЕГ', 194, 0xff4fd8, () => { this.run() }, 24)
    this.shop = this.button('МАГАЗИН', 194, 0xffd23f, () => { this.openShop() }, 24)
    // A dot says that the lights are enough for something new
    if (canBuy()) { this.shop.add(this.add.circle(92, -24, 9, 0xff2e63).setStrokeStyle(2, 0xffffff)) }
    this.wallet = this.label(String(save.wallet), 22, '#ffd66e').setOrigin(0, 0.5).setShadow(0, 2, '#000000', 4)
    this.walletIcon = this.add.image(0, 0, 'light').setScrollFactor(0).setScale(0.45)
    this.tweens.add({ targets: this.start, scale: 1.04, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.InOut' })
    this.mute = this.label('', 16, '#d9d2ff').setPadding(12, 12, 12, 12).setInteractive({ useHandCursor: true })
      .on('pointerup', () => { sound.unlock(); sound.toggle(); this.layout() })
    this.full = this.label('', 16, '#d9d2ff').setPadding(12, 12, 12, 12).setInteractive({ useHandCursor: true }).setVisible(offersFull())
      .on('pointerup', () => { sound.unlock(); toggleFull() })
    this.hub = this.label('‹ Все игры', 16, '#d9d2ff').setPadding(12, 12, 12, 12).setInteractive({ useHandCursor: true }).setVisible(hasHub)
      .on('pointerup', () => { toHub() })
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (event.repeat) { return }
      if (event.code === 'Space' || event.code === 'Enter') { this.openStory() }
      if (event.code === 'KeyR') { this.run() }
      if (event.code === 'KeyB') { this.openShop() }
      if (event.code === 'ArrowLeft' || event.code === 'ArrowRight') {
        const choice = NINJAS.filter((n) => this.open(n.id))
        const now = choice.findIndex((n) => n.id === save.ninja)
        save.ninja = choice[(now + (event.code === 'ArrowLeft' ? choice.length - 1 : 1)) % choice.length].id
        store()
        this.layout()
      }
      if (event.code === 'KeyM') { sound.unlock(); sound.toggle(); this.layout() }
    })
    this.watchView()
  }

  update(time: number): void {
    this.city.update(time * 0.05, time / 1000)
    this.cards.forEach((card, i) => { if (this.open(NINJAS[i].id)) { shimmer(card.ninja, wornBy(NINJAS[i].id), time) } })
  }

  private openShop(): void {
    sound.unlock()
    this.scene.start('Shop')
  }

  private run(): void {
    sound.unlock()
    fillForRun()
    this.scene.start('Game', {})
  }

  private openStory(): void {
    sound.unlock()
    fillForRun()
    if (save.chapters === 0) { this.scene.start('Game', { chapter: 0, talk: true }) } else { this.scene.start('Chapters') }
  }

  private open(id: NinjaId): boolean { return id !== 'shadow' || storyDone() }

  protected layout(): void {
    const { w, h, portrait } = this.view
    const middle = w / 2
    const top = portrait ? h / 2 - 330 : 0
    this.city.layout({ ...this.view, ground: portrait ? h - 200 : h - 60 }, portrait ? { x: 0.5, y: top - 60 } : { x: 0.86, y: 118 })
    this.title.setPosition(middle, top + 46).setFontSize(portrait ? 62 : 48)
    this.story.setPosition(middle, top + (portrait ? 104 : 86)).setFontSize(portrait ? 22 : 18)
    const cardY = top + (portrait ? 260 : 212)
    this.cards.forEach((card, i) => {
      const x = middle + (i - 1) * 168
      const chosen = NINJAS[i].id === save.ninja
      const color = NINJAS[i].scarf
      card.box.clear().fillStyle(0x120a30, chosen ? 0.95 : 0.88).fillRoundedRect(x - 78, cardY - 100, 156, 205, 14)
        .lineStyle(chosen ? 4 : 2, chosen ? color : 0x5a5290).strokeRoundedRect(x - 78, cardY - 100, 156, 205, 14)
      card.ninja.setPosition(x, cardY + 48).setAlpha((chosen ? 1 : 0.6) * (wornBy(NINJAS[i].id)?.alpha ?? 1))
      if (!this.open(NINJAS[i].id)) { card.ninja.setTintFill(0x3a3358) }
      card.name.setPosition(x, cardY + 65)
      card.best.setPosition(x, cardY + 88)
      card.zone.setPosition(x, cardY + 2)
    })
    const barY = cardY + (portrait ? 145 : 128)
    this.share.setPosition(middle, barY)
    this.bar.clear().fillStyle(0x120a30, 0.88).fillRoundedRect(middle - 172, barY - 13, 344, 46, 12).fillStyle(0x3a3358).fillRoundedRect(middle - 160, barY + 14, 320, 12, 6)
    if (save.lights > 0) { this.bar.fillStyle(0xffd66e).fillRoundedRect(middle - 160, barY + 14, Math.max(12, 320 * cityShare()), 12, 6) }
    const buttonY = portrait ? barY + 95 : h - 42
    this.start.setPosition(middle - 207, buttonY)
    this.endless.setPosition(middle, buttonY)
    this.shop.setPosition(middle + 207, buttonY)
    const walletY = hasHub ? 60 : 24
    this.walletIcon.setPosition(24, walletY)
    this.wallet.setPosition(40, walletY + 2)
    this.hub.setOrigin(0, 0).setPosition(2, 4)
    this.full.setText(isFull() ? 'Обычный экран' : 'Весь экран').setOrigin(1, 0).setPosition(w - 6, 36)
    this.mute.setText(save.muted ? 'Звук: выкл' : 'Звук: вкл').setOrigin(1, 0).setPosition(w - 6, 4)
  }
}
