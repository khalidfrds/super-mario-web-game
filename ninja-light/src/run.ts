import { CHASE, ENEMY, FINALE, LIGHT, ROOF, RUN, STAR, THING } from './config'
import type { Rules } from './story'

/** The rules of a run. No drawing here, so a bot can play thousands of metres in a second. */

export type ThingKind = 'vent' | 'robot' | 'drone' | 'rival'
/** calm: on patrol, alert: has seen the ninja, attack: runs or aims, gone: leaves, off: beaten */
export type Mood = 'calm' | 'alert' | 'attack' | 'gone' | 'off'
export interface Roof { id: number; x: number; w: number; y: number; lit: boolean; helper?: 'granny' | 'boy' }
export interface Thing {
  id: number; kind: ThingKind; x: number; y: number
  home: number; mood: Mood; since: number
  /** Robots: runs at the ninja. Drones: the beam goes on and off */
  lively: boolean
  /** Which way a robot walks */
  way: number
  /** Height over the roof */
  lift: number
  beam: 'on' | 'warn' | 'off'
}
export interface Star { id: number; x: number; y: number; mine: boolean; target: Thing | null; life: number }
export interface Light { id: number; x: number; y: number; taken: boolean }
export interface Input { jump: boolean; hold: boolean; dash: boolean; star: boolean }
export type RunEvent =
  | { type: 'jump' | 'double' | 'dash' | 'land' | 'hit' | 'fall' | 'rescue' | 'over' | 'throw' | 'aim' | 'block' | 'reload' | 'caught' | 'grabbed' | 'goal' }
  | { type: 'helper'; roof: Roof }
  | { type: 'beaten' | 'stomp' | 'alert'; thing: Thing }
  | { type: 'light'; light: Light }
  | { type: 'roof'; roof: Roof }

const JUMP_TIME = 2 * RUN.jump / RUN.gravity
const JUMP_HEIGHT = RUN.jump ** 2 / (2 * RUN.gravity)

export class Run {
  x = 0; y = 0; vy = 0
  time = 0; speed: number
  hearts: number = RUN.hearts; lightCount = 0
  onRoof = true; over = false
  dashLeft = 0; dashWait = 0; shield = 0
  roofs: Roof[] = []; things: Thing[] = []; lights: Light[] = []; stars: Star[] = []
  starsLeft: number = STAR.start; starWait = 0
  /** Story: distance to the one who runs ahead, and to the Shadow behind */
  lead: number = CHASE.lead; gap: number = CHASE.gap
  caught = false; finished = false
  /** Where the chapter ends, once its last roof is built */
  goalX = Infinity
  private jumpsUsed = 0; private coyote = 0; private buffer = 0
  private falling = 0; private cut = false; private nextId = 1; private made = 0

  constructor(private readonly random: () => number = Math.random, readonly rules: Rules | null = null) {
    this.speed = this.speedAt(0)
    this.roofs.push({ id: this.nextId++, x: -500, w: 1500, y: 0, lit: true })
    this.lightRow(500, -42, 5)
    this.grow()
  }

  get metres(): number { return Math.max(0, Math.floor(this.x / RUN.metre)) }
  get dashing(): boolean { return this.dashLeft > 0 }

  /** 0 to 1: how much of the chapter is done */
  get progress(): number {
    const { rules } = this
    if (!rules) { return 0 }
    if (this.goalX < Infinity) { return 1 }
    const share = rules.length ? this.x / rules.length : rules.lights ? this.lightCount / rules.lights
      : 1 - (this.lead - CHASE.caught) / (CHASE.lead - CHASE.caught)
    return Math.max(0, Math.min(1, share))
  }

  private speedAt(time: number): number {
    return Math.min(this.rules?.maxSpeed ?? RUN.maxSpeed, (this.rules?.startSpeed ?? RUN.startSpeed) + RUN.speedPerSecond * time)
  }

