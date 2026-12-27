import Phaser from 'phaser'
import { City } from './city'
import { cityShare, save, storyDone } from './save'
import { fillForRun } from './screen'
import { sound } from './sound'
import { CHAPTERS } from './story'
import { ViewScene } from './view'

/** The list of chapters: finished ones can be played again, the next one is open. */
export class ChaptersScene extends ViewScene {
  private city!: City
  private title!: Phaser.GameObjects.Text
  private back!: Phaser.GameObjects.Text
  private cards: { box: Phaser.GameObjects.Graphics; icon: Phaser.GameObjects.Image; name: Phaser.GameObjects.Text; state: Phaser.GameObjects.Text; zone: Phaser.GameObjects.Zone }[] = []

  constructor() { super('Chapters') }

  create(): void {
    sound.stop()
    this.city = new City(this)
    this.city.setGlow(cityShare())
    this.title = this.label(storyDone() ? 'Город снова светится!' : 'История', 38).setShadow(0, 0, '#ff2e88', 14, true, true)
    this.back = this.label('‹ Меню', 19, '#d9d2ff').setPadding(14, 12, 14, 12).setInteractive({ useHandCursor: true })
      .on('pointerup', () => { this.scene.start('Menu') })
    this.cards = CHAPTERS.map((chapter, i) => ({
      box: this.add.graphics().setScrollFactor(0),
      icon: this.add.image(0, 0, chapter.icon).setScrollFactor(0),
      name: this.label(`${i + 1}. ${chapter.title}`, 17),
      state: this.label('', 14, '#ffd66e'),
      zone: this.add.zone(0, 0, 10, 10).setScrollFactor(0).setInteractive({ useHandCursor: true }).on('pointerup', () => { this.play(i) })
    }))
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (event.repeat) { return }
      if (event.code === 'Escape') { this.scene.start('Menu') }
      if (event.code === 'Space' || event.code === 'Enter') { this.play(Math.min(save.chapters, CHAPTERS.length - 1)) }
      const digit = Number(event.key)
      if (digit >= 1 && digit <= CHAPTERS.length) { this.play(digit - 1) }
    })
    this.watchView()
  }

  update(time: number): void { this.city.update(time * 0.05, time / 1000) }

  private play(chapter: number): void {
    if (chapter > save.chapters) { return }
    sound.unlock()
    fillForRun()
    this.scene.start('Game', { chapter, talk: true })
  }

  protected layout(): void {
    const { w, h, portrait } = this.view
    const count = CHAPTERS.length
    this.city.layout({ ...this.view, ground: portrait ? h - 200 : h - 60 }, { x: 0.86, y: 100 })
    this.back.setOrigin(0, 0).setPosition(4, 4)
    const cardW = portrait ? w - 60 : Math.min(172, (w - 32 - 12 * (count - 1)) / count)
    const cardH = portrait ? 112 : 230
    const top = portrait ? h / 2 - (count * (cardH + 14)) / 2 + 30 : 130
    this.title.setPosition(w / 2, portrait ? top - 60 : 62)
    this.cards.forEach((card, i) => {
      const x = portrait ? w / 2 : w / 2 + (i - (count - 1) / 2) * (cardW + 12)
      const y = portrait ? top + i * (cardH + 14) + cardH / 2 : top + cardH / 2
      const open = i <= save.chapters
      const next = i === save.chapters
      card.box.clear().fillStyle(0x120a30, 0.93).fillRoundedRect(x - cardW / 2, y - cardH / 2, cardW, cardH, 14)
        .lineStyle(next ? 4 : 2, next ? 0x00f0ff : open ? 0xffd66e : 0x5a5290).strokeRoundedRect(x - cardW / 2, y - cardH / 2, cardW, cardH, 14)
      const size = portrait ? 78 : 92
      card.icon.setPosition(portrait ? x - cardW / 2 + 66 : x, portrait ? y : y - 48).setScale(size / Math.max(card.icon.width, card.icon.height))
      if (open) { card.icon.clearTint().setAlpha(1) } else { card.icon.setTint(0x000000).setAlpha(0.55) }
      card.name.setText(portrait ? `${i + 1}. ${CHAPTERS[i].title}` : `${i + 1}\n${CHAPTERS[i].title}`).setFontSize(portrait ? 26 : 17)
        .setWordWrapWidth(portrait ? 0 : cardW - 14).setOrigin(portrait ? 0 : 0.5, 0.5).setAlpha(open ? 1 : 0.5)
        .setPosition(portrait ? x - cardW / 2 + 130 : x, portrait ? y - 14 : y + 42)
      card.state.setText(i < save.chapters ? 'пройдено' : next ? 'играть' : 'закрыто').setFontSize(portrait ? 18 : 14).setOrigin(portrait ? 0 : 0.5, 0.5)
        .setPosition(portrait ? x - cardW / 2 + 130 : x, portrait ? y + 22 : y + 96).setAlpha(open ? 1 : 0.5)
      card.zone.setPosition(x, y).setSize(cardW, cardH)
      card.zone.input?.hitArea.setSize(cardW, cardH)
    })
  }
}
