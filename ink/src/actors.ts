import Phaser from 'phaser'
import { DROP, FOE, FOES, HERO, PANEL, SERIES } from './config'
import type { Ball, Bin, Drop, Foe, Hero, Wave } from './fight'
import { INK, type ViewScene } from './view'

const Y = (height: number): number => PANEL.floor - height
const HERO_SIZE = 0.52
/** Poses in the picture, see tools/build_art.py */
const POSE = { stand: 0, runA: 1, runB: 2, up: 3, down: 4, slide: 5, blows: [6, 7, 8, 9], air: 8, super: 10, hurt: 11, draw: 9 }

export class HeroActor {
  readonly sprite: Phaser.GameObjects.Sprite
  private readonly shadow: Phaser.GameObjects.Ellipse
  private walked = 0; private lastX = 0; private ghostAt = 0

  constructor(private readonly scene: ViewScene, private readonly layer: Phaser.GameObjects.Container) {
    this.shadow = scene.add.ellipse(0, 0, 96, 16, INK, 0.45)
    this.sprite = scene.add.sprite(0, 0, 'hero', 0).setOrigin(0.5, 382 / 392).setScale(HERO_SIZE)
    layer.add([this.shadow, this.sprite])
  }

  /** The hero flies from panel to panel by himself */
  pose(frame: 'up' | 'down', left: boolean): void { this.sprite.setFrame(POSE[frame]).setFlipX(left).setAngle(0).setScale(HERO_SIZE).setAlpha(1); this.shadow.setVisible(false) }

  update(hero: Hero, time: number, charged: boolean): void {
    const { sprite } = this
    const moved = Math.abs(hero.x - this.lastX)
    this.lastX = hero.x
    let frame: number = POSE.stand
    let angle = 0; let sx = 1; let sy = 1; let lift = 0
    if (hero.state === 'hit') {
      frame = POSE.blows[hero.blow]
      const punch = Math.max(0, 1 - Math.abs(hero.time - SERIES[hero.blow].hit) / 0.09)
      sx = 1 + punch * 0.09; sy = 1 - punch * 0.05
      if (hero.blow === 3) { angle = hero.face * Phaser.Math.Linear(-24, 26, Math.min(1, hero.time / 0.22)) }
    } else if (hero.state === 'charge') {
      // The pencil goes back and trembles
      const share = Math.min(1, hero.time / HERO.heavy.full)
      frame = POSE.blows[3]
      angle = -hero.face * (12 + share * 30) + Math.sin(time * 60) * share * 2
      sx = 1 - share * 0.05
    } else if (hero.state === 'heavy') {
      frame = POSE.blows[3]
      angle = hero.face * Phaser.Math.Linear(-42, 34, Math.min(1, hero.time / 0.14))
      sx = 1.12
    } else if (hero.state === 'lift') {
      frame = POSE.blows[1]
      lift = Math.sin(Math.min(1, hero.time / HERO.lift.time) * Math.PI) * 26
      sy = 1.09; sx = 0.95; angle = -hero.face * 8
    } else if (hero.state === 'air') { frame = POSE.air; angle = hero.face * 14 } else if (hero.state === 'dodge') { frame = POSE.slide; sx = 1.12; sy = 0.86 } else if (hero.state === 'super') {
      const down = hero.time > HERO.super.hit
      frame = down ? POSE.blows[3] : POSE.super
      lift = down ? 0 : Math.sin(Math.min(1, hero.time / HERO.super.hit) * Math.PI * 0.8) * 120
      angle = down ? hero.face * 26 : 0
    } else if (hero.state === 'hurt') { frame = POSE.hurt; angle = -hero.face * 8 } else if (hero.state === 'down') { frame = POSE.hurt; angle = -hero.face * Math.min(82, hero.time * 260) } else if (hero.state === 'drawing') { frame = POSE.draw; angle = Math.sin(hero.time * 34) * 5 } else if (hero.y > 0 || hero.vy !== 0) {
      frame = hero.vy > 0 ? POSE.up : POSE.down
      sy = 1 + Math.min(0.08, Math.abs(hero.vy) / 9000); sx = 2 - sy
    } else if (moved > 0.4) {
      this.walked += moved
      const phase = this.walked / 62
      frame = Math.floor(phase) % 2 === 0 ? POSE.runA : POSE.runB
      lift = Math.abs(Math.sin(phase * Math.PI)) * 9
      angle = hero.face * 3
    } else { sy = 1 + Math.sin(time * 5) * 0.012; this.walked = 0 }
    const sunk = hero.y < 0 ? Math.max(0, 1 + hero.y / 330) : 1
    sprite.setFrame(frame).setFlipX(hero.face < 0).setAngle(angle).setPosition(hero.x, Y(hero.y + lift))
      .setScale(HERO_SIZE * sx * (0.5 + sunk / 2), HERO_SIZE * sy * (0.5 + sunk / 2))
      .setAlpha(sunk * (hero.shield > 0 && hero.state !== 'super' && hero.state !== 'hurt' && Math.floor(time * 16) % 2 ? 0.45 : 1))
    if (hero.state === 'charge' && hero.time > HERO.heavy.full && Math.floor(time * 18) % 2) { sprite.setTintFill(0xfff3b0) } else if (charged) { sprite.setTint(0xffe27a) } else { sprite.clearTint() }
    this.shadow.setVisible(hero.y >= 0).setPosition(hero.x, Y(-3)).setScale(1 - Math.min(0.6, (hero.y + lift) / 400))
    if ((hero.state === 'dodge' || hero.state === 'super' || hero.state === 'heavy') && time > this.ghostAt) { this.ghostAt = time + 0.045; this.ghost() }
  }