  step(dt: number, input: Input): RunEvent[] {
    const events: RunEvent[] = []
    if (this.over || this.finished) { return events }
    this.time += dt
    this.speed = this.speedAt(this.time)
    // On the last roof the ninja only walks up to the friends
    if (this.onRoof && this.x > this.goalX - FINALE.goal) { input = { jump: false, hold: false, dash: false, star: false } }
    this.shield = Math.max(0, this.shield - dt)
    this.dashWait = Math.max(0, this.dashWait - dt)
    this.dashLeft = Math.max(0, this.dashLeft - dt)
    this.coyote = this.onRoof ? RUN.coyote : Math.max(0, this.coyote - dt)
    this.buffer = input.jump ? RUN.buffer : Math.max(0, this.buffer - dt)

    if (input.dash && this.dashWait === 0) {
      this.dashLeft = RUN.dashTime
      this.dashWait = RUN.dashCooldown
      this.vy = 0
      events.push({ type: 'dash' })
    }
    if (this.buffer > 0) { this.tryJump(events) }
    if (!input.hold && !this.cut && this.vy < 0) { this.vy *= RUN.shortJump; this.cut = true }

    this.starWait = Math.max(0, this.starWait - dt)
    if (input.star) { this.throwStar(events) }

    this.move(dt, events)
    for (const thing of this.things) { this.live(thing, dt, events) }
    this.flyStars(dt, events)
    this.collect(events)
    this.touch(events)
    this.chase(dt, events)
    this.finale(events)
    this.grow()
    return events
  }

  private tryJump(events: RunEvent[]): void {
    const first = this.onRoof || this.coyote > 0
    if (!first && this.jumpsUsed >= 2) { return }
    this.vy = first ? -RUN.jump : -RUN.doubleJump
    this.jumpsUsed = first ? 1 : 2
    this.onRoof = false
    this.coyote = 0; this.buffer = 0; this.dashLeft = 0; this.cut = false
    events.push({ type: first ? 'jump' : 'double' })
  }

  private move(dt: number, events: RunEvent[]): void {
    const before = this.y
    const nextX = this.x + (this.speed + (this.dashing ? RUN.dashBoost : 0)) * dt
    if (!this.dashing) { this.vy = Math.min(RUN.maxFall, this.vy + RUN.gravity * dt) }
    this.y += this.dashing ? 0 : this.vy * dt

    const roof = this.roofs.find((r) => nextX + RUN.halfWidth > r.x && nextX - RUN.halfWidth < r.x + r.w)
    // The side of a house stops the ninja, unless the feet are almost over the edge
    const blocked = roof && this.y > roof.y + RUN.ledge && before > roof.y + 1
    this.x = blocked ? Math.min(nextX, Math.max(this.x, roof.x - RUN.halfWidth)) : nextX

    const lands = roof && !blocked && this.vy >= 0 && this.y >= roof.y && !(this.dashing && this.y < roof.y)
    if (lands) {
      this.y = roof.y
      this.vy = 0
      this.falling = 0
      if (!this.onRoof) { events.push({ type: 'land' }) }
      this.onRoof = true
      this.jumpsUsed = 0
      this.cut = true
      if (!roof.lit) {
        roof.lit = true
        events.push({ type: 'roof', roof })
        if (roof.helper) {
          this.gap = Math.min(CHASE.mostGap, this.gap + CHASE.helper)
          events.push({ type: 'helper', roof })
        }
      }
      return
    }
    if (this.onRoof && !this.dashing) { this.jumpsUsed = 1 }
    if (!roof || !this.dashing) { this.onRoof = false }
    this.falling = this.y > ROOF.lowest ? this.y - ROOF.lowest : 0
    if (this.falling > RUN.fallDepth) { this.fall(events) }
  }

  private fall(events: RunEvent[]): void {
    events.push({ type: 'fall' })
    if (this.loseHeart(events)) { return }
    const next = this.roofs.find((r) => r.x + r.w > this.x + 150) as Roof
    this.x = Math.max(this.x, next.x + 60)
    this.y = next.y - 190
    this.vy = 0
    this.falling = 0
    this.jumpsUsed = 1
    this.dashLeft = 0
    this.shield = RUN.fallShield
    events.push({ type: 'rescue' })
  }

  /** Returns true when that was the last one */
  private loseHeart(events: RunEvent[]): boolean {
    this.lead = Math.min(CHASE.lead, this.lead + CHASE.leadPerHit)
    this.gap -= CHASE.gapPerHit
    this.hearts -= 1
    if (this.hearts > 0) { return false }
    this.over = true
    events.push({ type: 'over' })
    return true
  }

  private collect(events: RunEvent[]): void {
    for (const light of this.lights) {
      if (light.taken) { continue }
      const dx = light.x - this.x
      const dy = light.y - (this.y - RUN.height / 2)
      if (Math.abs(dx) < LIGHT.radius && Math.abs(dy) < LIGHT.radius + RUN.height / 2) {
        light.taken = true
        events.push({ type: 'light', light })
        this.addLights(1, events)
      }
    }
  }

