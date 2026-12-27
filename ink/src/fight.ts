import { BALL, BIN, DROP, FOE, FOES, HERO, INK, MASTER, PANEL, SERIES, SLOW, TURN, type FoeKind, type Gift } from './config'
import type { Panel } from './panels'

/** The rules of one panel, without any drawing. x goes to the right, y is the height above the floor. */

/** `hold` lasts as long as the strike button is down, everything else is a single press */
export interface Input { move: number; jump: boolean; hit: boolean; hold: boolean; lift: boolean; dodge: boolean; super: boolean }
export const REST: Input = { move: 0, jump: false, hit: false, hold: false, lift: false, dodge: false, super: false }

export interface Hero {
  x: number; y: number; vx: number; vy: number; face: 1 | -1
  state: 'free' | 'hit' | 'air' | 'charge' | 'heavy' | 'lift' | 'dodge' | 'super' | 'hurt' | 'drawing' | 'down'
  time: number; blow: number; hp: number; ink: number; shield: number
}
export interface Foe {
  id: number; kind: FoeKind; x: number; y: number; vx: number; vy: number; face: 1 | -1
  state: 'draw' | 'walk' | 'wind' | 'strike' | 'rest' | 'hurt' | 'fly' | 'down' | 'dead' | 'sad'
  time: number; hp: number; burn: number; age: number
  /** Light strikes taken since the last own attack */
  taken: number
  /** Carries a paper shield */
  guard: boolean
  /** How long the hero has been behind */
  turn: number
}
export interface Drop { id: number; x: number; time: number }
export interface Wave { id: number; x: number; from: number; face: 1 | -1; struck: Set<number> }

export interface Ball { id: number; x: number; y: number; vx: number; mine: boolean; big: boolean }
export interface Bin { id: number; x: number; y: number; vx: number; vy: number; state: 'ground' | 'held' | 'flying'; struck: Set<number> }
export type Action = 'hit' | 'take' | 'throw' | 'draw'
export type How = number | 'air' | 'super' | 'wave' | 'heavy' | 'lift' | 'bin' | 'ball'

export type FightEvent =
  | { type: 'swing' | 'jump' | 'land' | 'dodge' | 'perfect' | 'super' | 'slam' | 'hurt' | 'fell' | 'over' | 'clear' | 'bridge' | 'drawing' | 'pencil' | 'rain' | 'charge' | 'heavy' | 'take' | 'throw' }
  | { type: 'struck'; foe: Foe; damage: number; how: How }
  | { type: 'drawn' | 'wind' | 'strike' | 'wall' | 'lost' | 'burn' | 'beaten' | 'blocked' | 'broken' | 'cast'; foe: Foe }
  | { type: 'splash' | 'parry' | 'smash'; x: number }

export interface Carry { hp: number; ink: number; gifts: Gift[] }

export class Fight {
  hero: Hero
  foes: Foe[] = []
  drops: Drop[] = []
  waves: Wave[] = []
  balls: Ball[] = []
  bins: Bin[]
  held: Bin | null = null
  time = 0
  /** Foes move slowly while this lasts */
  slow = 0
  /** The next strike is twice as strong after a dodge at the last moment */
  charged = false
  cleared = false; over = false
  bridge: boolean
  pencil: number | null
  hurts = 0; perfects = 0
  private made = 0
  private nextId = 1
  private want = { hit: 0, jump: 0, dodge: 0, lift: 0 }
  private struck = new Set<number>()
  private pressed = 0
  private seriesWait = 0; private dodgeWait = 0; private airUsed = false
  /** Attacks that the hero has already slipped away from */
  private slipped = new Set<number>()
  private bossPlan = 0; private helpers = 0

  constructor(readonly panel: Panel, readonly carry: Carry, readonly master = false, private readonly random: () => number = Math.random) {
    this.hero = { x: panel.start, y: 0, vx: 0, vy: 0, face: panel.start > PANEL.w / 2 ? -1 : 1, state: 'free', time: 0, blow: 0, hp: carry.hp, ink: carry.ink, shield: 0 }
    this.bridge = !panel.gap
    this.pencil = panel.pencil ?? null
    this.bins = (panel.bins ?? []).map((x) => ({ id: this.nextId++, x, y: 0, vx: 0, vy: 0, state: 'ground', struck: new Set() }))
  }

  /** The boss is going to throw a ball now */
  get bossCasts(): boolean { return this.bossPlan % 3 === 1 }
  get boss(): Foe | undefined { return this.foes.find((f) => f.kind === 'boss') }
  private has(gift: Gift): boolean { return this.carry.gifts.includes(gift) }
  private alive(foe: Foe): boolean { return foe.hp > 0 && !['draw', 'dead', 'sad'].includes(foe.state) }

