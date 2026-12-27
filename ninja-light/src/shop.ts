import Phaser from 'phaser'
import { City } from './city'
import { NINJAS } from './config'
import { buy, cityShare, save, wear } from './save'
import { SKINS, findSkin, type Skin } from './skins'
import { sound } from './sound'
import { ViewScene } from './view'
import { Trail, dress, shimmer, wornBy } from './wardrobe'

interface Card {
  skin: Skin; box: Phaser.GameObjects.Graphics; ninja: Phaser.GameObjects.Image; name: Phaser.GameObjects.Text
  light: Phaser.GameObjects.Image; state: Phaser.GameObjects.Text; zone: Phaser.GameObjects.Zone
}

/** Outfits for the lights collected in the runs. A tap on a card shows the outfit on the running ninja. */
export class ShopScene extends ViewScene {
  private city!: City
  private title!: Phaser.GameObjects.Text
  private back!: Phaser.GameObjects.Text
  private wallet!: Phaser.GameObjects.Text
  private walletIcon!: Phaser.GameObjects.Image
  private stage!: Phaser.GameObjects.Graphics
  private runner!: Phaser.GameObjects.Image
  private note!: Phaser.GameObjects.Text
  private action: Phaser.GameObjects.Container | null = null
  private trail: Trail | null = null
  private cards: Card[] = []
  private chosen!: Skin
  private foot = { x: 0, y: 0, scale: 1 }

  constructor() { super('Shop') }