  private addLights(count: number, events: RunEvent[]): void {
    const before = Math.floor(this.lightCount / STAR.perLights)
    this.lightCount += count
    this.lead -= count * CHASE.leadPerLight
    this.gap = Math.min(CHASE.mostGap, this.gap + count * CHASE.gapPerLight)
    if (Math.floor(this.lightCount / STAR.perLights) > before && this.starsLeft < STAR.most) {
      this.starsLeft += 1
      events.push({ type: 'reload' })
    }
  }

  private touch(events: RunEvent[]): void {
    for (const thing of this.things) {
      if (thing.mood === 'off' || thing.kind === 'rival') { continue }
      const box = THING[thing.kind]
      if (Math.abs(thing.x - this.x) >= box.halfWidth + RUN.halfWidth
        || this.y <= thing.y - box.height || this.y - RUN.height >= thing.y) { continue }
      if (thing.kind === 'robot' && this.vy > 0 && this.y < thing.y - ENEMY.stompAbove) {
        this.vy = -ENEMY.bounce
        this.jumpsUsed = 1
        this.cut = true
        events.push({ type: 'stomp', thing })
        this.beat(thing, events)
        continue
      }
      if (thing.kind === 'drone' && (this.dashing || thing.beam !== 'on')) { continue }
      this.hurt(events)
    }
  }

  private hurt(events: RunEvent[]): void {
    if (this.shield > 0 || this.over) { return }
    events.push({ type: 'hit' })
    this.shield = RUN.hitShield
    this.loseHeart(events)
  }

  // ---- The story

  private chase(dt: number, events: RunEvent[]): void {
    if (!this.rules || this.goalX < Infinity || this.over) { return }
    if (this.rules.quarry) {
      this.lead -= CHASE.leadPerSecond * dt
      if (this.lead <= CHASE.caught && !this.caught) { this.caught = true; events.push({ type: 'caught' }) }
    }
    if (this.rules.hunter) {
      this.gap -= CHASE.gapPerSecond * dt
      if (this.gap < CHASE.touch && this.shield === 0) {
        events.push({ type: 'grabbed' })
        this.shield = RUN.fallShield
        this.loseHeart(events)
        this.gap = CHASE.afterTouch
      }
    }
  }

  /** Once the task is done the houses out of sight give way to the last roof */
  private finale(events: RunEvent[]): void {
    const { rules } = this
    if (!rules || this.over) { return }
    if (this.goalX < Infinity) {
      if (this.x >= this.goalX && this.onRoof) { this.finished = true; events.push({ type: 'goal' }) }
      return
    }
    const done = rules.length ? this.x >= rules.length : rules.lights ? this.lightCount >= rules.lights : this.caught
    if (!done) { return }
    const sight = this.x + FINALE.sight
    const keep = this.roofs.filter((r) => r.x < sight)
    this.roofs = keep
    const last = this.lastRoof()
    const edge = last.x + last.w
    this.things = this.things.filter((t) => t.home < edge)
    this.lights = this.lights.filter((l) => l.x < edge)
    const gap = Math.round(this.speed * JUMP_TIME * 0.45)
    const roof: Roof = { id: this.nextId++, x: edge + gap, w: FINALE.width, y: Math.min(ROOF.lowest, Math.max(ROOF.highest + 60, last.y)), lit: false }
    this.roofs.push(roof)
    this.lightRow(roof.x + 60, roof.y - 42, 8)
    this.goalX = roof.x + FINALE.goal
  }

  /** Height of the path at x for those who run ahead: over the roofs, the gaps and the obstacles */
  path(x: number): number {
    const next = this.roofs.findIndex((r) => r.x + r.w > x)
    if (next < 0) { return this.lastRoof().y }
    const roof = this.roofs[next]
    if (x < roof.x && next > 0) {
      const last = this.roofs[next - 1]
      const k = (x - last.x - last.w) / (roof.x - last.x - last.w)
      return last.y + (roof.y - last.y) * k - 300 * k * (1 - k)
    }
    const hop = this.things.reduce((most, t) => Math.max(most, t.mood === 'off' ? 0 : 1 - ((t.x - x) / 130) ** 2), 0)
    return roof.y - hop * 135
  }

  // ---- Enemies

  private live(thing: Thing, dt: number, events: RunEvent[]): void {
    thing.since += dt
    const distance = thing.x - this.x
    if (thing.mood === 'off') {
      // A broken drone drops onto the roof
      if (thing.kind === 'drone') { thing.lift = Math.max(24, thing.lift - 900 * thing.since * dt) }
      return
    }
    if (thing.kind === 'robot') { this.liveRobot(thing, distance, dt, events) }
    if (thing.kind === 'drone') { this.liveDrone(thing) }
    if (thing.kind === 'rival') { this.liveRival(thing, distance, dt, events) }
  }