  /** The hero stands before the hole and nobody disturbs */
  get canDraw(): boolean {
    const { gap } = this.panel
    const { hero } = this
    if (this.bridge || !gap || hero.y !== 0 || this.held) { return false }
    // Those on the far side may still throw something over
    if (this.foes.some((f) => f.state !== 'dead' && (f.x > gap[1]) === (hero.x > gap[1]))) { return false }
    return hero.x > gap[0] - 110 && hero.x < gap[1] + 110
  }

  /** What the strike button does right now */
  get action(): Action {
    const { hero } = this
    if (this.held) { return 'throw' }
    if (hero.y !== 0 || this.balls.some((b) => !b.mine && Math.abs(b.x - hero.x) < 280)) { return 'hit' }
    if (this.canDraw) { return 'draw' }
    return this.binNear && !this.foes.some((f) => this.alive(f) && Math.abs(f.x - hero.x) < 95) ? 'take' : 'hit'
  }

  private get binNear(): Bin | undefined { return this.bins.find((b) => b.state === 'ground' && Math.abs(b.x - this.hero.x) < BIN.reach) }

  /** The hero has come to the edge of a finished panel */
  get atExit(): boolean {
    if (!this.cleared || this.hero.state !== 'free' || this.hero.y !== 0 || this.panel.exits.length === 0) { return false }
    const side = this.exitX
    return side < PANEL.w / 2 ? this.hero.x <= side + 60 : this.hero.x >= side - 60
  }

  /** Where to go when the panel is finished */
  get exitX(): number {
    return this.panel.exits.some((e) => e.side === 'right') || (this.panel.exits[0]?.side === 'down' && this.panel.start < PANEL.w / 2)
      ? PANEL.w - HERO.edge : HERO.edge
  }

  step(dt: number, input: Input): FightEvent[] {
    const events: FightEvent[] = []
    if (this.over) { return events }
    this.time += dt
    this.slow = Math.max(0, this.slow - dt)
    this.callWave()
    this.moveHero(dt, input, events)
    const foeTime = dt * (this.slow > 0 ? SLOW.factor : 1)
    for (const foe of this.foes) { this.moveFoe(foe, foeTime, events) }
    this.spread(foeTime)
    this.moveWaves(dt, events)
    this.moveDrops(foeTime, events)
    this.moveBalls(dt, foeTime, events)
    this.moveBins(dt, events)
    this.foes = this.foes.filter((f) => !(f.state === 'dead' && f.time > FOE.dead))
    this.finish(events)
    return events
  }

  // ---- The hero

  private overGap(x: number): boolean {
    const { gap } = this.panel
    return !this.bridge && gap !== undefined && x > gap[0] && x < gap[1]
  }

  private moveHero(dt: number, input: Input, events: FightEvent[]): void {
    const { hero, want } = this
    hero.time += dt
    hero.shield = Math.max(0, hero.shield - dt)
    this.seriesWait = Math.max(0, this.seriesWait - dt)
    this.dodgeWait = Math.max(0, this.dodgeWait - dt)
    // A press a little too early still counts
    want.hit = input.hit ? 0.24 : Math.max(0, want.hit - dt)
    want.lift = input.lift ? 0.24 : Math.max(0, want.lift - dt)
    this.pressed = input.hold ? this.pressed + dt : 0
    want.jump = input.jump ? 0.13 : Math.max(0, want.jump - dt)
    want.dodge = input.dodge ? 0.16 : Math.max(0, want.dodge - dt)
    const grounded = hero.y === 0 && hero.vy === 0

    if (hero.state === 'free' || hero.state === 'air') {
      hero.vx = input.move * HERO.speed * (this.held ? 0.8 : 1)
      if (hero.state === 'air' && Math.abs(input.move) <= 0.2) {
        // Reaches for the one in the air
        const high = this.foes.find((f) => f.state === 'fly' && f.hp > 0 && Math.abs(f.x - hero.x) < 230)
        if (high && Math.abs(high.x - hero.x) > 80) { hero.vx = Math.sign(high.x - hero.x) * 330 }
      }
      if (hero.state === 'free' && Math.abs(input.move) > 0.2) { hero.face = input.move > 0 ? 1 : -1 }
      this.act(input, grounded, events)
      if (hero.state === 'air') { this.strikeAir(events) }
    } else if (hero.state === 'hit') { this.swing(input, events) } else if (hero.state === 'charge') { this.charge(input, events) } else if (hero.state === 'heavy' || hero.state === 'lift') { this.single(events) } else if (hero.state === 'dodge') {
      hero.vx = hero.face * HERO.dodge.speed
      hero.vy = 0
      if (hero.time >= HERO.dodge.time) { this.become('free'); this.dodgeWait = HERO.dodge.wait }
    } else if (hero.state === 'super') {
      hero.vx = 0
      if (hero.time >= HERO.super.hit && this.struck.size === 0) {
        this.struck.add(0)
        events.push({ type: 'slam' })
        for (const foe of this.foes) {
          if (this.alive(foe) && Math.abs(foe.x - hero.x) < HERO.super.reach) { this.strike(foe, HERO.super.damage, HERO.super.knock, 'super', events) }
        }
      }
      if (hero.time >= HERO.super.time) { this.become('free') }
    } else if (hero.state === 'hurt') {
      hero.vx *= 1 - Math.min(1, dt * 6)
      if (hero.time >= HERO.hurt) { this.become('free') }
    } else if (hero.state === 'drawing') {
      hero.vx = 0
      if (hero.time >= 1) { this.bridge = true; this.become('free'); events.push({ type: 'bridge' }) }
    }
    this.fall(dt, events)
    if (this.pencil !== null && this.foes.length === 0 && Math.abs(hero.x - this.pencil) < 50 && hero.y < 90) {
      this.pencil = null
      hero.hp = HERO.hp
      events.push({ type: 'pencil' })
    }
  }