  private ghost(): void {
    const { sprite } = this
    const copy = this.scene.add.image(sprite.x, sprite.y, 'hero', sprite.frame.name).setOrigin(0.5, 382 / 392).setFlipX(sprite.flipX).setAngle(sprite.angle).setScale(sprite.scaleX, sprite.scaleY).setAlpha(0.5)
    copy.setTintFill(0xffc81e)
    this.layer.addAt(copy, 0)
    this.scene.tweens.add({ targets: copy, alpha: 0, duration: 240, onComplete: () => { copy.destroy() } })
  }
}

/** Where the head is in every pose of the scribble, from the middle of the feet */
const HEADS = [[-66, 258], [-75, 254], [-60, 234], [-70, 234], [82, 250]]

export class FoeActor {
  readonly sprite: Phaser.GameObjects.Sprite
  private readonly shadow: Phaser.GameObjects.Ellipse
  private readonly sign: Phaser.GameObjects.Text
  private readonly bar: Phaser.GameObjects.Graphics
  /** A shield or a hat, and the ball in the raised fist */
  private readonly thing: Phaser.GameObjects.Image | null = null
  private readonly ball: Phaser.GameObjects.Image | null = null
  readonly boss: boolean
  readonly size: number
  private flash = 0; private kick = 0
  /** The one who has already been on stage is not drawn in again */
  known = false

  constructor(scene: ViewScene, layer: Phaser.GameObjects.Container, private readonly foe: Foe) {
    this.boss = foe.kind === 'boss'
    this.size = this.boss ? 0.8 : 0.53 * FOES[foe.kind].size
    this.shadow = scene.add.ellipse(0, 0, this.boss ? 180 : 110 * FOES[foe.kind].size, 18, INK, 0.45)
    this.sprite = scene.add.sprite(0, 0, this.boss ? 'blot' : 'scribble', 0).setOrigin(0.5, this.boss ? 428 / 440 : 368 / 380)
    this.sign = scene.label('!', this.boss ? 58 : 42, '#ff2d20').setStroke('#ffffff', 10).setVisible(false)
    this.bar = scene.add.graphics()
    layer.add([this.shadow, this.sprite])
    if (foe.kind === 'shield') { this.thing = scene.add.image(0, 0, 'shield').setScale(0.88) }
    if (foe.kind === 'thrower') { this.thing = scene.add.image(0, 0, 'hat').setOrigin(0.5, 0.72).setScale(0.72) }
    if (foe.kind === 'thrower' || this.boss) { this.ball = scene.add.image(0, 0, 'ball').setVisible(false) }
    for (const part of [this.thing, this.ball]) { if (part) { layer.add(part) } }
    layer.add([this.bar, this.sign])
  }

  get height(): number { return (this.boss ? 400 : 330) * this.size }

  hit(power: number): void { this.flash = 0.08; this.kick = power }

