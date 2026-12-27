import Phaser from 'phaser'
import { Hazards, HeroActor, FoeActor } from './actors'
import { FOES, GIFTS, HERO, MASTER, PANEL, type Gift } from './config'
import { Controls, isTouch } from './controls'
import { Effects } from './effects'
import { Fight, REST, type Carry, type FightEvent } from './fight'
import { Hud } from './hud'
import { Page } from './page'
import { PAGE, type Exit, type Who } from './panels'
import { buzz, finishPage, freshPads, learn, save, store } from './save'
import { sound } from './sound'
import { Style } from './style'
import { Talk } from './talk'
import { HAND, INK, PAPER, YELLOW, ViewScene, css } from './view'

const STEP = 1 / 120
type Mode = 'talk' | 'fight' | 'go' | 'fly' | 'cards' | 'over' | 'end'

export class GameScene extends ViewScene {
  page!: Page; fight!: Fight; mode: Mode = 'talk'
  private index = 0
  private carry!: Carry
  private style!: Style
  /** The points at the entrance: a panel drawn again starts from them */
  private before = { score: 0 }
  private hero!: HeroActor; private foes = new Map<number, FoeActor>(); private hazards!: Hazards; private effects!: Effects
  private controls!: Controls; private hud!: Hud; private talk!: Talk
  private ui!: Phaser.GameObjects.Container; private cards!: Phaser.GameObjects.Container; private mist!: Phaser.GameObjects.Rectangle
  private pads!: Phaser.GameObjects.Container; private saving = false
  private pencil!: Phaser.GameObjects.Graphics; private arrow!: Phaser.GameObjects.Graphics
  /** The villain on stage before the fight starts */
  private guest: Phaser.GameObjects.Sprite | null = null
  private left = 0; private freeze = 0; private clock = 0; private paused = false; private lesson = 0
  private redraw: (() => void) | null = null
  private exit: Exit | null = null

  constructor() { super('Game') }