  private liveRobot(robot: Thing, distance: number, dt: number, events: RunEvent[]): void {
    if (robot.mood === 'calm') {
      robot.x += robot.way * ENEMY.walk * dt
      if (Math.abs(robot.x - robot.home) > ENEMY.patrol) { robot.way = robot.x > robot.home ? -1 : 1 }
      if (robot.lively && distance > 0 && distance < this.speed * ENEMY.notice) {
        this.setMood(robot, 'alert')
        events.push({ type: 'alert', thing: robot })
      }
    } else if (robot.mood === 'alert') {
      robot.way = -1
      if (robot.since > ENEMY.alert) { this.setMood(robot, 'attack') }
    } else if (distance > -40) {
      robot.x -= ENEMY.charge * dt
    }
  }

  private liveDrone(drone: Thing): void {
    if (!drone.lively) { return }
    drone.x = drone.home + Math.sin(drone.since * 1.7) * ENEMY.droneSway
    const at = drone.since % (ENEMY.beamOn + ENEMY.beamOff)
    drone.beam = at < ENEMY.beamOn ? 'on' : at > ENEMY.beamOn + ENEMY.beamOff - ENEMY.beamWarn ? 'warn' : 'off'
  }

  private liveRival(rival: Thing, distance: number, dt: number, events: RunEvent[]): void {
    if (rival.mood === 'calm' && distance < this.speed * ENEMY.rivalNotice) {
      this.setMood(rival, 'attack')
      events.push({ type: 'aim' })
    } else if (rival.mood === 'attack' && rival.since > ENEMY.aim) {
      this.setMood(rival, 'gone')
      this.stars.push({ id: this.nextId++, x: rival.x - 30, y: rival.y - ENEMY.starHeight, mine: false, target: null, life: 4 })
      events.push({ type: 'throw' })
    } else if (rival.mood === 'gone' && rival.since > 0.25) {
      // Leaps away ahead of the ninja
      const t = rival.since - 0.25
      rival.x += (this.speed + 160) * dt
      rival.lift = 620 * t - 520 * t * t
    }
  }

  private setMood(thing: Thing, mood: Mood): void { thing.mood = mood; thing.since = 0 }

  private beat(thing: Thing, events: RunEvent[]): void {
    this.setMood(thing, 'off')
    thing.beam = 'off'
    events.push({ type: 'beaten', thing })
    this.addLights(STAR.reward, events)
  }

  // ---- Stars

  private throwStar(events: RunEvent[]): void {
    if (this.starsLeft === 0 || this.starWait > 0) { return }
    this.starsLeft -= 1
    this.starWait = STAR.cooldown
    const busy = new Set(this.stars.map((s) => s.target))
    const target = this.things.find((t) => t.kind !== 'vent' && t.mood !== 'off' && t.mood !== 'gone' && !busy.has(t)
      && t.x > this.x + 10 && t.x < this.x + STAR.range) ?? null
    this.stars.push({ id: this.nextId++, x: this.x + 20, y: this.y - 44, mine: true, target, life: STAR.life })
    events.push({ type: 'throw' })
  }

  private flyStars(dt: number, events: RunEvent[]): void {
    for (const star of this.stars) {
      star.life -= dt
      if (!star.mine) {
        star.x -= ENEMY.starSpeed * dt
        const near = Math.abs(star.x - this.x) < ENEMY.starRadius + RUN.halfWidth
          && star.y + ENEMY.starRadius > this.y - RUN.height && star.y - ENEMY.starRadius < this.y
        if (near) {
          star.life = 0
          // A dash knocks it away
          if (this.dashing) { events.push({ type: 'block' }) } else { this.hurt(events) }
        }
        continue
      }
      const { target } = star
      star.x += (this.speed + STAR.speed) * dt
      if (!target || target.mood === 'off') { continue }
      const aim = target.y - (target.kind === 'drone' ? target.lift : target.lift + 48)
      const left = target.x - star.x
      star.y += (aim - star.y) * Math.min(1, dt * (this.speed + STAR.speed) / Math.max(20, left))
      if (left < 12) { star.life = 0; this.beat(target, events) }
    }
    this.stars = this.stars.filter((s) => s.life > 0 && s.x > this.x - 500)
  }

  // ---- Building the city ahead

  private grow(): void {
    while (this.goalX === Infinity && this.lastRoof().x + this.lastRoof().w < this.x + 2600) { this.addRoof() }
    const behind = this.x - 900
    this.roofs = this.roofs.filter((r) => r.x + r.w > behind)
    this.things = this.things.filter((t) => t.x > behind && !(t.kind === 'rival' && t.mood === 'gone' && t.since > 1.4))
    this.lights = this.lights.filter((l) => l.x > behind && !l.taken)
  }