  private become(state: Hero['state']): void { this.hero.state = state; this.hero.time = 0 }

  /** Starts something new when the hero is free */
  private act(input: Input, grounded: boolean, events: FightEvent[]): void {
    const { hero, want } = this
    if (input.super && grounded && hero.ink >= INK.full) {
      hero.ink = 0
      this.struck.clear()
      this.become('super')
      hero.shield = HERO.super.time + 0.3
      events.push({ type: 'super' })
    } else if (want.dodge > 0 && this.dodgeWait === 0) { this.dodge(input, events) } else if (want.jump > 0 && grounded) { this.leap(events) } else if (want.lift > 0 && grounded && !this.held) { this.startSingle('lift', input, events) } else if (want.hit > 0) {
      const { action } = this
      if (action === 'throw') { this.throwBin(input, events) } else if (action === 'take') {
        const bin = this.binNear
        want.hit = 0
        if (bin) { bin.state = 'held'; this.held = bin; events.push({ type: 'take' }) }
      } else if (grounded && this.foes.some((f) => f.state === 'fly' && f.hp > 0 && f.y > 70 && Math.abs(f.x - hero.x) < 170)) {
        // After the one that was thrown up
        this.leap(events)
        hero.vy = HERO.jump * 0.92
        this.startAir(input, events)
      } else if (action === 'draw') {
        want.hit = 0
        const { gap } = this.panel
        if (gap) { hero.face = hero.x < (gap[0] + gap[1]) / 2 ? 1 : -1 }
        this.become('drawing')
        events.push({ type: 'drawing' })
      } else if (grounded) { this.startBlow(input, events) } else if (!this.airUsed) { this.startAir(input, events) }
    } else if (this.pressed > HERO.heavy.after && grounded && !this.held) { this.become('charge') }
  }

  private startAir(input: Input, events: FightEvent[]): void {
    this.want.hit = 0
    this.airUsed = true
    this.struck.clear()
    this.turn(input)
    this.become('air')
    events.push({ type: 'swing' })
  }

  // ---- A strike with a run-up, and a strike that throws up

  private charge(input: Input, events: FightEvent[]): void {
    const { hero } = this
    const { full, longest } = HERO.heavy
    hero.vx = input.move * 90
    if (Math.abs(input.move) > 0.2) { hero.face = input.move > 0 ? 1 : -1 }
    if (hero.time >= full && hero.time - full < 1 / 119) { events.push({ type: 'charge' }) }
    if (this.want.dodge > 0 && this.dodgeWait === 0) { this.dodge(input, events) } else if (this.want.jump > 0) { this.leap(events) } else if (!input.hold || hero.time > longest) {
      if (hero.time >= full) { this.startSingle('heavy', input, events) } else { this.become('free') }
    }
  }

  private startSingle(kind: 'heavy' | 'lift', input: Input, events: FightEvent[]): void {
    this.want.hit = 0
    this.want.lift = 0
    this.pressed = 0
    this.struck.clear()
    this.turn(input)
    this.become(kind)
    events.push({ type: kind === 'heavy' ? 'heavy' : 'swing' })
  }

  private single(events: FightEvent[]): void {
    const { hero } = this
    const heavy = hero.state === 'heavy'
    const rule = heavy ? HERO.heavy : HERO.lift
    hero.vx = hero.time < 0.1 ? hero.face * (heavy ? HERO.lunge : HERO.lunge / 2) : 0
    if (hero.time >= rule.hit && hero.time < rule.hit + 0.1) {
      for (const foe of this.foes) {
        if (this.inReach(foe, rule.reach)) { this.struck.add(foe.id); this.strike(foe, rule.damage, heavy ? HERO.heavy.knock : 90, heavy ? 'heavy' : 'lift', events) }
      }
    }
    if (hero.time >= rule.time) { this.become('free') }
  }

  // ---- Dustbins