  create(): void {
    this.index = 0; this.mode = 'talk'; this.foes = new Map(); this.guest = null; this.paused = false; this.redraw = null; this.exit = null
    this.left = 0; this.freeze = 0; this.lesson = 0; this.hinted = false; this.balled = false; this.tipAt = 0; this.saving = false
    this.carry = { hp: HERO.hp, ink: 0, gifts: [] }
    this.style = new Style(save.master)
    this.page = new Page(this, PAGE)
    this.mist = this.add.rectangle(0, 0, 10, 10, 0x1a3bff, 0).setOrigin(0)
    this.pads = this.add.container(0, 0)
    this.ui = this.add.container(0, 0)
    this.cards = this.add.container(0, 0)
    this.arrow = this.add.graphics()
    this.pencil = this.add.graphics()
    this.page.cast.add([this.arrow, this.pencil])
    this.hazards = new Hazards(this, this.page.cast)
    this.hero = new HeroActor(this, this.page.cast)
    this.effects = new Effects(this, this.page.cast)
    this.hud = new Hud(this, this.ui, () => { this.pause() })
    this.controls = new Controls(this, this.pads)
    this.talk = new Talk(this, this.ui, (who) => this.mouth(who))
    this.input.on('pointerdown', (_p: unknown, over: unknown[]) => { sound.unlock(); if (this.mode === 'talk' && over.length === 0 && !this.paused) { this.talk.next() } })
    const key = (event: KeyboardEvent): void => {
      if (event.repeat) { return }
      if (event.code === 'Escape' || event.code === 'KeyP') { this.pause() } else if (this.mode === 'talk' && !this.paused && ['Enter', 'Space', 'KeyJ', 'KeyX'].includes(event.code)) { this.talk.next() }
    }
    const hide = (): void => { if (document.hidden && !this.paused) { this.pause() } }
    window.addEventListener('keydown', key)
    document.addEventListener('visibilitychange', hide)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { window.removeEventListener('keydown', key); document.removeEventListener('visibilitychange', hide) })
    this.watchView()
    sound.play()
    this.enter(0)
  }

  protected layout(): void {
    this.mist.setSize(this.view.w, this.view.h)
    this.page.layout()
    this.hud.layout()
    this.controls.layout()
    this.talk.layout()
    this.redraw?.()
  }

  // ---- The way through the page

  private enter(index: number): void {
    this.index = index
    const panel = PAGE[index]
    this.fight = new Fight(panel, this.carry, save.master)
    this.before = { score: this.style.score }
    this.exit = null
    this.clearStage()
    const corner = this.page.corner(index)
    this.page.cast.setPosition(corner.x, corner.y)
    this.page.look(index)
    this.page.paint(index)
    this.page.drawBridge(index, 0, 1)
    sound.heat = index === PAGE.length - 1 ? 2 : 0
    if (this.boss) {
      this.guest = this.add.sprite(300, PANEL.floor, 'blot', 0).setOrigin(0.5, 428 / 440).setScale(0.8).setFlipX(true)
      this.page.cast.addAt(this.guest, 0)
    }
    this.hero.update(this.fight.hero, 0, false)
    this.speak(panel.before, () => { this.begin() })
  }

  private get boss(): boolean { return PAGE[this.index].waves.some((w) => w.foes.some((f) => f.kind === 'boss')) }

  private speak(lines: typeof PAGE[0]['before'], done: () => void): void {
    this.mode = 'talk'
    this.controls.enable(false)
    this.hud.hint('', 0)
    this.talk.say(lines, done)
  }

  private begin(): void {
    this.mode = 'fight'
    this.controls.enable(true)
    sound.heat = this.boss ? 2 : 1
    if (this.index === 0 && learn('strike')) { this.hud.hint(isTouch() ? 'Веди пальцем слева, бей кнопкой УДАР' : 'Стрелки: идти и прыгать, J: удар, K: рывок, L: супер', 5) }
    if (this.index === 1 && learn('lift')) { this.hud.hint(isTouch() ? 'Левый палец вверх + УДАР: подбрось врага и бей в воздухе' : 'I: подбрось врага, потом J: бей в воздухе', 5) }
    if (this.boss) { this.hud.hint('Клякса устаёт после атаки. Тогда и бей!', 4) }
  }

  private clearStage(): void {
    for (const actor of this.foes.values()) { actor.destroy() }
    this.foes.clear()
    this.hazards.clear()
    this.guest?.destroy()
    this.guest = null
    this.arrow.clear()
    this.mist.setFillStyle(0x1a3bff, 0)
    this.left = 0
    this.freeze = 0
  }

  private mouth(who: Who): { x: number; y: number } | null {
    const { hero } = this.fight
    if (who === 'hero') { return this.page.toScreen(hero.x, 185) }
    if (who === 'blot' && this.boss) {
      const { boss } = this.fight
      const x = boss?.x ?? 300
      return this.page.toScreen(x + (x < PANEL.w / 2 ? 62 : -62), boss?.state === 'sad' ? 200 : 268)
    }
    return null
  }

  private cleared(): void {
    sound.heat = 0
    sound.clear()
    const panel = PAGE[this.index]
    const { hero, boss } = this.fight
    hero.shield = 0
    // A step back, to talk face to face
    if (boss && Math.abs(hero.x - boss.x) < 210) {
      const side = boss.x < PANEL.w / 2 ? 1 : -1
      hero.face = side === 1 ? -1 : 1
      this.tweens.add({ targets: hero, x: boss.x + side * 210, duration: 500, ease: 'Sine.Out' })
    }
    // The last beaten one may still be fading
    this.time.delayedCall(this.boss ? 900 : 550, () => {
      this.speak(panel.after, () => {
        if (panel.gift && this.carry.gifts.length === 0) { this.gifts() } else if (panel.exits.length === 0) { this.finale() } else { this.go() }
      })
    })
  }

  private go(): void {
    const { exits } = PAGE[this.index]
    if (exits.length > 1) { this.choose(exits); return }
    this.exit = exits[0]
    this.mode = 'go'
    this.controls.enable(true)
  }

  private choose(exits: Exit[]): void {
    this.offer('Куда прыгаем?', exits.map((exit) => ({
      title: exit.side === 'down' ? 'ВНИЗ' : 'ВЛЕВО', text: exit.sign ?? '', color: exit.side === 'down' ? 0x9fd8ff : 0xff8b80,
      action: () => { this.exit = exit; this.mode = 'go'; this.controls.enable(true) }
    })))
  }

  private gifts(): void {
    sound.perfect()
    this.offer('Карандаш научился новому. Выбери одно:', GIFTS.map((gift) => ({
      title: gift.title, text: gift.text, color: gift.color, action: () => { this.take(gift.id) }
    })))
  }

  private take(gift: Gift): void {
    this.carry.gifts = [gift]
    const { hero } = this.fight
    this.effects.ring(hero.x, 90, GIFTS.find((g) => g.id === gift)?.color ?? YELLOW, 160)
    this.effects.scraps(hero.x, 100, 16)
    sound.charge()
    this.go()
  }

  /** The hero breaks through the frame into the next panel */
  private fly(exit: Exit): void {
    this.mode = 'fly'
    this.controls.enable(false)
    this.arrow.clear()
    const { hero } = this.fight
    this.carry.hp = Math.min(HERO.hp, Math.ceil(hero.hp) + 2)
    this.carry.ink = hero.ink
    const from = this.page.corner(this.index)
    const to = this.page.corner(exit.to)
    const next = PAGE[exit.to]
    const { sprite } = this.hero
    const goal = { x: to.x - from.x + next.start, y: to.y - from.y + PANEL.floor }
    const side = Math.sign(goal.x - hero.x) || 1
    this.effects.scraps(exit.side === 'down' ? hero.x : hero.x + side * 40, exit.side === 'down' ? 0 : 90, 26)
    this.effects.shout(hero.x, 230, 'ХРУСТЬ!', 0xffffff, 34)
    sound.tear()
    sound.jump()
    this.page.shake(8)
    this.page.look(exit.to, 900)
    const start = { x: sprite.x, y: sprite.y }
    const move = { t: 0 }
    this.tweens.add({
      targets: move, t: 1, duration: 900, ease: 'Sine.InOut',
      onUpdate: () => {
        const { t } = move
        const x = Phaser.Math.Linear(start.x, goal.x, t)
        this.hero.pose(t < 0.55 ? 'up' : 'down', goal.x < start.x)
        sprite.setPosition(x, Phaser.Math.Linear(start.y, goal.y, t) - Math.sin(t * Math.PI) * 190)
      },
      onComplete: () => { sound.land(); this.page.shake(5); this.enter(exit.to); this.effects.puff(next.start, 10) }
    })
  }

  private finale(): void {
    this.mode = 'end'
    this.controls.enable(false)
    const { boss } = this.fight
    const actor = boss && this.foes.get(boss.id)
    if (boss && actor) {
      sound.splash()
      this.effects.splash(boss.x, 80, 40)
      this.effects.shout(boss.x, 260, 'ПЛЮХ!', 0xb48cff, 44)
      actor.destroy()
      this.foes.clear()
      this.fight.foes = []
    }
    this.time.delayedCall(900, () => {
      sound.stop()
      this.hud.layer.setVisible(false)
      this.page.look('all', 1500)
      this.time.delayedCall(1600, () => { this.result() })
    })
  }

  // ---- Windows

  private window(draw: () => void): void {
    this.redraw = () => { this.cards.removeAll(true); draw() }
    this.redraw()
  }

  private closeWindow(): void { this.redraw = null; this.cards.removeAll(true) }

  private shade(alpha: number): void { this.cards.add(this.add.rectangle(0, 0, this.view.w, this.view.h, INK, alpha).setOrigin(0).setInteractive()) }

  private offer(title: string, items: { title: string; text: string; color: number; action: () => void }[]): void {
    this.mode = 'cards'
    this.controls.enable(false)
    this.window(() => {
      const { w, h, portrait } = this.view
      this.shade(0.5)
      const cw = portrait ? w - 90 : Math.min(270, (w - 80) / items.length)
      const ch = portrait ? 190 : 200
      this.cards.add(this.label(title, portrait ? 38 : 28, '#ffffff', HAND).setStroke('#14101c', 8).setWordWrapWidth(w - 60).setPosition(w / 2, portrait ? h * 0.2 : 66))
      items.forEach((item, i) => {
        const place = i - (items.length - 1) / 2
        const card = this.button('', cw, PAPER, () => { this.closeWindow(); sound.tap(); item.action() }, 20, ch)
        const band = this.add.rectangle(0, -ch / 2 + 14, cw - 16, 16, item.color)
        const head = this.label(item.title, portrait ? 24 : 16).setWordWrapWidth(cw - 26).setPosition(0, -ch * 0.12)
        const text = this.label(item.text, portrait ? 30 : 21, '#14101c', HAND).setWordWrapWidth(cw - 30).setPosition(0, ch * 0.26)
        card.add([band, head, text])
        card.setPosition(portrait ? w / 2 : w / 2 + place * (cw + 18), portrait ? h * 0.46 + place * (ch + 26) : h * 0.54).setAngle(portrait ? 0 : place * 2.5)
        this.cards.add(card)
      })
    })
  }

  private pause(): void {
    if (this.saving) { this.closeSettings(); return }
    if (this.paused || this.mode === 'over' || this.mode === 'end' || this.mode === 'cards' || this.mode === 'fly') { return }
    this.paused = true
    sound.stop()
    this.controls.enable(false)
    this.pauseWindow()
  }

  private pauseWindow(): void {
    this.window(() => {
      this.shade(0.6)
      this.menuList('ПАУЗА', '', [
        ['ДАЛЬШЕ', YELLOW, () => { this.closeWindow(); this.paused = false; sound.play(); this.controls.enable(this.mode !== 'talk') }],
        [save.muted ? 'ЗВУК: НЕТ' : 'ЗВУК: ДА', 0xffffff, () => { sound.toggle(); this.redraw?.() }],
        ...(isTouch() ? [['КНОПКИ', 0xffffff, () => { this.settings() }] as [string, number, () => void]] : []),
        ['В МЕНЮ', PAPER, () => { this.scene.start('Menu') }]
      ])
    })
  }

  /** The buttons get the size and the place that fit the hand */
  private settings(): void {
    this.saving = true
    this.controls.edit(true)
    this.children.bringToTop(this.pads)
    this.window(() => {
      const { w, portrait } = this.view
      const s = portrait ? 1.35 : 1
      this.shade(0.72)
      this.cards.add(this.label('Перетащи кнопки туда, где удобно', 24 * s, '#ffffff', HAND).setPosition(w / 2, portrait ? 60 : 24))
      const change = (what: 'size' | 'alpha', by: number, low: number, high: number) => (): void => {
        save.pads[what] = Math.round(Math.max(low, Math.min(high, save.pads[what] + by)) * 100) / 100
        sound.tap()
        this.controls.layout()
      }
      const items: [string, number, () => void][] = [
        ['МЕНЬШЕ', 0xffffff, change('size', -0.1, 0.7, 1.4)], ['БОЛЬШЕ', 0xffffff, change('size', 0.1, 0.7, 1.4)],
        ['БЛЕДНЕЕ', 0xffffff, change('alpha', -0.15, 0.2, 1)], ['ЯРЧЕ', 0xffffff, change('alpha', 0.15, 0.2, 1)],
        ...(typeof navigator.vibrate === 'function' ? [[save.buzz ? 'ДРОЖЬ: ДА' : 'ДРОЖЬ: НЕТ', PAPER, () => { save.buzz = !save.buzz; buzz(40); this.redraw?.() }] as [string, number, () => void]] : []),
        ['СБРОС', PAPER, () => { save.pads = freshPads(); sound.tap(); this.controls.layout() }],
        ['ГОТОВО', YELLOW, () => { this.closeSettings() }]
      ]
      const rows = portrait ? 3 : 2
      const columns = Math.ceil(items.length / rows)
      const wide = Math.min(170 * s, (w - 30) / columns - 10)
      items.forEach(([name, color, action], i) => {
        this.cards.add(this.button(name, wide, color, action, portrait ? 15 : 11.5, 38 * s)
          .setPosition(w / 2 + (i % columns - (columns - 1) / 2) * (wide + 10), (portrait ? 120 : 62) + Math.floor(i / columns) * 48 * s))
      })
    })
  }

  private closeSettings(): void {
    this.saving = false
    this.controls.edit(false)
    store()
    sound.tap()
    this.children.moveBelow(this.pads as unknown as Phaser.GameObjects.GameObject, this.ui as unknown as Phaser.GameObjects.GameObject)
    this.pauseWindow()
  }

  private lost(): void {
    this.mode = 'over'
    this.controls.enable(false)
    sound.stop()
    sound.over()
    this.time.delayedCall(1000, () => {
      this.window(() => {
        this.shade(0.6)
        this.menuList('КАДР СТЁРТ', 'Не вышло? Художники стирают и рисуют снова.', [
          ['ПЕРЕРИСОВАТЬ', YELLOW, () => {
            this.closeWindow()
            this.carry.hp = HERO.hp
            this.style.score = this.before.score
            sound.play()
            this.enter(this.index)
          }],
          ['В МЕНЮ', PAPER, () => { this.scene.start('Menu') }]
        ])
      })
    })
  }

  private menuList(title: string, text: string, items: [string, number, () => void][]): void {
    const { w, h, portrait } = this.view
    const s = portrait ? 1.4 : 1
    const tall = 70 * s
    let y = h / 2 - (items.length * tall + (text ? 60 : 20) * s) / 2 - 8 * s
    this.cards.add(this.label(title, 36 * s, '#ffc81e').setStroke('#14101c', 12).setPosition(w / 2, y))
    if (text) { y += 52 * s; this.cards.add(this.label(text, 24 * s, '#ffffff', HAND).setWordWrapWidth(w - 60).setPosition(w / 2, y)) }
    for (const [name, color, action] of items) { y += tall; this.cards.add(this.button(name, 290 * s, color, () => { sound.tap(); action() }, 20 * s).setPosition(w / 2, y)) }
  }

  private result(): void {
    const { style } = this
    const { grade, score } = style
    const record = finishPage(score, grade, save.master)
    sound.clear()
    let first = true
    this.window(() => {
      const { w, h, portrait } = this.view
      const s = portrait ? 1.3 : 1
      const x = portrait ? w / 2 : w * 0.81
      let y = portrait ? h * 0.5 : 44
      const add = (item: Phaser.GameObjects.Text | Phaser.GameObjects.Container, step: number): void => { this.cards.add(item.setPosition(x, y)); y += step * s }
      add(this.label('СТРАНИЦА ПРОЙДЕНА', 17 * s), 72)
      const color = { S: '#ffc81e', A: '#3ddc84', B: '#37b7ff', C: '#c9c2d8' }[grade]
      const stamp = this.label(grade, 84 * s, color).setStroke('#14101c', 16).setAngle(-8)
      add(stamp, 68)
      if (first) { first = false; stamp.setScale(3); this.tweens.add({ targets: stamp, scale: 1, duration: 260, ease: 'Quad.In', onComplete: () => { sound.strike(3); this.page.shake(10) } }) }
      add(this.label(`${score}${record ? '  РЕКОРД!' : ''}`, 21 * s), 32)
      add(this.label(`Серия ${style.best} · Точных рывков ${style.perfects} · Пропущено ${style.hurts}`, 18 * s, '#14101c', HAND).setWordWrapWidth(portrait ? w - 40 : w * 0.36), portrait ? 38 : 44)
      add(this.label('Продолжение следует…', 26 * s, css(0x6a35d8), HAND), 50)
      add(this.button('ЕЩЁ РАЗ', 250 * s, YELLOW, () => { sound.tap(); this.scene.restart() }, 19 * s), 62)
      add(this.button('В МЕНЮ', 250 * s, 0xffffff, () => { sound.tap(); this.scene.start('Menu') }, 16 * s), 0)
    })
  }

  // ---- Every frame

  update(_time: number, delta: number): void {
    this.keepSmooth(delta)
    const dt = Math.min(0.05, delta / 1000)
    this.clock += dt
    this.page.update(this.paused ? 0 : dt)
    if (this.paused) { return }
    this.freeze = Math.max(0, this.freeze - dt)
    const { fight } = this
    if (this.mode === 'fly') { return }
    const input = this.mode === 'fight' || this.mode === 'go' ? this.controls.take() : REST
    const pressed = input.hit || input.lift || input.dodge || input.jump || input.super
    if (this.freeze === 0 || pressed) {
      // The first swings of all are slower, so there is time to read the hint
      const lazy = this.lesson > 0 && fight.foes.some((f) => f.state === 'wind') ? 0.4 : 1
      if (this.freeze === 0 && this.mode !== 'talk' && this.mode !== 'cards') { this.left += dt * lazy }
      let events: FightEvent[] = []
      let first = true
      while (this.left >= STEP || (first && this.freeze > 0)) {
        this.left = Math.max(0, this.left - STEP)
        events = events.concat(fight.step(STEP, first ? input : { ...REST, move: input.move, hold: input.hold }))
        first = false
      }
      // A press between two steps must not be lost
      if (first && pressed) { events = fight.step(STEP, input); this.left -= STEP }
      this.style.step(dt, events)
      for (const event of events) { this.react(event) }
    }
    this.draw(dt)
    if (this.mode === 'go' && this.exit) {
      this.guide()
      if (fight.atExit) { this.fly(this.exit) }
    }
  }

  private draw(dt: number): void {
    const { fight, clock } = this
    const { hero } = fight
    if (hero.state !== 'down' || this.mode === 'over') { this.hero.update(hero, clock, fight.charged) }
    for (const foe of fight.foes) {
      let actor = this.foes.get(foe.id)
      if (!actor) {
        actor = new FoeActor(this, this.page.cast, foe)
        if (foe.kind === 'boss') { actor.known = true; this.guest?.destroy(); this.guest = null } else { sound.scratch() }
        this.foes.set(foe.id, actor)
        // The hero stays in front of everybody
        this.page.cast.bringToTop(this.hero.sprite)
      }
      actor.update(dt, clock, FOES[foe.kind].wind * (save.master ? MASTER.wind : 1), foe.kind === 'thrower' || fight.bossCasts)
      if (foe.burn > 0 && Math.random() < dt * 22) { this.effects.flame(foe.x, actor.height) }
      if (foe.state === 'draw' && !actor.known && Math.random() < dt * 30) { this.effects.splash(foe.x + (Math.random() - 0.5) * 70, actor.height * foe.time, 1) }
    }
    for (const [id, actor] of this.foes) { if (!fight.foes.some((f) => f.id === id)) { actor.destroy(); this.foes.delete(id) } }
    this.hazards.update(fight.drops, fight.waves, fight.balls, fight.bins, clock)
    this.controls.setAction(fight.action)
    this.tips()
    if (hero.state === 'drawing') { this.page.drawBridge(this.index, Math.min(1, hero.time), hero.face) }
    this.pencil.clear()
    if (fight.pencil !== null && fight.panel.pencil) { this.drawPencil(fight.pencil, 34 + Math.sin(clock * 4) * 7) }
    this.mist.setFillStyle(0x1a3bff, Math.min(0.2, fight.slow * 0.5))
    this.controls.setSuper(hero.ink >= 100 && this.mode === 'fight', clock)
    this.hud.update(dt, fight, this.style)
  }

  private drawPencil(x: number, height: number): void {
    const y = PANEL.floor - height
    this.pencil.fillStyle(0xffffff, 0.35).fillCircle(x, y, 52 + Math.sin(this.clock * 6) * 5)
    this.pencil.fillStyle(INK).fillRect(x - 46, y - 11, 76, 22).fillTriangle(x + 28, y - 13, x + 28, y + 13, x + 58, y)
    this.pencil.fillStyle(0xff8f8f).fillRect(x - 42, y - 7, 12, 14).fillStyle(YELLOW).fillRect(x - 30, y - 7, 58, 14)
    this.pencil.fillStyle(0xf6d9a8).fillTriangle(x + 28, y - 7, x + 28, y + 7, x + 48, y)
  }

  /** A blinking arrow at the edge where the next panel is */
  private guide(): void {
    if (!this.exit) { return }
    const { side } = this.exit
    const left = this.fight.exitX < PANEL.w / 2
    const x = left ? 74 : PANEL.w - 74
    const y = 190 + Math.sin(this.clock * 7) * 9
    const turn = side === 'down' ? Math.PI / 2 : side === 'left' ? Math.PI : 0
    const at = ([[-44, -17], [2, -17], [2, -40], [48, 0], [2, 40], [2, 17], [-44, 17]] as const).map(([a, b]) =>
      new Phaser.Geom.Point(x + a * Math.cos(turn) - b * Math.sin(turn), y + a * Math.sin(turn) + b * Math.cos(turn)))
    this.arrow.clear().fillStyle(YELLOW).fillPoints(at, true).lineStyle(6, INK).strokePoints(at, true, true)
    this.page.cast.bringToTop(this.arrow)
  }

  private react(event: FightEvent): void {
    const { hero } = this.fight
    const { effects } = this
    switch (event.type) {
      case 'swing': sound.swing(); break
      case 'jump': sound.jump(); effects.puff(hero.x); break
      case 'land': sound.land(); effects.puff(hero.x); break
      case 'dodge': sound.dodge(); effects.puff(hero.x, 9); break
      case 'struck': {
        const actor = this.foes.get(event.foe.id)
        const strong = event.how === 'super' || event.how === 'heavy' || event.how === 'bin' || event.how === 'ball' ? 3 : event.how === 3 || event.how === 'lift' ? 2 : event.how === 2 || event.how === 'air' || event.how === 'wave' ? 1 : 0
        const power = Math.max(strong, event.damage >= 4 ? 3 : 0)
        const height = Math.max(40, event.foe.y + (actor?.height ?? 160) * 0.55)
        const x = event.foe.x - Math.sign(event.foe.x - hero.x) * 24
        actor?.hit(0.6 + power * 0.4)
        sound.strike(power)
        if (power >= 2) { buzz(power >= 3 ? 45 : 22) }
        effects.star(x, height, 34 + power * 13, power >= 2 ? 0xff4b3a : YELLOW)
        effects.splash(event.foe.x, height, 4 + power * 5)
        if (power >= 2) { effects.shout(event.foe.x, height + 110, event.how === 'lift' ? 'ОПА!' : undefined) }
        this.freeze = Math.max(this.freeze, [0.035, 0.05, 0.09, 0.12][power])
        this.page.shake([1.5, 3, 8, 12][power])
        break
      }
      case 'wind':
        sound.warn()
        if (this.lesson > 0) { this.hud.hint(isTouch() ? 'Восклицательный знак! Жми РЫВОК!' : 'Восклицательный знак! Жми K!', 1.4) }
        break
      case 'strike': if (event.foe.kind === 'boss') { sound.splash() } else { sound.swing() } break
      case 'drawn':
        if (this.index === 0 && event.foe.id === 1) { this.lesson = learn('dodge') ? 2 : 0 }
        break
      case 'charge': sound.charge(); buzz(15); effects.ring(hero.x, 100, YELLOW, 90, 300); break
      case 'heavy': sound.dodge(); effects.puff(hero.x, 9); break
      case 'take': sound.land(); effects.puff(hero.x, 5); break
      case 'throw': sound.swing(); break
      case 'smash': sound.clang(); buzz(30); this.page.shake(8); effects.scraps(event.x, 20, 14); effects.shout(event.x, 120, 'ДЗЫНЬ!', 0xd3dae8, 30); break
      case 'cast': sound.splash(); effects.splash(event.foe.x + event.foe.face * 60, 95, 5); break
      case 'parry':
        sound.parry()
        buzz(35)
        this.freeze = Math.max(this.freeze, 0.09)
        this.page.shake(6)
        effects.star(event.x, 95, 52, 0x6fd3ff)
        effects.shout(event.x, 210, 'ОТБИЛ!', 0x6fd3ff, 34)
        break
      case 'blocked': {
        const x = event.foe.x + event.foe.face * 46
        sound.block()
        effects.star(x, 90, 26, 0xffffff)
        effects.scraps(x, 90, 3)
        this.page.shake(2)
        if (this.clock > this.tipAt) { this.tipAt = this.clock + 5; this.hud.hint(isTouch() ? 'Щит! Держи УДАР и отпусти, или рывком за спину' : 'Щит! Держи J и отпусти, или рывком за спину: K', 3) }
        break
      }
      case 'broken': sound.tear(); effects.scraps(event.foe.x, 90, 28); effects.shout(event.foe.x, 320, 'ЩИТ В КЛОЧЬЯ!', 0xffffff, 30); break
      case 'perfect':
        buzz(30)
        this.lesson = 0
        sound.perfect()
        effects.ring(hero.x, 90, 0x6fd3ff, 260, 520)
        effects.shout(hero.x, 250, 'ТОЧНО!', 0x6fd3ff, 34)
        this.freeze = 0.1
        if (learn('perfect')) { this.hud.hint('Время замерло: следующий удар вдвое сильнее!', 2.6) }
        break
      case 'super': sound.charge(); effects.ring(hero.x, 110, YELLOW, 130, 450); break
      case 'slam':
        sound.slam()
        buzz(90)
        this.page.shake(20)
        effects.ring(hero.x, 20, 0xffffff, HERO.super.reach, 420)
        effects.ring(hero.x, 20, YELLOW, HERO.super.reach * 0.7, 420)
        effects.scraps(hero.x, 20, 30)
        effects.shout(hero.x, 300, 'КЛЯК-КЛЯК-БУМ!', YELLOW, 44)
        this.freeze = 0.14
        break
      case 'hurt':
        if (this.lesson > 0) { this.lesson -= 1 }
        sound.hurt()
        buzz(60)
        this.page.shake(9)
        effects.shout(hero.x, 230, 'ОЙ!', 0xff5a4d, 32)
        this.freeze = 0.08
        break
      case 'fell': sound.tear(); effects.scraps(hero.x, 0, 12); this.hud.hint('Здесь ничего не нарисовано! Подойди к краю и нажми удар', 3.5); break
      case 'over': this.lost(); break
      case 'beaten':
        sound.splash()
        effects.splash(event.foe.x, 50, 26)
        if (event.foe.kind === 'boss') { this.freeze = 0.3; this.page.shake(22); effects.shout(event.foe.x, 330, 'БА-БАХ!', YELLOW, 56) }
        break
      case 'wall':
        sound.slam()
        this.page.shake(12)
        effects.shout(event.foe.x, 200, 'ОБ РАМКУ!', 0xffffff, 28)
        effects.scraps(event.foe.x, 110, 14)
        break
      case 'lost': sound.tear(); effects.shout(event.foe.x, 90, 'А-А-А!', 0xffffff, 30); break
      case 'burn': effects.flame(event.foe.x, 120); break
      case 'splash': sound.splash(); effects.splash(event.x, 10, 14); break
      case 'rain': this.hud.hint('Чернильный дождь! Уходи из кругов', 2.2); break
      case 'drawing': sound.scratch(); break
      case 'bridge': sound.clear(); effects.shout(hero.x, 230, 'ГОТОВО!', YELLOW, 34); break
      case 'pencil': sound.clear(); effects.ring(hero.x, 80, YELLOW, 150); effects.shout(hero.x, 230, 'ПОЛНЫЙ!', YELLOW, 34); break
      case 'clear': this.cleared(); break
    }
    this.gapHint()
  }

  private tipAt = 0
  /** Tells about a new thing when it is there for the first time */
  private tips(): void {
    if (this.mode !== 'fight') { return }
    const { fight } = this
    if (fight.action === 'take' && learn('bin', 1)) { this.hud.hint(isTouch() ? 'Возьми бак той же кнопкой и кинь во врагов' : 'J: возьми бак и кинь во врагов', 4) }
    if (fight.balls.some((b) => !b.mine) && !this.balled) { this.balled = true; if (learn('ball')) { this.hud.hint('Чернила летят! Ударь по ним, когда они рядом', 3.5) } }
  }
  private balled = false

  private gapHint(): void {
    if (this.fight.panel.gap && !this.fight.bridge && this.fight.foes.every((f) => f.state === 'dead') && this.fight.time > 3 && !this.hinted) {
      this.hinted = true
      this.hud.hint('Мост не дорисован. Подойди к краю и нажми удар', 6)
    }
  }
  private hinted = false
}
