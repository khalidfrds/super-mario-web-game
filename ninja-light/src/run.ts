import { LIGHT, ROOF, RUN, THING } from './config'

/** The rules of a run. No drawing here, so a bot can play thousands of metres in a second. */

export type ThingKind = 'vent' | 'robot' | 'drone'
export interface Roof { id: number; x: number; w: number; y: number; lit: boolean }
export interface Thing { id: number; kind: ThingKind; x: number; y: number }
export interface Light { id: number; x: number; y: number; taken: boolean }
export interface Input { jump: boolean; hold: boolean; dash: boolean }
export type RunEvent =
  | { type: 'jump' | 'double' | 'dash' | 'land' | 'hit' | 'fall' | 'rescue' | 'over' }
  | { type: 'light'; light: Light }
  | { type: 'roof'; roof: Roof }

const JUMP_TIME = 2 * RUN.jump / RUN.gravity
const JUMP_HEIGHT = RUN.jump ** 2 / (2 * RUN.gravity)

export class Run {
  x = 0; y = 0; vy = 0
  time = 0; speed: number = RUN.startSpeed
  hearts: number = RUN.hearts; lightCount = 0
  onRoof = true; over = false
  dashLeft = 0; dashWait = 0; shield = 0
  roofs: Roof[] = []; things: Thing[] = []; lights: Light[] = []
  private jumpsUsed = 0; private coyote = 0; private buffer = 0
  private falling = 0; private cut = false; private nextId = 1; private made = 0

  constructor(private readonly random: () => number = Math.random) {
    this.roofs.push({ id: this.nextId++, x: -500, w: 1500, y: 0, lit: true })
    this.lightRow(500, -42, 5)
    this.grow()
  }

  get metres(): number { return Math.max(0, Math.floor(this.x / RUN.metre)) }
  get dashing(): boolean { return this.dashLeft > 0 }

  step(dt: number, input: Input): RunEvent[] {
    const events: RunEvent[] = []
    if (this.over) { return events }
    this.time += dt
    this.speed = Math.min(RUN.maxSpeed, RUN.startSpeed + RUN.speedPerSecond * this.time)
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

    this.move(dt, events)
    this.collect(events)
    this.touch(events)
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
      if (!roof.lit) { roof.lit = true; events.push({ type: 'roof', roof }) }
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
        this.lightCount += 1
        events.push({ type: 'light', light })
      }
    }
  }

  private touch(events: RunEvent[]): void {
    if (this.shield > 0) { return }
    const hit = this.things.some((thing) => {
      const box = THING[thing.kind]
      if (thing.kind === 'drone' && this.dashing) { return false }
      return Math.abs(thing.x - this.x) < box.halfWidth + RUN.halfWidth
        && this.y > thing.y - box.height && this.y - RUN.height < thing.y
    })
    if (!hit) { return }
    events.push({ type: 'hit' })
    this.shield = RUN.hitShield
    this.loseHeart(events)
  }

  // ---- Building the city ahead

  private grow(): void {
    while (this.lastRoof().x + this.lastRoof().w < this.x + 2600) { this.addRoof() }
    const behind = this.x - 900
    this.roofs = this.roofs.filter((r) => r.x + r.w > behind)
    this.things = this.things.filter((t) => t.x > behind)
    this.lights = this.lights.filter((l) => l.x > behind && !l.taken)
  }

  private lastRoof(): Roof { return this.roofs[this.roofs.length - 1] }
  private between(low: number, high: number): number { return low + (high - low) * this.random() }

  private addRoof(): void {
    const last = this.lastRoof()
    const edge = last.x + last.w
    // The speed the ninja will have when it gets there
    const speed = Math.min(RUN.maxSpeed, this.speed + RUN.speedPerSecond * Math.max(0, edge - this.x) / this.speed)
    const hard = Math.min(1, this.made / 24)
    this.made += 1

    const wide = this.made > 6 && this.random() < 0.15 + hard * 0.2
    const reach = speed * JUMP_TIME
    const gap = Math.round(reach * (wide ? this.between(0.95, 1.2) : this.between(0.4, 0.55 + hard * 0.12)))
    const step = this.made < 3 ? 0 : this.between(-ROOF.maxStep, ROOF.maxStep) * (wide ? 0.4 : 1)
    const y = Math.round(Math.max(ROOF.highest, Math.min(ROOF.lowest, last.y + step)))

    const kinds = this.pickThings(hard)
    const lead = speed * 1.05
    const between = speed * this.between(1.25, 1.5)
    const w = Math.round(lead + Math.max(0, kinds.length - 1) * between + speed * (kinds.length > 0 ? 0.75 : 0.2))
    const roof: Roof = { id: this.nextId++, x: edge + gap, w, y, lit: false }
    this.roofs.push(roof)

    // Lights show the way: over the gap along the jump, then past every obstacle
    const top = JUMP_HEIGHT * (wide ? 1.3 : 0.85)
    for (let i = 0; i < 5; i++) {
      const k = (i + 0.5) / 5
      this.addLight(edge + gap * k, last.y + (y - last.y) * k - 42 - top * 4 * k * (1 - k))
    }
    kinds.forEach((kind, i) => {
      const x = roof.x + lead + i * between
      this.things.push({ id: this.nextId++, kind, x, y })
      if (kind === 'drone') { this.lightRow(x - 90, y - 42, 5, 45); return }
      const height = kind === 'robot' ? 185 : 110
      const half = speed * (kind === 'robot' ? 0.4 : 0.25)
      for (const k of [-1, -0.5, 0, 0.5, 1]) { this.addLight(x + k * half, y - 42 - height * (1 - k * k * 0.75)) }
    })
    if (kinds.length === 0) { this.lightRow(roof.x + w / 2 - 80, y - 42, 5) }
  }

  /** The first houses teach one thing each */
  private pickThings(hard: number): ThingKind[] {
    const lesson: Record<number, ThingKind[]> = { 1: [], 2: ['vent'], 3: ['robot'], 4: ['drone'], 5: [] }
    if (lesson[this.made]) { return lesson[this.made] }
    const count = this.random() < 0.15 ? 0 : 1 + Math.floor(this.random() * (1 + hard * 1.9))
    return Array.from({ length: count }, () => {
      const roll = this.random()
      return roll < 0.3 ? 'vent' : roll < 0.68 ? 'robot' : 'drone'
    })
  }

  private lightRow(x: number, y: number, count: number, spacing = 40): void {
    for (let i = 0; i < count; i++) { this.addLight(x + i * spacing, y) }
  }

  private addLight(x: number, y: number): void {
    this.lights.push({ id: this.nextId++, x, y, taken: false })
  }
}