  private throwBin(input: Input, events: FightEvent[]): void {
    const { hero, held } = this
    this.want.hit = 0
    if (!held) { return }
    if (Math.abs(input.move) <= 0.2) {
      const near = this.foes.filter((f) => this.alive(f)).sort((a, b) => Math.abs(a.x - hero.x) - Math.abs(b.x - hero.x))[0]
      if (near) { hero.face = near.x > hero.x ? 1 : -1 }
    }
    Object.assign(held, { state: 'flying', x: hero.x + hero.face * 30, y: hero.y + 120, vx: hero.face * BIN.speed, vy: 60 })
    held.struck.clear()
    this.held = null
    events.push({ type: 'throw' })
  }

  private moveBins(dt: number, events: FightEvent[]): void {
    for (const bin of this.bins) {
      if (bin.state === 'held') { bin.x = this.hero.x; bin.y = this.hero.y + 165 }
      if (bin.state !== 'flying') { continue }
      bin.vy -= 620 * dt
      bin.x += bin.vx * dt
      bin.y += bin.vy * dt
      for (const foe of this.foes) {
        if (this.alive(foe) && !bin.struck.has(foe.id) && Math.abs(foe.x - bin.x) < 40 + FOES[foe.kind].half && Math.abs(foe.y + 70 - bin.y) < 130) {
          bin.struck.add(foe.id)
          this.strike(foe, BIN.damage, BIN.knock, 'bin', events, bin.x - bin.vx)
        }
      }
    }
    const gone = this.bins.filter((b) => b.state === 'flying' && ((b.y <= 0 && !this.overGap(b.x)) || b.y < -200 || b.x < 20 || b.x > PANEL.w - 20))
    for (const bin of gone) { events.push({ type: 'smash', x: Math.max(20, Math.min(PANEL.w - 20, bin.x)) }) }
    this.bins = this.bins.filter((b) => !gone.includes(b))
  }

  // ---- Balls of ink

  private castBall(foe: Foe, events: FightEvent[]): void {
    const big = foe.kind === 'boss'
    this.balls.push({ id: this.nextId++, x: foe.x + foe.face * (big ? 110 : 54), y: BALL.height, vx: foe.face * BALL.speed * (this.master ? 1.25 : 1) * (big ? 1.15 : 1), mine: false, big })
    events.push({ type: 'cast', foe })
  }

  private moveBalls(dt: number, foeTime: number, events: FightEvent[]): void {
    const { hero } = this
    const gone = new Set<Ball>()
    for (const ball of this.balls) {
      ball.x += ball.vx * (ball.mine ? dt : foeTime)
      const ahead = (ball.x - hero.x) * hero.face
      const near = Math.abs(ball.x - hero.x) < (ball.big ? 46 : 34) && hero.y < BALL.height + (ball.big ? 22 : 8)
      if (ball.mine) {
        const foe = this.foes.find((f) => this.alive(f) && Math.abs(f.x - ball.x) < 30 + FOES[f.kind].half)
        if (foe) {
          gone.add(ball)
          this.strike(foe, BALL.damage * (ball.big ? 1.5 : 1), BALL.knock, 'ball', events, ball.x - ball.vx)
          // His own ink knocks the breath out of him
          if (foe.kind === 'boss' && foe.hp > 0) { this.turnTo(foe, 'rest') }
        }
      } else if (['hit', 'heavy', 'lift', 'air'].includes(hero.state) && hero.time < BALL.parry && ahead > -24 && ahead < BALL.reach && hero.y < 150) {
        ball.mine = true
        ball.vx = hero.face * BALL.back
        this.perfects += 1
        hero.ink = Math.min(INK.full, hero.ink + INK.hit * 2)
        events.push({ type: 'parry', x: ball.x })
      } else if (near && hero.state === 'dodge') {
        if (!this.slipped.has(ball.id)) { this.slipped.add(ball.id); this.slip(events) }
      } else if (near && hero.shield === 0) {
        gone.add(ball)
        events.push({ type: 'splash', x: ball.x })
        this.hurt(ball.big ? 2 : 1, ball.x, events)
      }
      if (ball.x < -30 || ball.x > PANEL.w + 30) { gone.add(ball) }
    }
    this.balls = this.balls.filter((b) => !gone.has(b))
  }

  /** Slipped away at the last moment */
  private slip(events: FightEvent[]): void {
    const { hero } = this
    this.perfects += 1
    this.slow = SLOW.time * (this.has('slow') ? 1.7 : 1)
    this.charged = true
    if (this.has('slow')) { hero.hp = Math.min(HERO.hp, hero.hp + 1) }
    events.push({ type: 'perfect' })
  }

  private dodge(input: Input, events: FightEvent[]): void {
    this.want.dodge = 0
    if (Math.abs(input.move) > 0.2) { this.hero.face = input.move > 0 ? 1 : -1 }
    this.slipped.clear()
    this.become('dodge')
    events.push({ type: 'dodge' })
  }

  private leap(events: FightEvent[]): void {
    this.want.jump = 0
    this.become('free')
    this.hero.vy = HERO.jump
    this.airUsed = false
    events.push({ type: 'jump' })
  }

