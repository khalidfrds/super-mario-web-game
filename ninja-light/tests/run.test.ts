import { ENEMY, RUN, STAR, THING } from '../src/config'
import { Run, type Input, type RunEvent, type ThingKind } from '../src/run'
import { CHAPTERS, type Rules } from '../src/story'

/** A bot with a child's reaction time plays many random cities. */

const DT = 1 / 120

const seeded = (seed: number) => (): number => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/** Decides once per house or obstacle, `sloppy` seconds too early or too late */
class Bot {
  private lag = 0; private hold = 0; private second = -1; private done = new Set<number>()
  constructor(private readonly random: () => number, private readonly sloppy: number, private readonly armed = false) {}

  /** Every decision is off by its own amount */
  private miss(): void { this.lag = (this.random() * 2 - 1) * this.sloppy }

  think(run: Run): Input {
    let jump = false; let dash = false
    const star = this.armed && run.things.some((t) => t.kind !== 'vent' && t.mood !== 'off' && t.mood !== 'gone'
      && t.x > run.x && t.x < run.x + 300 && !run.stars.some((s) => s.target === t))
    this.hold -= DT
    if (this.second >= 0) {
      this.second -= DT
      if (this.second < 0) { jump = true; this.hold = 0.4 }
    }
    if (run.onRoof) {
      const roof = run.roofs.find((r) => run.x >= r.x - 20 && run.x <= r.x + r.w + 20)
      const thing = run.things.find((t) => t.x > run.x && t.kind !== 'rival' && t.mood !== 'off' && !this.done.has(t.id))
      const wait = (distance: number) => distance / (run.speed + (thing?.kind === 'robot' && thing.mood === 'attack' ? ENEMY.charge : 0))
      const danger = run.stars.find((s) => !s.mine && s.x > run.x && !this.done.has(s.id))
      if (danger && (danger.x - run.x) / (run.speed + ENEMY.starSpeed) < 0.35 + this.lag) {
        this.done.add(danger.id); this.miss()
        return { jump: true, hold: (this.hold = 0.4) > 0, dash, star }
      }
      if (thing && wait(thing.x - run.x) < (thing.kind === 'drone' ? 0.13 : thing.kind === 'robot' ? 0.5 : 0.36) + this.lag) {
        this.done.add(thing.id); this.miss()
        if (thing.kind === 'drone') { dash = true } else { jump = true; this.hold = 0.4 }
        if (thing.kind === 'robot') { this.second = 0.27 }
      } else if (roof && !this.done.has(roof.id) && wait(roof.x + roof.w - run.x) < Math.max(0, 0.07 + this.lag)) {
        this.done.add(roof.id); this.miss()
        const next = run.roofs[run.roofs.indexOf(roof) + 1]
        jump = true; this.hold = 0.4
        if (next.x - roof.x - roof.w > run.speed * 0.5) { this.second = 0.33 }
      }
    }
    return { jump, hold: this.hold > 0, dash, star }
  }
}

function play(seed: number, sloppy: number, seconds: number, armed = false, rules: Rules | null = null): { run: Run; hits: number; falls: number } {
  const run = new Run(seeded(seed), rules)
  const bot = new Bot(seeded(seed + 999), sloppy, armed)
  let hits = 0; let falls = 0
  for (let t = 0; t < seconds && !run.over && !run.finished; t += DT) {
    for (const e of run.step(DT, bot.think(run))) {
      if (e.type === 'hit') { hits += 1 }
      if (e.type === 'fall') { falls += 1 }
    }
  }
  return { run, hits, falls }
}

let failed = 0
const check = (name: string, ok: boolean, info: unknown): void => {
  console.log(ok ? 'ok  ' : 'FAIL', name, info)
  if (!ok) { failed += 1 }
}

const exact = Array.from({ length: 60 }, (_, i) => play(i, 0, 120))
const lost = exact.reduce((n, r) => n + r.hits + r.falls, 0)
check('every city can be run: 60 cities, 2 minutes each', exact.every((r) => !r.run.over),
  { lost, hits: exact.reduce((n, r) => n + r.hits, 0), falls: exact.reduce((n, r) => n + r.falls, 0) })

const middle = (list: number[]): number => [...list].sort((a, b) => a - b)[list.length >> 1]
for (const sloppy of [0.08, 0.14, 0.2, 0.26]) {
  const runs = Array.from({ length: 80 }, (_, i) => play(500 + i, sloppy, 300))
  console.log(`     off by up to ${sloppy}s: median`, middle(runs.map((r) => Math.round(r.run.time))), 's,',
    middle(runs.map((r) => r.run.metres)), 'm,', middle(runs.map((r) => r.run.lightCount)), 'lights')
}

