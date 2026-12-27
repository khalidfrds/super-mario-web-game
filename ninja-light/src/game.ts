import Phaser from 'phaser'
import { Cast, storyNinja } from './cast'
import { City } from './city'
import { CHASE, FINALE, LIGHT, NINJAS, RUN, STAR, type NinjaId } from './config'
import { ThingView } from './enemies'
import { Run, type Light, type Roof, type RunEvent, type Star, type Thing } from './run'
import { cityShare, finishChapter, finishRun, learn, percent, save } from './save'
import type { Skin } from './skins'
import { sound } from './sound'
import { CHAPTERS, type Chapter, type Line } from './story'
import { Talk } from './talk'
import { ViewScene } from './view'
import { Trail, dress, rainbow, shimmer, wornBy } from './wardrobe'

const STEP = 1 / 120
const NINJA_SCALE = 0.4
type Mode = 'talk' | 'run' | 'pause' | 'over'
type RoofView = { wall: Phaser.GameObjects.TileSprite; lights: Phaser.GameObjects.TileSprite; edge: Phaser.GameObjects.Rectangle; halo: Phaser.GameObjects.Rectangle }

export class GameScene extends ViewScene {
  private run!: Run
  /** Number of the chapter, or -1 in the endless run */
  private number = -1
  private chapter: Chapter | null = null
  private withTalk = false
  private cast: Cast | null = null
  private talk: Talk | null = null
  private look: NinjaId = 'blue'
  private skin: Skin | null = null
  private trail!: Trail
  private bright = 0
  private mode: Mode = 'run'
  private city!: City
  private ninja!: Phaser.GameObjects.Image
  private shadow!: Phaser.GameObjects.Ellipse
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter
  private dust!: Phaser.GameObjects.Particles.ParticleEmitter
  private roofs = new Map<number, RoofView>()
  private things = new Map<number, ThingView>()
  private stars = new Map<number, Phaser.GameObjects.Image>()
  private flames = new Map<number, Phaser.GameObjects.Image>()
  private metres!: Phaser.GameObjects.Text
  private best!: Phaser.GameObjects.Text
  private count!: Phaser.GameObjects.Text
  private countIcon!: Phaser.GameObjects.Image
  private hearts: Phaser.GameObjects.Image[] = []
  private pauseIcon!: Phaser.GameObjects.Graphics
  private dashIcon!: Phaser.GameObjects.Graphics
  private dashLabel!: Phaser.GameObjects.Text
  private starIcon!: Phaser.GameObjects.Image
  private starCount!: Phaser.GameObjects.Text
  private hint!: Phaser.GameObjects.Text
  private panel: Phaser.GameObjects.Container | null = null
  private jump = false; private hold = false; private dash = false; private star = false; private jumpPointer = -1
  private rest = 0; private glow = 0; private startGlow = 0; private ghostAt = 0; private slow = 0; private overAt = 0
  private cameraY = 0; private taught = new Set<string>(); private hintUntil = 0; private passed = false

  constructor() { super('Game') }

  init(data: { chapter?: number; talk?: boolean }): void {
    this.number = data.chapter ?? -1
    this.chapter = CHAPTERS[this.number] ?? null
    this.withTalk = data.talk ?? false
  }