  /** On a phone the hero turns to the nearest foe by itself */
  private turn(input: Input): void {
    const { hero } = this
    if (Math.abs(input.move) > 0.2) { hero.face = input.move > 0 ? 1 : -1; return }
    const near = this.foes.filter((f) => this.alive(f)).sort((a, b) => Math.abs(a.x - hero.x) - Math.abs(b.x - hero.x))[0]
    if (near && Math.abs(near.x - hero.x) < 260 && near.x !== hero.x) { hero.face = near.x > hero.x ? 1 : -1 }
  }

  private startBlow(input: Input, events: FightEvent[]): void {
    const { hero } = this
    this.want.hit = 0
    hero.blow = this.seriesWait > 0 ? (hero.blow + 1) % SERIES.length : 0
    this.struck.clear()
    this.turn(input)
    this.become('hit')
    events.push({ type: 'swing' })
  }

  private swing(input: Input, events: FightEvent[]): void {
    const { hero } = this
    const blow = SERIES[hero.blow]
    // A step after the foe, but not into it
    const close = this.foes.some((f) => this.alive(f) && (f.x - hero.x) * hero.face > 0 && (f.x - hero.x) * hero.face < FOES[f.kind].half + 48)
    hero.vx = hero.time < 0.1 && !close ? hero.face * HERO.lunge : 0
    if (hero.time >= blow.hit && hero.time < blow.hit + 0.1) {
      for (const foe of this.foes) { if (this.inReach(foe, blow.reach)) { this.struck.add(foe.id); this.strike(foe, blow.damage, blow.knock, hero.blow, events) } }
      if (hero.blow === 3 && this.has('twin') && !this.struck.has(-1)) {
        this.struck.add(-1)
        this.waves.push({ id: this.nextId++, x: hero.x + hero.face * 80, from: hero.x, face: hero.face, struck: new Set() })
      }
    }
    // After the strike has landed, the rest may be cut short
    if (hero.time < blow.hit + 0.08) { return }
    this.seriesWait = HERO.series
    if (this.want.dodge > 0 && this.dodgeWait === 0) { this.dodge(input, events) } else if (this.want.jump > 0) { this.leap(events) } else if (hero.time >= blow.time) { this.become('free') }
  }

  private strikeAir(events: FightEvent[]): void {
    const { hero } = this
    if (hero.time > 0.04 && hero.time < 0.3) {
      for (const foe of this.foes) { if (this.inReach(foe, HERO.air.reach)) { this.struck.add(foe.id); this.strike(foe, HERO.air.damage, HERO.air.knock, 'air', events) } }
    }
  }

  private inReach(foe: Foe, reach: number): boolean {
    if (!this.alive(foe) || foe.state === 'down' || this.struck.has(foe.id)) { return false }
    const ahead = (foe.x - this.hero.x) * this.hero.face
    return ahead > -34 && ahead < reach + FOES[foe.kind].half && Math.abs(foe.y - this.hero.y) < 150
  }

  private fall(dt: number, events: FightEvent[]): void {
    const { hero } = this
    if (hero.state !== 'dodge' && (hero.y !== 0 || hero.vy !== 0 || this.overGap(hero.x))) { hero.vy -= HERO.gravity * dt }
    const before = hero.y
    hero.y += hero.vy * dt
    hero.x += hero.vx * dt
    const { gap } = this.panel
    if (hero.y < -12 && gap) {
      // Inside the hole the walls hold
      hero.x = Math.max(gap[0] + 20, Math.min(gap[1] - 20, hero.x))
      if (hero.y < -330) {
        hero.x = this.panel.start > gap[1] ? gap[1] + 70 : gap[0] - 70
        hero.y = 0
        hero.vy = 0
        events.push({ type: 'fell' })
        this.hurt(1, hero.x, events, true)
        hero.vx = 0
      }
    } else if (hero.y <= 0 && hero.vy <= 0 && !this.overGap(hero.x)) {
      if (before > 0) { events.push({ type: 'land' }) }
      hero.y = 0
      hero.vy = 0
      if (hero.state === 'air') { this.become('free') }
    }
    hero.x = Math.max(HERO.edge, Math.min(PANEL.w - HERO.edge, hero.x))
  }

  private hurt(damage: number, from: number, events: FightEvent[], sure = false): void {
    const { hero } = this
    if (!sure && (hero.shield > 0 || hero.state === 'dodge')) { return }
    hero.hp = Math.max(0, hero.hp - damage * (this.master ? MASTER.damage : 1))
    this.hurts += 1
    this.seriesWait = 0
    this.charged = false
    if (this.held) { Object.assign(this.held, { state: 'ground', x: hero.x, y: 0 }); this.held = null }
    hero.shield = HERO.shield
    hero.vx = (hero.x >= from ? 1 : -1) * 300
    this.become('hurt')
    events.push({ type: 'hurt' })
    if (hero.hp <= 0) { this.over = true; this.become('down'); events.push({ type: 'over' }) }
  }