  create(): void {
    sound.stop()
    this.action = null
    this.trail = null
    this.chosen = wornBy(save.ninja) ?? SKINS.find((s) => !save.skins.includes(s.id)) ?? SKINS[0]
    this.city = new City(this)
    this.city.setGlow(cityShare())
    this.title = this.label('Магазин', 38).setShadow(0, 0, '#ff2e88', 14, true, true)
    this.back = this.label('‹ Меню', 19, '#d9d2ff').setPadding(14, 12, 14, 12).setInteractive({ useHandCursor: true })
      .on('pointerup', () => { this.scene.start('Menu') })
    this.wallet = this.label('', 26, '#ffd66e').setShadow(0, 2, '#000000', 4)
    this.walletIcon = this.add.image(0, 0, 'light').setScrollFactor(0).setScale(0.5)
    this.stage = this.add.graphics().setScrollFactor(0)
    this.runner = this.add.image(0, 0, dress(this, save.ninja, null), 1).setScrollFactor(0).setOrigin(0.62, 0.97).setDepth(10)
    this.note = this.label('', 15, '#d9d2ff')
    this.cards = SKINS.map((skin) => ({
      skin,
      box: this.add.graphics().setScrollFactor(0),
      ninja: this.add.image(0, 0, dress(this, save.ninja, skin), 0).setScrollFactor(0).setOrigin(0.62, 1).setAlpha(skin.alpha ?? 1),
      name: this.label(skin.name, 16),
      light: this.add.image(0, 0, 'light').setScrollFactor(0).setScale(0.34),
      state: this.label('', 15, '#ffd66e'),
      zone: this.add.zone(0, 0, 10, 10).setScrollFactor(0).setInteractive({ useHandCursor: true }).on('pointerdown', () => { this.choose(skin) })
    }))
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (event.repeat) { return }
      if (event.code === 'Escape') { this.scene.start('Menu') }
      if (event.code === 'Space' || event.code === 'Enter') { this.act() }
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[event.code]
      const next = SKINS[SKINS.indexOf(this.chosen) + (step ?? 0)]
      if (step && next) { this.choose(next) }
    })
    this.watchView()
  }

  update(time: number): void {
    this.city.update(time * 0.05, time / 1000)
    const { runner, foot } = this
    const phase = time / 170
    const wave = Math.abs(Math.sin(phase * Math.PI))
    runner.setFrame(Math.floor(phase + 0.5) % 2 === 0 ? 1 : 2).setAngle(3 + wave * 2).setScale(foot.scale, foot.scale * (0.97 + wave * 0.05))
      .setPosition(foot.x, foot.y - wave * 6)
    shimmer(runner, this.chosen, time)
    this.trail?.update(runner, time, 60)
    for (const card of this.cards) { shimmer(card.ninja, card.skin, time) }
  }

  private choose(skin: Skin): void {
    sound.unlock()
    sound.jump()
    this.chosen = skin
    this.layout()
  }

  /** The big button: buy, put on or take off */
  private act(): void {
    sound.unlock()
    const { chosen } = this
    if (!save.skins.includes(chosen.id)) {
      if (!buy(chosen)) { sound.fall(); return }
      wear(save.ninja, chosen.id)
      sound.record()
      this.cameras.main.flash(260, 255, 214, 110)
    } else {
      wear(save.ninja, save.worn[save.ninja] === chosen.id ? '' : chosen.id)
      sound.double()
    }
    this.layout()
  }

  protected layout(): void {
    const { w, h, portrait } = this.view
    const { chosen } = this
    this.city.layout({ ...this.view, ground: portrait ? h - 200 : h - 60 }, { x: 0.86, y: 100 })
    this.back.setOrigin(0, 0).setPosition(4, 4)
    this.wallet.setText(String(save.wallet)).setOrigin(1, 0.5).setPosition(w - 16, 28)
    this.walletIcon.setPosition(w - 16 - this.wallet.width - 18, 26)

    // Wide: the ninja on the left, the cards on the right. Tall: the ninja above the cards.
    const gap = 12
    const stage = portrait ? { x: 30, y: h / 2 - 440, w: w - 60, h: 330 } : { x: 16, y: 74, w: Math.min(330, w * 0.35), h: h - 90 }
    const left = portrait ? 30 : stage.x + stage.w + gap
    const top = portrait ? stage.y + stage.h + gap : 74
    const cardW = (w - left - (portrait ? 30 : 16) - gap * 2) / 3
    const cardH = portrait ? 250 : (h - top - 16 - gap) / 2
    this.title.setPosition(w / 2, portrait ? Math.max(80, stage.y - 46) : 36)

    const own = save.skins.includes(chosen.id)
    const worn = wornBy(save.ninja) === chosen
    const missing = chosen.price - save.wallet
    this.stage.clear().fillStyle(0x120a30, 0.9).fillRoundedRect(stage.x, stage.y, stage.w, stage.h, 16)
      .lineStyle(3, 0x6a5bd0).strokeRoundedRect(stage.x, stage.y, stage.w, stage.h, 16)
    const middle = stage.x + stage.w / 2
    this.foot = { x: middle + (portrait ? 24 : 34), y: stage.y + stage.h - (portrait ? 118 : 128), scale: portrait ? 0.72 : Math.min(0.72, stage.w / 400) }
    this.stage.fillStyle(0xff4fd8).fillRoundedRect(stage.x + 24, this.foot.y + 2, stage.w - 48, 5, 2)
    this.runner.setTexture(dress(this, save.ninja, chosen), 1).clearTint().setAlpha(chosen.alpha ?? 1)
    this.trail?.destroy()
    this.trail = new Trail(this, chosen, 9)
    this.note.setPosition(middle, this.foot.y + 28).setWordWrapWidth(stage.w - 20)
      .setText(own ? `${NINJAS.find((n) => n.id === save.ninja)?.name}: ${worn ? 'этот костюм надет' : 'можно надеть'}`
        : missing > 0 ? `Собери ещё ${missing}` : 'Подойдёт всем ниндзя')
    this.action?.destroy()
    const poor = !own && missing > 0
    this.action = this.button(worn ? 'Снять' : own ? 'Надеть' : `Купить за ${chosen.price}`, Math.min(260, stage.w - 36),
      poor ? 0x5a5290 : worn ? 0x8f87c9 : 0x00f0ff, () => { this.act() }, 21).setPosition(middle, stage.y + stage.h - 40).setAlpha(poor ? 0.7 : 1)

    this.cards.forEach((card, i) => {
      const x = left + (i % 3) * (cardW + gap) + cardW / 2
      const y = top + Math.floor(i / 3) * (cardH + gap) + cardH / 2
      const has = save.skins.includes(card.skin.id)
      const on = findSkin(save.worn[save.ninja]) === card.skin
      const picked = card.skin === chosen
      card.box.clear().fillStyle(0x120a30, 0.92).fillRoundedRect(x - cardW / 2, y - cardH / 2, cardW, cardH, 14)
        .lineStyle(picked ? 4 : 2, picked ? 0x00f0ff : on ? 0xffd66e : 0x5a5290).strokeRoundedRect(x - cardW / 2, y - cardH / 2, cardW, cardH, 14)
      card.ninja.setPosition(x, y + cardH / 2 - 56).setScale(Math.min(0.62, (cardH - 70) / 235))
      card.name.setPosition(x, y + cardH / 2 - 40)
      card.state.setText(on ? 'надет' : has ? 'куплен' : String(card.skin.price)).setPosition(x + (has ? 0 : 9), y + cardH / 2 - 18)
        .setColor(has ? '#9fe8ff' : save.wallet >= card.skin.price ? '#ffd66e' : '#a99fe0')
      card.light.setVisible(!has).setPosition(card.state.x - card.state.width / 2 - 12, card.state.y - 1)
      card.zone.setPosition(x, y).setSize(cardW, cardH)
      card.zone.input?.hitArea.setSize(cardW, cardH)
    })
  }
}