  update(dt: number, time: number, wind: number, casts: boolean): void {
    const { foe, sprite, size } = this
    this.flash = Math.max(0, this.flash - dt)
    this.kick = Math.max(0, this.kick - dt * 7)
    let frame = 0; let angle = 0; let sx = 1; let sy = 1; let lift = 0; let alpha = 1; let shift = 0
    sprite.setCrop()
    switch (foe.state) {
      case 'draw': {
        if (this.known) { break }
        // The pencil goes from the feet to the head
        const share = Math.min(1, foe.time / (FOE.draw * 0.85))
        const { width, height } = sprite.frame
        sprite.setCrop(0, height * (1 - share), width, height * share)
        shift = Math.sin(foe.time * 60) * 2
        break
      }
      case 'walk': case 'rest': {
        const tired = foe.state === 'rest'
        if (this.boss) { frame = tired ? 0 : 2; sy = 1 + Math.sin(time * (tired ? 9 : 5)) * (tired ? 0.03 : 0.012) } else {
          frame = !tired && Math.floor(foe.age * 5.5 * (foe.kind === 'small' ? 1.5 : 1)) % 2 ? 1 : 0
          angle = Math.sin(foe.age * 9) * (tired ? 1 : 3)
        }
        break
      }
      case 'wind': {
        const share = Math.min(1, foe.time / wind)
        frame = 2
        angle = -foe.face * share * 8
        sx = 1 - share * 0.06; sy = 1 + share * 0.05
        shift = Math.sin(foe.time * 70) * share * 3
        break
      }
      case 'strike': frame = this.boss ? 1 : 3; sx = 1 + Math.max(0, 0.16 - foe.time) * 0.8; angle = foe.face * 3; break
      case 'hurt': frame = 4; angle = -foe.face * 10; break
      case 'fly': frame = 4; angle = -foe.face * (12 + foe.time * 190); break
      case 'down': frame = 5; break
      case 'dead': frame = 5; alpha = 1 - foe.time / FOE.dead; sx = 1 + foe.time * 0.5; sy = Math.max(0.1, 1 - foe.time * 0.8); break
      case 'sad': frame = 3; sy = 1 + Math.sin(time * 3) * 0.012; break
    }
    if (foe.y < 0) { alpha = Math.max(0, 1 + foe.y / 260) }
    // The drawings look to the left
    sprite.setFrame(frame).setFlipX(foe.face > 0).setAngle(angle).setAlpha(alpha).setPosition(foe.x + shift, Y(foe.y + lift))
      .setScale(size * sx * (1 + this.kick * 0.1), size * sy * (1 - this.kick * 0.1))
    this.carry(frame, time, casts ? Math.min(1, foe.time / wind) : 0)
    if (this.flash > 0) { sprite.setTintFill(0xffffff) } else if (foe.burn > 0) { sprite.setTint(Math.floor(time * 14) % 2 ? 0xff9a4a : 0xffd08a) } else { sprite.clearTint() }
    this.shadow.setPosition(foe.x, Y(-3)).setVisible(foe.y >= 0 && foe.state !== 'draw' && frame !== 5)
    const alarm = foe.state === 'wind'
    this.sign.setVisible(alarm).setPosition(foe.x, Y(this.height + 20)).setScale(1 + Math.sin(time * 26) * 0.12)
    this.strength(alarm)
  }

  private carry(frame: number, time: number, ball: number): void {
    const { foe, sprite, thing } = this
    // The drawing looks to the left, so a foe that looks right is its mirror
    const side = foe.face > 0 ? -1 : 1
    if (foe.kind === 'shield' && thing) {
      const open = foe.state === 'strike' || foe.state === 'rest' || foe.state === 'hurt' || foe.state === 'fly'
      thing.setVisible(foe.guard && frame !== 5).setAlpha(sprite.alpha * (foe.state === 'draw' ? Math.min(1, foe.time) : 1)).setFlipX(foe.face > 0)
        .setPosition(foe.x + foe.face * (open ? -26 : 46), Y(foe.y + (open ? 58 : 74 + Math.sin(time * 9) * 2))).setAngle(open ? -foe.face * 38 : foe.face * 4)
    } else if (thing) {
      const head = HEADS[frame] as [number, number] | undefined
      const turn = Phaser.Math.DegToRad(sprite.angle)
      const [x, y] = head ? [head[0] * side * sprite.scaleX, -(head[1] + 34) * sprite.scaleY] : [0, 0]
      thing.setVisible(Boolean(head) && (foe.state !== 'draw' || foe.time > 0.8)).setAlpha(sprite.alpha).setFlipX(foe.face > 0).setAngle(sprite.angle + side * -12)
        .setPosition(sprite.x + x * Math.cos(turn) - y * Math.sin(turn), sprite.y + x * Math.sin(turn) + y * Math.cos(turn))
    }
    this.ball?.setVisible(foe.state === 'wind' && ball > 0).setScale(ball * (this.boss ? 1.25 : 0.72)).setAngle(time * 260)
      .setPosition(foe.x - foe.face * (this.boss ? -86 : 62), Y(this.boss ? 150 : 158))
  }