  private strike(foe: Foe, damage: number, knock: number, how: How, events: FightEvent[], from = this.hero.x): void {
    const { hero } = this
    if (foe.guard) {
      if (how === 'heavy' || how === 'super' || how === 'bin') { foe.guard = false; events.push({ type: 'broken', foe }) } else if (this.guarding(foe) && (from - foe.x) * foe.face > 0) {
        foe.x += (foe.x >= from ? 1 : -1) * 12
        events.push({ type: 'blocked', foe })
        return
      }
    }
    const strong = this.charged
    if (strong) { damage *= 2; knock = Math.max(knock, 420); this.charged = false }
    if (how !== 'super') { hero.ink = Math.min(INK.full, hero.ink + INK.hit) }
    // The boss guards himself until he gets tired
    if (foe.kind === 'boss' && foe.state !== 'rest') { damage *= 0.6 }
    foe.hp -= damage
    if (this.has('fire')) { foe.burn = Math.max(foe.burn, 1.8) }
    events.push({ type: 'struck', foe, damage, how })
    const away = foe.x >= from ? 1 : -1
    if (foe.hp <= 0) { this.beat(foe, away, knock, events); return }
    if (foe.kind === 'boss') { foe.x += away * 8; return }
    // A big one keeps going unless the strike is a strong one
    if (foe.kind === 'big' && knock < 400) { foe.x += away * 10; return }
    // The third strike in the air sends the foe away
    if (how === 'air' && foe.y > 10 && foe.taken >= 2) { knock = 450 }
    if (foe.kind !== 'big' && (how === 'lift' || (foe.y > 10 && knock < 400))) {
      // Up, and up again: the hero hangs in the air together with the foe
      foe.state = 'fly'
      foe.time = 0
      foe.taken = how === 'lift' ? 0 : foe.taken + 1
      foe.face = away === 1 ? -1 : 1
      foe.vx = away * (how === 'lift' ? 30 : 70)
      foe.vy = how === 'lift' ? HERO.lift.speed : 330
      if (how === 'air') { this.airUsed = false; hero.vy = Math.max(hero.vy, 260) }
      return
    }
    // Light strikes do not stop an arm that is already raised: time to dodge
    if (foe.state === 'wind' && knock < 200) { foe.x += away * 6; return }
    foe.taken += 1
    // A scribble endures the first one and then answers: a series has to be broken off with a dodge
    if (foe.kind === 'normal' && knock < 400 && foe.taken > (this.panel.gentle ? 3 : 1)) {
      foe.x += away * 12
      if (foe.state !== 'strike') { foe.face = away === 1 ? -1 : 1; this.turnTo(foe, 'wind'); events.push({ type: 'wind', foe }) }
      return
    }
    foe.face = away === 1 ? -1 : 1
    foe.vx = away * knock
    foe.time = 0
    if (knock >= 400) { foe.state = 'fly'; foe.vy = 330 } else { foe.state = 'hurt' }
  }

  private beat(foe: Foe, away: number, knock: number, events: FightEvent[]): void {
    foe.time = 0
    foe.vx = 0
    if (foe.kind === 'boss') {
      foe.state = 'sad'
      foe.y = 0
      this.drops = []
      for (const other of this.foes) { if (other !== foe && other.state !== 'dead') { this.beat(other, away, 0, events) } }
    } else if ((knock >= 400 && foe.state !== 'fly') || foe.y > 30) {
      // The last strike sends it flying first
      foe.state = 'fly'
      foe.vx = away * Math.max(150, knock)
      foe.vy = 330
      foe.face = away === 1 ? -1 : 1
      return
    } else { foe.state = 'dead'; foe.y = Math.max(0, foe.y) }
    this.hero.ink = Math.min(INK.full, this.hero.ink + INK.foe)
    events.push({ type: 'beaten', foe })
  }

  // ---- The foes

  private callWave(): void {
    if (this.foes.length > 0 || this.made >= this.panel.waves.length) { return }
    const wave = this.panel.waves[this.made]
    if (wave.afterBridge && !this.bridge) { return }
    this.made += 1
    for (const { kind, x } of wave.foes) { this.add(kind, x) }
  }

  private add(kind: FoeKind, x: number): void {
    // Nobody is drawn on top of the hero
    if (Math.abs(x - this.hero.x) < 130) { x = this.hero.x < PANEL.w / 2 ? this.hero.x + 190 : this.hero.x - 190 }
    this.foes.push({ id: this.nextId++, kind, x, y: 0, vx: 0, vy: 0, face: x > this.hero.x ? -1 : 1, state: 'draw', time: 0, hp: FOES[kind].hp, burn: 0, age: 0, taken: 0, guard: kind === 'shield', turn: 0 })
  }