  private lastRoof(): Roof { return this.roofs[this.roofs.length - 1] }
  private between(low: number, high: number): number { return low + (high - low) * this.random() }

  private addRoof(): void {
    const last = this.lastRoof()
    const edge = last.x + last.w
    // The speed the ninja will have when it gets there
    const speed = this.speedAt(this.time + Math.max(0, edge - this.x) / this.speed)
    const hard = this.rules?.hard ?? Math.min(1, this.made / 24)
    this.made += 1

    const wide = this.made > 6 && this.random() < 0.15 + hard * 0.2
    const reach = speed * JUMP_TIME
    const gap = Math.round(reach * (wide ? this.between(0.95, 1.2) : this.between(0.4, 0.55 + hard * 0.12)))
    const step = this.made < 3 ? 0 : this.between(-ROOF.maxStep, ROOF.maxStep) * (wide ? 0.4 : 1)
    const y = Math.round(Math.max(ROOF.highest, Math.min(ROOF.lowest, last.y + step)))

    const helper = this.rules?.helpers?.[this.made]
    const kinds = helper ? [] : this.pickThings(hard)
    // Every enemy gets room: a robot that runs closer and a rival's star are met before the enemy's own place
    const spots: number[] = []
    let at = speed * 0.35
    kinds.forEach((kind, i) => {
      at += speed * ({ vent: 0.7, drone: 0.7, robot: 0.85, rival: 1.25 }[kind] + (i > 0 ? this.between(0.55, 0.8) : 0))
      spots.push(at)
    })
    const w = Math.round(kinds.length > 0 ? at + speed * 0.75 : speed * 1.25)
    const roof: Roof = { id: this.nextId++, x: edge + gap, w, y, lit: false, helper }
    this.roofs.push(roof)

    // Lights show the way: over the gap along the jump, then past every obstacle
    const top = JUMP_HEIGHT * (wide ? 1.3 : 0.85)
    for (let i = 0; i < 5; i++) {
      const k = (i + 0.5) / 5
      this.addLight(edge + gap * k, last.y + (y - last.y) * k - 42 - top * 4 * k * (1 - k))
    }
    kinds.forEach((kind, i) => {
      const x = roof.x + spots[i]
      const lively = this.made > 5 && this.random() < (kind === 'drone' ? 0.6 : 0.35 + hard * 0.45)
      this.things.push({
        id: this.nextId++, kind, x, y, home: x, mood: 'calm', since: this.random() * 2, lively, way: -1,
        lift: kind === 'drone' ? ENEMY.droneFlight : 0, beam: 'on'
      })
      if (kind === 'rival') { this.lightRow(x - speed * 0.5, y - 42 - JUMP_HEIGHT * 0.8, 3); return }
      if (kind === 'drone') { this.lightRow(x - 90, y - 42, 5, 45); return }
      const height = kind === 'robot' ? 185 : 110
      const half = speed * (kind === 'robot' ? 0.4 : 0.25)
      for (const k of [-1, -0.5, 0, 0.5, 1]) { this.addLight(x + k * half, y - 42 - height * (1 - k * k * 0.75)) }
    })
    if (kinds.length === 0) { this.lightRow(roof.x + w / 2 - 80, y - 42, 5) }
  }

  /** The first houses teach one thing each */
  private pickThings(hard: number): ThingKind[] {
    const lesson: Record<number, ThingKind[]> = this.rules?.lessons ?? { 1: [], 2: ['vent'], 3: ['robot'], 4: ['drone'], 5: ['rival'], 7: ['robot'] }
    if (lesson[this.made]) { return lesson[this.made] }
    const count = this.random() < (this.rules?.rest ?? 0.15) ? 0 : 1 + Math.floor(this.random() * (1 + hard * 1.9))
    return Array.from({ length: count }, () => {
      const weights = Object.entries(this.rules?.weights ?? { vent: 20, robot: 35, drone: 25, rival: 20 }) as [ThingKind, number][]
      let roll = this.random() * weights.reduce((sum, [, weight]) => sum + weight, 0)
      return (weights.find(([, weight]) => (roll -= weight) < 0) ?? weights[0])[0]
    })
  }

  private lightRow(x: number, y: number, count: number, spacing = 40): void {
    for (let i = 0; i < count; i++) { this.addLight(x + i * spacing, y) }
  }

  private addLight(x: number, y: number): void {
    this.lights.push({ id: this.nextId++, x, y, taken: false })
  }
}