  /** How much of a scribble is left; the boss has his own line above */
  private strength(alarm: boolean): void {
    const { foe, bar } = this
    const full = FOES[foe.kind].hp
    bar.clear()
    if (this.boss || alarm || foe.hp >= full || foe.hp <= 0 || foe.state === 'draw') { return }
    const w = 66 * FOES[foe.kind].size
    const y = Y(this.height + foe.y + 10)
    bar.fillStyle(INK).fillRect(foe.x - w / 2 - 3, y - 3, w + 6, 12).fillStyle(0xffffff).fillRect(foe.x - w / 2, y, w, 6)
    bar.fillStyle(0xff3b30).fillRect(foe.x - w / 2, y, w * foe.hp / full, 6)
  }

  destroy(): void { for (const part of [this.sprite, this.shadow, this.sign, this.bar, this.thing, this.ball]) { part?.destroy() } }
}

/** Falling ink and flying waves */
export class Hazards {
  private readonly g: Phaser.GameObjects.Graphics
  private readonly images = new Map<number, Phaser.GameObjects.Image>()

  constructor(private readonly scene: ViewScene, private readonly layer: Phaser.GameObjects.Container) {
    this.g = scene.add.graphics()
    layer.add(this.g)
  }

  /** Everything that lies, is carried or flies */
  private move(id: number, key: string, x: number, height: number, angle: number, scale: number): void {
    const image = this.images.get(id) ?? this.add(id, key)
    image.setPosition(x, Y(height)).setAngle(angle).setScale(scale)
  }

  update(drops: Drop[], waves: Wave[], balls: Ball[], bins: Bin[], time: number): void {
    const { g } = this
    g.clear()
    for (const ball of balls) {
      const size = ball.big ? 1.25 : 0.72
      g.fillStyle(INK, 0.35).fillEllipse(ball.x, Y(-4), 60 * size, 12)
      g.fillStyle(ball.mine ? 0xffc81e : 0x8d4dff, 0.45).fillTriangle(ball.x, Y(ball.y + 26 * size), ball.x, Y(ball.y - 26 * size), ball.x - Math.sign(ball.vx) * 90 * size, Y(ball.y))
      this.move(ball.id, 'ball', ball.x, ball.y, time * 520 * Math.sign(ball.vx), size)
    }
    for (const bin of bins) { this.move(bin.id, 'bin', bin.x, bin.y + (bin.state === 'flying' ? 0 : 34), bin.state === 'flying' ? time * 900 * Math.sign(bin.vx) : bin.state === 'held' ? Math.sin(time * 14) * 5 : 0, 0.64) }
    for (const drop of drops) {
      if (drop.time < 0) { continue }
      const share = Math.min(1, drop.time / DROP.warn)
      g.fillStyle(0xb48cff, 0.25 + share * 0.35).fillEllipse(drop.x, Y(-4), DROP.half * 2 * share, 20 * share)
      g.lineStyle(4, 0xff2d20, 0.9).strokeEllipse(drop.x, Y(-4), DROP.half * 2, 22)
      const image = this.images.get(drop.id) ?? this.add(drop.id, 'drop')
      const fall = Math.max(0, (drop.time - DROP.warn) / DROP.fall)
      image.setPosition(drop.x, Phaser.Math.Linear(24 + Math.sin(drop.time * 30) * 3, PANEL.floor - 30, fall * fall)).setScale(0.6 + share * 0.7)
    }
    for (const [id, image] of this.images) { if (![...drops, ...balls, ...bins].some((d) => d.id === id)) { image.destroy(); this.images.delete(id) } }
    for (const wave of waves) {
      const fade = 1 - Math.abs(wave.x - wave.from) / 640
      for (const [size, color] of [[1, INK], [0.86, 0x8d4dff], [0.55, 0xd9c2ff]] as const) {
        g.fillStyle(color, fade)
        g.fillPoints(Array.from({ length: 17 }, (_, i) => {
          const angle = (i <= 8 ? i / 8 : (16 - i) / 8) * Math.PI - Math.PI / 2
          const thick = i <= 8 ? 46 : 12
          return new Phaser.Geom.Point(wave.x + wave.face * (Math.cos(angle) * thick - 12) * size, Y(82) + Math.sin(angle) * 72 * size)
        }), true)
      }
    }
  }

  private add(id: number, key: string): Phaser.GameObjects.Image {
    const image = this.scene.add.image(0, 0, key)
    this.layer.add(image)
    this.images.set(id, image)
    return image
  }

  clear(): void { this.g.clear(); for (const image of this.images.values()) { image.destroy() } this.images.clear() }
}