  create(): void {
    this.run = new Run(Math.random, this.chapter?.rules ?? null)
    this.mode = 'run'
    this.look = this.chapter ? storyNinja().id : save.ninja
    this.skin = wornBy(this.look)
    this.cast = null
    this.talk = null
    this.bright = 0
    this.roofs.clear(); this.things.clear(); this.stars.clear(); this.flames.clear(); this.taught.clear()
    this.panel = null
    this.jump = this.hold = this.dash = this.star = false
    this.jumpPointer = -1
    this.rest = this.ghostAt = this.slow = this.cameraY = this.hintUntil = 0
    this.passed = false
    // Every run starts a bit brighter as the city collects lights
    this.startGlow = this.glow = this.chapter ? this.chapter.glow[0] : cityShare() * 0.55

    this.city = new City(this)
    this.city.setGlow(this.glow)
    this.shadow = this.add.ellipse(0, 0, 54, 9, 0x000000, 0.4).setDepth(4)
    this.ninja = this.add.image(0, 0, dress(this, this.look, this.skin), 1).setOrigin(0.62, 0.97).setScale(NINJA_SCALE).setDepth(10)
    this.trail = new Trail(this, this.skin, 8)
    this.sparks = this.add.particles(0, 0, 'glow', {
      speed: { min: 40, max: 190 }, lifespan: 420, scale: { start: 0.16, end: 0 }, tint: 0xffce68, blendMode: 'ADD', emitting: false
    }).setDepth(12)
    this.dust = this.add.particles(0, 0, 'glow', {
      speedX: { min: -130, max: 20 }, speedY: { min: -60, max: -10 }, lifespan: 340, scale: { start: 0.15, end: 0 }, alpha: { start: 0.5, end: 0 }, tint: 0xbfd2ff, emitting: false
    }).setDepth(9)
    this.makeHud()
    this.listen()
    sound.glow = this.glow
    this.watchView()
    if (this.chapter) {
      this.cast = new Cast(this, this.chapter, this.run)
      this.cast.begin(this.withTalk)
    }
    if (this.chapter && this.withTalk) {
      this.speak(this.chapter.intro, () => { this.time.delayedCall(250, () => { this.go() }) })
    } else { this.go() }
    this.sync(0)
  }

  /** The run begins */
  private go(): void {
    this.mode = 'run'
    this.jump = this.dash = this.star = this.hold = false
    sound.play()
    if (this.chapter) { this.say(this.chapter.goal, 3.2) }
  }

  private speak(lines: Line[], then: () => void): void {
    this.mode = 'talk'
    this.talk = new Talk(this, this.view, lines, (line) => {
      if (!line.act) { return }
      this.cast?.act(line.act, this.ninja)
      if (line.act === 'lantern' || line.act === 'kittenHome') { sound.record(); this.bright = 0.12 }
      if (line.act === 'share') { sound.record(); this.bright = 1 }
    }, () => { this.talk = null; then() })
  }

  // ---- Controls: a tap jumps, the round buttons dash and throw