  private moveFoe(foe: Foe, dt: number, events: FightEvent[]): void {
    const rule = FOES[foe.kind]
    const { hero } = this
    foe.time += dt
    foe.age += dt
    if (foe.burn > 0 && this.alive(foe)) {
      const before = Math.ceil(foe.burn / 0.6)
      foe.burn = Math.max(0, foe.burn - dt)
      if (Math.ceil(foe.burn / 0.6) < before) {
        foe.hp -= foe.kind === 'boss' ? 0.3 : 0.5
        events.push({ type: 'burn', foe })
        if (foe.hp <= 0) { this.beat(foe, 1, 0, events); return }
      }
    }
    const wind = rule.wind * (this.master ? MASTER.wind : 1)
    const rest = rule.rest * (this.master ? MASTER.rest : 1)
    switch (foe.state) {
      case 'draw':
        if (foe.time >= FOE.draw) { this.turnTo(foe, 'walk'); events.push({ type: 'drawn', foe }) }
        break
      case 'walk': this.approach(foe, dt, events); break
      case 'wind':
        if (foe.time >= wind) {
          this.turnTo(foe, 'strike')
          foe.taken = 0
          this.slipped.delete(foe.id)
          if (foe.kind === 'boss' && this.bossPlan % 3 === 2) { this.rain(events) }
          if (foe.kind === 'thrower' || (foe.kind === 'boss' && this.bossPlan % 3 === 1)) { this.castBall(foe, events) }
          events.push({ type: 'strike', foe })
        }
        break
      case 'strike':
        // A lunge after the hero
        if (foe.kind !== 'boss' && foe.kind !== 'thrower' && Math.abs(hero.x - foe.x) > rule.reach * 0.6) { foe.x += foe.face * 330 * dt }
        this.reach(foe, events)
        if (foe.time >= rule.strike) { this.turnTo(foe, 'rest'); if (foe.kind === 'boss') { this.bossPlan += 1; this.callHelpers(foe) } }
        break
      case 'rest': if (foe.time >= rest) { this.turnTo(foe, 'walk') } break
      case 'hurt':
        foe.x += foe.vx * dt * Math.max(0, 1 - foe.time / FOE.hurt) * 2
        if (foe.time >= FOE.hurt) { this.turnTo(foe, 'walk') }
        break
      case 'fly': this.flight(foe, dt, events); break
      case 'down': if (foe.time >= FOE.down) { this.turnTo(foe, 'walk') } break
    }
    foe.x = Math.max(rule.half, Math.min(PANEL.w - rule.half, foe.x))
    if (foe.state !== 'fly' && foe.state !== 'dead') { this.keepOnRoof(foe) }
  }

  /** Open while striking and catching his breath */
  private guarding(foe: Foe): boolean { return foe.state === 'walk' || foe.state === 'wind' || foe.state === 'draw' }

  private turnTo(foe: Foe, state: Foe['state']): void { foe.state = state; foe.time = 0 }

  private keepOnRoof(foe: Foe): void {
    const { gap } = this.panel
    if (!this.overGap(foe.x) || !gap) { return }
    foe.x = foe.x - gap[0] < gap[1] - foe.x ? gap[0] : gap[1]
  }

  private approach(foe: Foe, dt: number, events: FightEvent[]): void {
    const rule = FOES[foe.kind]
    const { hero } = this
    const far = Math.abs(hero.x - foe.x)
    const behind = (hero.x - foe.x) * foe.face < 0
    foe.turn = behind ? foe.turn + dt : 0
    if (foe.guard && foe.turn > 0 && foe.turn < TURN) { return }
    if (far > 4) { foe.face = hero.x > foe.x ? 1 : -1 }
    if (foe.kind === 'thrower') { this.keepAway(foe, far, dt, events); return }
    const busy = this.foes.filter((f) => f !== foe && f.kind !== 'boss' && f.kind !== 'thrower' && (f.state === 'wind' || f.state === 'strike')).length
    const mayStrike = foe.kind === 'boss' || busy < (this.master ? MASTER.together : 1)
    // Those who wait their turn keep a distance
    const goal = mayStrike ? rule.reach * 0.9 : rule.reach + 90
    if (far > goal + 6) { foe.x += foe.face * rule.speed * dt } else if (!mayStrike && far < goal - 30) { foe.x -= foe.face * rule.speed * 0.5 * dt }
    const calm = foe.kind === 'boss' ? 0.55 : 0.12
    if (mayStrike && far <= rule.reach + (foe.kind === 'boss' ? (this.bossPlan % 3 === 1 ? 260 : -30) : 45) && foe.time > calm && hero.y < 160 && hero.state !== 'down') {
      this.turnTo(foe, 'wind')
      events.push({ type: 'wind', foe })
    }
  }

  /** The thrower wants to see the hero from afar */
  private keepAway(foe: Foe, far: number, dt: number, events: FightEvent[]): void {
    const speed = FOES.thrower.speed * dt
    if (far < 250) { foe.x -= foe.face * speed } else if (far > 520) { foe.x += foe.face * speed }
    if (foe.time > 0.5 && far < 640 && this.hero.state !== 'down') { this.turnTo(foe, 'wind'); events.push({ type: 'wind', foe }) }
  }