const armed = Array.from({ length: 80 }, (_, i) => play(500 + i, 0.2, 300, true))
console.log('     off by up to 0.2s but throwing stars: median', middle(armed.map((r) => Math.round(r.run.time))), 's')

CHAPTERS.forEach((chapter, i) => {
  const best = Array.from({ length: 60 }, (_, n) => play(900 + n, 0, 240, false, chapter.rules))
  check(`chapter ${i + 1}: an exact runner always gets to the end`, best.every((r) => r.run.finished),
    { seconds: middle(best.map((r) => Math.round(r.run.time))), longest: Math.max(...best.map((r) => Math.round(r.run.time))) })
  const kids = [0.2, 0.26].map((sloppy) => Array.from({ length: 100 }, (_, n) => play(3000 + n, sloppy, 240, true, chapter.rules)))
  console.log('     won when off by up to 0.2s:', kids[0].filter((r) => r.run.finished).length, '%, 0.26s:', kids[1].filter((r) => r.run.finished).length, '%')
  check(`chapter ${i + 1}: the ninja ends on the last roof`, best.every((r) => r.run.onRoof && r.run.roofs.some((f) => r.run.x > f.x && r.run.x < f.x + f.w - 1500)), '')
})

/** One enemy on one long roof */
function meet(kind: ThingKind, act: (run: Run, seconds: number) => Partial<Input>, lively = false): { run: Run; events: RunEvent['type'][] } {
  const run = new Run(seeded(3))
  run.roofs = [{ id: 1, x: -500, w: 9000, y: 0, lit: true }]
  run.lights = []
  run.things = [{ id: 2, kind, x: 700, y: 0, home: 700, mood: 'calm', since: 0, lively, way: -1, lift: kind === 'drone' ? ENEMY.droneFlight : 0, beam: 'on' }]
  const events: RunEvent['type'][] = []
  for (let t = 0; t < 4 && run.x < 1500; t += DT) {
    events.push(...run.step(DT, { jump: false, hold: true, dash: false, star: false, ...act(run, t) }).map((e) => e.type))
  }
  return { run, events }
}
for (const kind of ['robot', 'drone', 'rival'] as const) {
  const hurt = meet(kind, () => ({}))
  check(`${kind}: running on costs one heart`, hurt.run.hearts === RUN.hearts - 1, hurt.events)
  let thrown = false
  const shot = meet(kind, (run) => { const star = !thrown && run.x > 150; thrown ||= star; return { star } })
  check(`${kind}: a star beats it`, shot.run.hearts === RUN.hearts && shot.events.includes('beaten') && shot.run.lightCount === STAR.reward, shot.events)
}
const stomp = meet('robot', (run) => ({ jump: run.onRoof && run.things[0].x - run.x < 190 && run.things[0].x > run.x }), true)
let jumps = 0
const onHead = meet('robot', (run) => {
  const gap = run.things[0].x - run.x
  const jump = (jumps === 0 && gap < 250) || (jumps === 1 && run.vy > -60)
  if (jump) { jumps += 1 }
  return { jump }
})
check('robot: a landing on its head switches it off', onHead.events.includes('stomp') && onHead.run.hearts === RUN.hearts, onHead.events)
check('robot: one short jump into a running robot hurts or stomps, never passes', stomp.events.includes('hit') || stomp.events.includes('stomp'), stomp.events)
let dashed = false
const block = meet('rival', (run) => { const s = run.stars[0]; const dash = !dashed && !!s && s.x - run.x < 90; dashed ||= dash; return { dash } })
check('rival: a dash knocks its star away', block.events.includes('block') && block.run.hearts === RUN.hearts, block.events)

const idle = new Run(seeded(1))
let falls = 0; let rescues = 0
for (let i = 0; i < 120 * 60 && !idle.over; i++) {
  for (const e of idle.step(DT, { jump: false, hold: false, dash: false, star: false })) {
    if (e.type === 'fall') { falls += 1 }
    if (e.type === 'rescue') { rescues += 1; check('a rescue ends above a roof', idle.roofs.some((r) => idle.x > r.x && idle.x < r.x + r.w && idle.y < r.y), idle.metres) }
  }
}
check('doing nothing ends the run after three hearts', idle.over && idle.hearts === 0, { falls, rescues, seconds: Math.round(idle.time) })

const single = RUN.jump ** 2 / (2 * RUN.gravity)
const double = single + RUN.doubleJump ** 2 / (2 * RUN.gravity)
check('vent: one jump. robot: two. drone: only a dash',
  single > THING.vent.height + 40 && single < THING.robot.height + 45 && double > THING.robot.height + 80 && double < THING.drone.height,
  { single: Math.round(single), double: Math.round(double) })

process.exit(failed ? 1 : 0)