  private listen(): void {
    this.input.addPointer(2)
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      sound.unlock()
      const x = pointer.x / this.view.ratio
      const y = pointer.y / this.view.ratio
      if (this.talk) { this.talk.tap(x, y); return }
      if (this.mode !== 'run') { return }
      if (x > this.view.w - 64 && y < 64) { this.pause(); return }
      const { r, dash, star, y: buttonY } = this.buttons()
      const toDash = Phaser.Math.Distance.Between(x, y, dash, buttonY)
      const toStar = Phaser.Math.Distance.Between(x, y, star, buttonY)
      if (Math.min(toDash, toStar) < r + 20) {
        if (toDash < toStar) { this.dash = true } else { this.star = true }
        return
      }
      this.jump = this.hold = true
      this.jumpPointer = pointer.id
    })
    const release = (pointer: Phaser.Input.Pointer): void => { if (pointer.id === this.jumpPointer) { this.hold = false } }
    this.input.on('pointerup', release)
    this.input.on('pointerupoutside', release)

    const jumpKeys = ['Space', 'ArrowUp', 'KeyW']
    const dashKeys = ['ShiftLeft', 'ShiftRight', 'ArrowRight', 'KeyD', 'KeyX']
    const starKeys = ['KeyF', 'KeyJ', 'ArrowDown', 'KeyS']
    this.input.keyboard?.addCapture('SPACE,UP,DOWN,LEFT,RIGHT')
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (event.repeat) { return }
      sound.unlock()
      if (event.code === 'Escape' || event.code === 'KeyP') { if (this.mode === 'run') { this.pause() } else if (this.mode === 'pause') { this.resumeRun() } }
      if (event.code === 'KeyM') { sound.toggle() }
      if (this.talk) {
        if (event.code === 'Escape') { this.talk.finish() } else if (event.code === 'Space' || event.code === 'Enter') { this.talk.next() }
        return
      }
      if (this.mode === 'run') {
        if (jumpKeys.includes(event.code)) { this.jump = this.hold = true }
        if (dashKeys.includes(event.code)) { this.dash = true }
        if (starKeys.includes(event.code)) { this.star = true }
      } else if (event.code === 'Space' || event.code === 'Enter') {
        if (this.mode === 'pause') { this.resumeRun() } else if (this.panel && this.time.now > this.overAt + 700) { this.onward() }
      }
    })
    this.input.keyboard?.on('keyup', (event: KeyboardEvent) => { if (jumpKeys.includes(event.code)) { this.hold = false } })

    const hidden = (): void => {
      if (document.hidden) { sound.sleep(); if (this.mode === 'run') { this.pause() } } else { sound.unlock() }
    }
    const blurred = (): void => { if (this.mode === 'run') { this.pause() } }
    document.addEventListener('visibilitychange', hidden)
    window.addEventListener('blur', blurred)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      document.removeEventListener('visibilitychange', hidden)
      window.removeEventListener('blur', blurred)
    })
  }

  /** Both buttons are under the left thumb, the rest of the screen jumps */
  private buttons(): { r: number; y: number; dash: number; star: number } {
    const r = this.view.portrait ? 54 : 40
    return { r, y: this.view.h - r - (this.view.portrait ? 60 : 16), dash: r + 22, star: r * 3 + 46 }
  }

  // ---- The loop

  update(time: number, delta: number): void {
    this.keepSmooth(delta)
    if (this.mode === 'run') {
      this.slow = Math.max(0, this.slow - delta / 1000)
      // A slow page gives a slower game, never a jump through a house
      this.rest += Math.min(delta / 1000, 0.05) * (this.slow > 0 ? 0.35 : 1)
      while (this.rest >= STEP && !this.run.over && !this.run.finished) {
        this.rest -= STEP
        const events = this.run.step(STEP, { jump: this.jump, hold: this.hold, dash: this.dash, star: this.star })
        this.jump = this.dash = this.star = false
        for (const event of events) { this.show(event) }
      }
    }
    const target = this.brightness()
    this.glow += (target - this.glow) * Math.min(1, delta / 500)
    sound.glow = this.glow
    this.city.setGlow(this.glow)
    this.city.update(this.run.x, time / 1000)
    this.sync(delta / 1000)
  }

  private brightness(): number {
    const { chapter, run } = this
    if (!chapter) { return Math.min(1, this.startGlow + run.lightCount / LIGHT.forFullGlow) }
    // The closer the Shadow, the darker the city
    if (chapter.rules.hunter && run.goalX === Infinity) { return 0.12 + 0.5 * Math.max(0, run.gap) / CHASE.mostGap }
    const [from, to] = chapter.glow
    return Math.min(1, from + (to - from) * run.progress + this.bright)
  }

  private show(event: RunEvent): void {
    const { x, y } = this.run
    switch (event.type) {
      case 'jump': sound.jump(); this.dust.explode(6, x - 8, y); break
      case 'double': sound.double(); this.sparks.explode(8, x, y - 6); break
      case 'dash': sound.dash(); this.dust.explode(10, x - 20, y - 34); break
      case 'land': sound.land(); this.dust.explode(7, x, y); break
      case 'throw': sound.throw(); break
      case 'aim': case 'alert': sound.alert(); break
      case 'block': sound.clang(); this.sparks.explode(10, x + 14, y - 42); break
      case 'reload': this.tweens.add({ targets: this.starIcon, scale: { from: 0.75, to: 0.5 }, duration: 260 }); break
      case 'stomp': this.shake(0.005); this.dust.explode(12, x, y); break
      case 'beaten': this.beaten(event.thing); break
      case 'light': sound.light(); this.sparks.explode(7, event.light.x, event.light.y); this.takeLight(event.light); break
      case 'roof': this.lightRoof(event.roof); break
      case 'hit': sound.hit(); this.shake(0.012); this.slow = 0.35; break
      case 'fall': sound.fall(); this.shake(0.008); break
      case 'rescue': this.sparks.explode(16, x, y - 30); break
      case 'over': this.finish(); break
      case 'grabbed': sound.hit(); this.shake(0.014); this.say('Тень догнала! Собирай огоньки!'); break
      case 'helper': sound.record(); this.sparks.explode(26, event.roof.x + event.roof.w * 0.6, event.roof.y - 40); this.say('Мы светим тебе! Беги!'); break
      case 'caught':
        sound.record()
        this.cast?.caught()
        this.say(this.chapter?.rules.quarry === 'kitten' ? 'Рыжик пойман!' : 'Тень остановилась')
        break
      case 'goal': this.arrive(); break
    }
  }

  /** The Shadow's spell breaks: lights fly out and the enemy stops */
  private beaten(thing: Thing): void {
    const y = thing.y - (thing.kind === 'drone' ? thing.lift : 50)
    sound.clang()
    this.sparks.explode(24, thing.x, y)
    const plus = this.label(`+${STAR.reward}`, 24, '#ffd66e').setScrollFactor(1).setPosition(thing.x, y - 40).setDepth(20).setShadow(0, 2, '#000000', 4)
    this.tweens.add({ targets: plus, y: y - 100, alpha: 0, duration: 900, onComplete: () => { plus.destroy() } })
  }

  private shake(power: number): void { this.cameras.main.shake(220, power) }

  private takeLight(light: Light): void {
    this.flames.get(light.id)?.destroy()
    this.flames.delete(light.id)
    this.tweens.add({ targets: this.countIcon, scale: { from: 0.68, to: 0.5 }, duration: 160 })
  }

  private lightRoof(roof: Roof): void {
    const view = this.roofs.get(roof.id)
    if (!view) { return }
    this.tweens.add({ targets: view.lights, alpha: 1, duration: 450 })
    view.edge.setFillStyle(this.neon(roof.id))
    view.halo.setFillStyle(this.neon(roof.id), 0.22)
  }

  private neon(id: number): number { return [0x00f0ff, 0xff4fd8, 0xffd23f][id % 3] }

  /** In the chase the ninja runs further right, to see who follows */
  private get anchor(): number {
    return this.chapter?.rules.hunter ? Math.round(this.view.w * (this.view.portrait ? 0.34 : 0.38)) : this.view.ninja
  }

  /** Brings the picture in line with the rules */
  private sync(dt: number): void {
    const run = this.run
    const { view } = this
    // During a conversation the roof moves up, clear of the text
    const talkLift = this.talk && !view.portrait ? 62 + Math.max(0, run.y * 0.7) : 0
    this.cameraY += (Phaser.Math.Clamp(run.y * 0.3, -60, 30) + talkLift - this.cameraY) * Math.min(1, dt * 5)
    this.cameras.main.setScroll(run.x - this.anchor, this.cameraY - view.ground)

    this.match(this.roofs, run.roofs, (roof) => this.makeRoof(roof), (v) => { Object.values(v).forEach((o) => { o.destroy() }) })
    this.match(this.things, run.things, (thing) => new ThingView(this, thing, this.label('!', 34, '#ff4a5e')), (v) => { v.destroy() })
    for (const thing of run.things) { this.things.get(thing.id)?.update(thing, thing.x - run.x, this.time.now) }
    this.match(this.stars, run.stars, (star) => this.makeStar(star), (v) => { v.destroy() })
    for (const star of run.stars) {
      const picture = this.stars.get(star.id)?.setPosition(star.x, star.y)
      if (star.mine) { picture?.setAngle(this.time.now * 1.4) }
    }
    this.match(this.flames, run.lights.filter((l) => !l.taken), (light) =>
      this.add.image(light.x, light.y, 'light').setScale(0.62).setDepth(6), (v) => { v.destroy() })
    const beat = Math.sin(this.time.now / 170)
    for (const light of this.flames.values()) { light.setScale(0.62 + beat * 0.04) }

    // Two running poses, with a bob and a lean to make them flow
    const { ninja } = this
    const phase = run.x / (62 + run.speed * 0.06)
    ninja.setPosition(run.x, run.y)
    if (this.mode === 'talk' || run.finished) {
      ninja.setFrame(0).setAngle(0).setScale(NINJA_SCALE, NINJA_SCALE * (1 + Math.sin(this.time.now / 380) * 0.012))
    } else if (run.dashing) {
      ninja.setFrame(1).setAngle(10).setScale(NINJA_SCALE * 1.12, NINJA_SCALE * 0.9)
      if (this.time.now > this.ghostAt) { this.ghostAt = this.time.now + 28; this.ghost() }
    } else if (run.onRoof) {
      const wave = Math.abs(Math.sin(phase * Math.PI))
      ninja.setFrame(Math.floor(phase + 0.5) % 2 === 0 ? 1 : 2).setAngle(3 + wave * 2).setScale(NINJA_SCALE, NINJA_SCALE * (0.97 + wave * 0.05))
      ninja.y -= wave * 5
    } else {
      ninja.setFrame(3).setAngle(Phaser.Math.Clamp(run.vy * 0.018, -12, 14)).setScale(NINJA_SCALE * (run.vy < 0 ? 0.97 : 1), NINJA_SCALE * (run.vy < 0 ? 1.04 : 1))
    }
    ninja.setAlpha(run.shield > 0 && !run.over && this.mode === 'run' && !run.finished && Math.floor(this.time.now / 80) % 2 === 0 ? 0.35 : this.skin?.alpha ?? 1)
    shimmer(ninja, this.skin, this.time.now)
    if (this.mode === 'run' && !run.finished) { this.trail.update(ninja, this.time.now) }
    const under = run.roofs.find((r) => run.x > r.x && run.x < r.x + r.w && run.y <= r.y + 2)
    this.shadow.setVisible(Boolean(under))
    if (under) { this.shadow.setPosition(run.x, under.y + 3).setScale(Phaser.Math.Clamp(1 - (under.y - run.y) / 320, 0.3, 1)) }

    this.cast?.update(this.time.now, ninja, this.mode === 'talk', view.portrait)
    this.syncHud()
  }

  /** Adds pictures for new items and removes those of old ones */
  private match<T extends { id: number }, V>(views: Map<number, V>, items: T[], make: (item: T) => V, remove: (view: V) => void): void {
    const alive = new Set(items.map((item) => item.id))
    for (const [id, view] of views) { if (!alive.has(id)) { remove(view); views.delete(id) } }
    for (const item of items) { if (!views.has(item.id)) { views.set(item.id, make(item)) } }
  }

  private makeRoof(roof: Roof): RoofView {
    const depth = 900
    // Friends appear together with their roof
    if (roof.helper) { this.cast?.helper(roof.helper, roof.x + roof.w * 0.6, roof.y) }
    if (roof.x + FINALE.goal === this.run.goalX) { this.cast?.end(this.run.goalX, roof.y) }
    const color = roof.lit ? this.neon(roof.id) : 0x6a62a0
    const tile = (key: string): Phaser.GameObjects.TileSprite =>
      this.add.tileSprite(roof.x, roof.y + 6, roof.w, depth, key).setOrigin(0).setDepth(1)
    return {
      wall: tile('wall'),
      lights: tile('wallLights').setAlpha(roof.lit ? 1 : 0),
      halo: this.add.rectangle(roof.x - 4, roof.y - 5, roof.w + 8, 16, color, roof.lit ? 0.22 : 0.08).setOrigin(0).setDepth(2),
      edge: this.add.rectangle(roof.x, roof.y, roof.w, 6, color).setOrigin(0).setDepth(3)
    }
  }

  private makeStar(star: Star): Phaser.GameObjects.Image {
    return star.mine
      ? this.add.image(star.x, star.y, 'star').setScale(0.42).setDepth(11)
      : this.add.image(star.x, star.y, 'rivalStar').setScale(0.62).setDepth(11)
  }

  private ghost(): void {
    const { ninja } = this
    const color = this.skin?.trail === 'rainbow' ? rainbow(this.time.now / 900, 0.8) : this.skin?.scarf ?? NINJAS.find((n) => n.id === this.look)?.scarf ?? 0xffffff
    const ghost = this.add.image(ninja.x, ninja.y, ninja.texture.key, ninja.frame.name).setOrigin(0.62, 0.97)
      .setScale(ninja.scaleX, ninja.scaleY).setAngle(ninja.angle).setTintFill(color).setAlpha(0.4).setDepth(8)
    this.tweens.add({ targets: ghost, alpha: 0, duration: 260, onComplete: () => { ghost.destroy() } })
  }

  // ---- Numbers, hearts and hints

  private makeHud(): void {
    const top = <T extends Phaser.GameObjects.Components.Depth & Phaser.GameObjects.Components.ScrollFactor>(item: T): T => { item.setDepth(40); item.setScrollFactor(0); return item }
    this.metres = top(this.label('0 м', 32)).setOrigin(0, 0).setShadow(0, 2, '#000000', 4)
    this.best = top(this.label('', 15, '#cfc6ff')).setOrigin(0, 0).setShadow(0, 1, '#000000', 3)
    this.count = top(this.label('0', 26, '#ffd66e')).setOrigin(1, 0.5).setShadow(0, 2, '#000000', 4)
    this.countIcon = top(this.add.image(0, 0, 'light')).setScale(0.5)
    this.hearts = Array.from({ length: RUN.hearts }, () => top(this.add.image(0, 0, 'heart')).setScale(0.5))
    this.pauseIcon = top(this.add.graphics())
    this.dashIcon = top(this.add.graphics())
    this.dashLabel = top(this.label('РЫВОК', 15))
    this.starIcon = top(this.add.image(0, 0, 'star')).setScale(0.5)
    this.starCount = top(this.label('', 17)).setShadow(0, 1, '#000000', 3)
    this.hint = top(this.label('', 26)).setShadow(0, 2, '#000000', 6, true, true).setAlpha(0)
  }

  protected layout(): void {
    const { w, h, portrait } = this.view
    this.city.layout(this.view)
    const top = portrait ? 30 : 12
    this.metres.setPosition(16, top)
    this.best.setPosition(17, top + 38)
    this.hearts.forEach((heart, i) => { heart.setPosition(w / 2 + (i - 1) * 36, top + 18) })
    this.count.setPosition(w - 74, top + 18)
    this.hint.setPosition(w / 2, portrait ? h * 0.2 : 112)
    this.pauseIcon.clear().fillStyle(0x160c38, 0.75).fillRoundedRect(w - 56, top - 4, 44, 44, 10).fillStyle(0xffffff)
      .fillRect(w - 42, top + 8, 6, 20).fillRect(w - 32, top + 8, 6, 20)
    this.talk?.layout(this.view)
    if (this.panel) { this.panel.setPosition(w / 2, h / 2) }
  }

  private syncHud(): void {
    const run = this.run
    const playing = this.mode !== 'talk'
    for (const item of [this.metres, this.best, this.count, this.countIcon, this.pauseIcon, this.dashIcon, this.dashLabel, this.starIcon, this.starCount, ...this.hearts]) { item.setVisible(playing) }
    if (this.chapter) { this.showTask(this.chapter) } else {
      this.metres.setText(`${run.metres} м`)
      const best = save.best[save.ninja]
      const beaten = best > 0 && run.metres > best
      this.best.setText(best === 0 ? '' : beaten ? 'новый рекорд!' : `рекорд ${best} м`).setColor(beaten ? '#ffd66e' : '#cfc6ff')
      if (beaten && !this.passed && this.mode === 'run') { this.passed = true; sound.record(); this.say('НОВЫЙ РЕКОРД!') }
    }
    this.count.setText(String(run.lightCount))
    this.countIcon.setPosition(this.count.x - this.count.width - 18, this.count.y - 2)
    this.hearts.forEach((heart, i) => { heart.setTexture(i < run.hearts ? 'heart' : 'heartOff') })

    const { r, y, dash: x, star } = this.buttons()
    const ready = 1 - run.dashWait / RUN.dashCooldown
    this.dashIcon.clear()
    if (this.chapter) {
      const top = this.metres.y + 34
      this.dashIcon.fillStyle(0x160c38, 0.8).fillRoundedRect(16, top, 170, 11, 5)
        .fillStyle(0xffd66e).fillRoundedRect(16, top, Math.max(11, 170 * run.progress), 11, 5)
    }
    this.dashIcon.fillStyle(0x160c38, 0.6).fillCircle(x, y, r).lineStyle(4, 0x5a5290, 0.8).strokeCircle(x, y, r)
      .lineStyle(5, ready >= 1 ? 0x00f0ff : 0x8f87c9).beginPath()
      .arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.001, ready)).strokePath()
    this.dashLabel.setPosition(x, y).setAlpha(ready >= 1 ? 1 : 0.45)
    // The ring shows how close the next star is
    const armed = run.starsLeft > 0
    const next = run.starsLeft >= STAR.most ? 1 : (run.lightCount % STAR.perLights) / STAR.perLights
    this.dashIcon.fillStyle(0x160c38, 0.6).fillCircle(star, y, r).lineStyle(4, 0x5a5290, 0.8).strokeCircle(star, y, r)
      .lineStyle(5, 0xffd66e).beginPath().arc(star, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.001, next)).strokePath()
      .fillStyle(armed ? 0xff2e63 : 0x3a3358).fillCircle(star + r * 0.72, y - r * 0.72, 14)
    this.starIcon.setPosition(star, y).setAlpha(armed ? 1 : 0.35)
    this.starCount.setPosition(star + r * 0.72, y - r * 0.72).setText(String(run.starsLeft))

    this.teach()
    this.hint.setAlpha(this.run.time < this.hintUntil && this.mode === 'run' ? 1 : 0)
  }

  /** What is left to do in the chapter */
  private showTask(chapter: Chapter): void {
    const { run } = this
    const { rules } = chapter
    const left = run.goalX < Infinity ? 'Почти на месте!'
      : rules.length ? `Осталось ${Math.ceil((rules.length - run.x) / RUN.metre)} м`
        : rules.lights ? `Фонарь ${Math.min(run.lightCount, rules.lights)} / ${rules.lights}`
          : rules.quarry === 'kitten' ? 'До Рыжика' : 'До Тени'
    this.metres.setText(left).setFontSize(22)
    this.best.setText('')
  }

  private say(text: string, seconds = 1.8): void {
    this.hint.setText(text)
    this.hintUntil = this.run.time + seconds
  }

  /** Short lessons: each is shown in two runs, when the thing is in sight */
  private teach(): void {
    if (this.mode !== 'run') { return }
    const run = this.run
    const touch = this.sys.game.device.input.touch
    const once = (key: string, text: string): void => {
      if (this.taught.has(key)) { return }
      this.taught.add(key)
      if (learn(key)) { this.say(text, 2.2) }
    }
    if (run.x > 120 && this.number <= 0 && run.time > this.hintUntil) { once('start', touch ? 'Нажми на экран — прыжок' : 'Пробел — прыжок') }
    const next = run.things.find((t) => t.x > run.x && t.mood !== 'off' && t.mood !== 'gone')
    if (!next || next.x - run.x > run.speed * 1.6) { return }
    if (next.kind === 'rival') { once('rival', 'Прыгай через сюрикен!'); return }
    if (next.x - run.x > run.speed * 1.3) { return }
    if (next.kind === 'robot' && this.taught.has('rival') && run.starsLeft > 0) {
      once('star', touch ? 'Кидай сюрикен!' : 'F — кинуть сюрикен')
      return
    }
    if (next.kind === 'robot') { once('robot', touch ? 'Робот! Нажми дважды' : 'Робот! Пробел дважды') }
    if (next.kind === 'drone') { once('drone', touch ? 'Луч! Жми РЫВОК' : 'Луч! Shift — рывок') }
  }

  // ---- Pause and the end of a run

  private pause(): void {
    this.mode = 'pause'
    this.hold = false
    sound.stop()
    this.tweens.pauseAll()
    this.open(300, [
      { text: 'ПАУЗА', size: 34, y: -98 }
    ], [
      { text: 'Дальше', color: 0x00f0ff, action: () => { this.resumeRun() }, y: -34 },
      { text: 'Звук вкл / выкл', color: 0x8f87c9, action: () => { sound.toggle() }, y: 34 },
      { text: this.chapter ? 'К главам' : 'В меню', color: 0xff4fd8, action: () => { this.leave() }, y: 102 }
    ])
  }

  private resumeRun(): void {
    this.panel?.destroy()
    this.panel = null
    this.tweens.resumeAll()
    this.jump = this.dash = this.star = this.hold = false
    this.mode = 'run'
    sound.play()
  }

  /** The last roof: friends talk, then the next chapter opens */
  private arrive(): void {
    const { chapter } = this
    if (!chapter) { return }
    sound.stop()
    this.speak(chapter.outro, () => {
      this.mode = 'over'
      this.overAt = this.time.now
      const last = this.number === CHAPTERS.length - 1
      const first = last && save.chapters < CHAPTERS.length
      finishChapter(this.number, this.run.lightCount)
      sound.record()
      this.open(first ? 310 : 280, [
        { text: last ? 'Город снова светится!' : `Глава ${this.number + 1} пройдена!`, size: 26, y: first ? -108 : -92 },
        { text: `+${this.run.lightCount} огоньков`, size: 19, y: first ? -68 : -52, color: '#ffd66e' },
        ...(first ? [{ text: 'Тень теперь твой друг:\nвыбери её в меню!', size: 18, y: -28, color: '#9fe8ff' }] : [])
      ], [
        { text: last ? 'В меню' : 'Дальше', color: 0x00f0ff, action: () => { this.onward() }, y: first ? 34 : 6 },
        { text: 'К главам', color: 0xff4fd8, action: () => { this.leave() }, y: first ? 100 : 74 }
      ])
    })
  }

  /** The main button of the closing panel */
  private onward(): void {
    if (!this.chapter) { this.scene.restart({}); return }
    if (!this.run.finished) { this.scene.restart({ chapter: this.number, talk: false }); return }
    if (this.number === CHAPTERS.length - 1) { this.scene.start('Menu') } else { this.scene.restart({ chapter: this.number + 1, talk: true }) }
  }

  private leave(): void { this.scene.start(this.chapter ? 'Chapters' : 'Menu') }

  private finish(): void {
    this.mode = 'over'
    this.overAt = this.time.now
    sound.stop()
    if (this.chapter) {
      sound.over()
      this.time.delayedCall(450, () => {
        this.open(270, [
          { text: 'Попробуем ещё раз?', size: 25, y: -84 },
          { text: this.chapter?.goal ?? '', size: 17, y: -48, color: '#ffd66e' }
        ], [
          { text: 'Ещё раз', color: 0x00f0ff, action: () => { this.onward() }, y: 8 },
          { text: 'К главам', color: 0xff4fd8, action: () => { this.leave() }, y: 76 }
        ])
      })
      return
    }
    const before = cityShare()
    const { metres, lightCount } = this.run
    const record = finishRun(metres, lightCount)
    const full = cityShare() >= 1 && before < 1
    if (record) { sound.record() } else { sound.over() }
    this.time.delayedCall(450, () => {
      this.open(330, [
        { text: `${metres} м`, size: 46, y: -108 },
        { text: record ? 'Новый рекорд!' : `Рекорд ${save.best[save.ninja]} м`, size: 19, y: -70, color: record ? '#ffd66e' : '#cfc6ff' },
        { text: `+${lightCount} огоньков`, size: 21, y: -32, color: '#ffd66e' },
        { text: full ? 'Весь город снова светится!' : `Город светится на ${percent(cityShare())}`, size: 18, y: -4 }
      ], [
        { text: 'Ещё раз', color: 0x00f0ff, action: () => { this.onward() }, y: 48 },
        { text: 'В меню', color: 0xff4fd8, action: () => { this.scene.start('Menu') }, y: 110 }
      ])
    })
  }

  private open(height: number, lines: { text: string; size: number; y: number; color?: string }[],
    buttons: { text: string; color: number; action: () => void; y: number }[]): void {
    this.panel?.destroy()
    const back = this.add.rectangle(0, 0, 4000, 4000, 0x05030f, 0.6).setScrollFactor(0)
    const box = this.add.graphics().setScrollFactor(0).fillStyle(0x140b33, 0.97).fillRoundedRect(-180, -height / 2, 360, height, 18)
      .lineStyle(3, 0x6a5bd0).strokeRoundedRect(-180, -height / 2, 360, height, 18)
    this.panel = this.add.container(this.view.w / 2, this.view.h / 2, [
      back, box,
      ...lines.map((line) => this.label(line.text, line.size, line.color).setPosition(0, line.y)),
      ...buttons.map((item) => this.button(item.text, 240, item.color, item.action, 21).setPosition(0, item.y))
    ]).setScrollFactor(0).setDepth(60)
  }
}