  private reach(foe: Foe, events: FightEvent[]): void {
    const { hero } = this
    const rule = FOES[foe.kind]
    if (foe.time < 0.04 || foe.kind === 'thrower' || (foe.kind === 'boss' && this.bossPlan % 3 !== 0)) { return }
    const ahead = (hero.x - foe.x) * foe.face
    const high = foe.kind === 'boss' ? 135 : 95 * rule.size
    const hits = ahead > -20 && ahead < rule.reach + 18 && hero.y < high
    if (hero.state === 'dodge') {
      const window = this.has('slow') ? HERO.dodge.time : HERO.dodge.perfect
      if (Math.abs(hero.x - foe.x) < rule.reach + 110 && hero.time < window && !this.slipped.has(foe.id)) {
        this.slipped.add(foe.id)
        this.slip(events)
      }
    } else if (hits && !this.slipped.has(foe.id)) {
      if (hero.shield === 0) { this.slipped.add(foe.id) }
      this.hurt(rule.damage, foe.x, events)
    }
  }

  private flight(foe: Foe, dt: number, events: FightEvent[]): void {
    const rule = FOES[foe.kind]
    foe.vy -= FOE.gravity * dt
    foe.y += foe.vy * dt
    foe.x += foe.vx * dt
    // Nobody flies over the hole: the paper is missing there
    if (this.overGap(foe.x)) { foe.vx = 0 }
    if ((foe.x <= rule.half && foe.vx < 0) || (foe.x >= PANEL.w - rule.half && foe.vx > 0)) {
      // Into the frame of the panel
      foe.vx *= -0.35
      foe.hp -= FOE.wall
      events.push({ type: 'wall', foe })
    }
    if (foe.y < -260) { foe.hp = 0; this.turnTo(foe, 'dead'); this.hero.ink = Math.min(INK.full, this.hero.ink + INK.foe); events.push({ type: 'lost', foe }); return }
    if (foe.y <= 0 && foe.vy < 0 && !this.overGap(foe.x)) {
      foe.y = 0
      foe.vy = 0
      if (foe.hp <= 0) { this.beat(foe, 1, 0, events) } else { this.turnTo(foe, 'down') }
    }
  }

  /** They do not stand inside each other */
  private spread(dt: number): void {
    const walking = this.foes.filter((f) => f.state === 'walk' || f.state === 'rest')
    for (const a of walking) {
      for (const b of walking) {
        const between = b.x - a.x
        if (a !== b && a.kind !== 'boss' && Math.abs(between) < 80) { a.x -= (between === 0 ? (a.id < b.id ? 1 : -1) : Math.sign(between)) * 90 * dt }
      }
    }
  }

  // ---- The last fight

  private rain(events: FightEvent[]): void {
    events.push({ type: 'rain' })
    const places = [this.hero.x, ...Array.from({ length: this.master ? 6 : 4 }, () => 80 + this.random() * (PANEL.w - 160))]
    places.forEach((x, i) => { this.drops.push({ id: this.nextId++, x, time: -i * 0.22 }) })
  }

  private callHelpers(boss: Foe): void {
    const share = boss.hp / FOES.boss.hp
    if ((this.helpers === 0 && share < 0.66) || (this.helpers === 1 && share < 0.33)) {
      this.helpers += 1
      this.add('small', 90)
      this.add('small', PANEL.w - 90)
    }
  }

  private moveDrops(dt: number, events: FightEvent[]): void {
    for (const drop of this.drops) {
      drop.time += dt
      if (drop.time >= DROP.warn + DROP.fall) {
        events.push({ type: 'splash', x: drop.x })
        if (Math.abs(this.hero.x - drop.x) < DROP.half && this.hero.y < 130) { this.hurt(DROP.damage, drop.x, events) }
      }
    }
    this.drops = this.drops.filter((d) => d.time < DROP.warn + DROP.fall)
  }

  private moveWaves(dt: number, events: FightEvent[]): void {
    for (const wave of this.waves) {
      wave.x += wave.face * 760 * dt
      for (const foe of this.foes) {
        if (this.alive(foe) && !wave.struck.has(foe.id) && Math.abs(foe.x - wave.x) < 40 + FOES[foe.kind].half) {
          wave.struck.add(foe.id)
          this.strike(foe, 1.5, 240, 'wave', events, wave.from)
        }
      }
    }
    this.waves = this.waves.filter((w) => Math.abs(w.x - w.from) < 620)
  }

  private finish(events: FightEvent[]): void {
    if (this.cleared || this.over || this.made < this.panel.waves.length || !this.bridge) { return }
    if (this.foes.some((f) => f.state !== 'dead' && f.state !== 'sad')) { return }
    this.cleared = true
    this.slow = 0
    this.balls = []
    events.push({ type: 'clear' })
  }
}
