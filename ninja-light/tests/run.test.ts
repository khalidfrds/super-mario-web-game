import { RUN, THING } from '../src/config'
import { Run, type Input } from '../src/run'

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
  constructor(private readonly random: () => number, private readonly sloppy: number) {}

  /** Every decision is off by its own amount */
  private miss(): void { this.lag = (this.random() * 2 - 1) * this.sloppy }

  think(run: Run): Input {
    let jump = false; let dash = false
    this.hold -= DT
    if (this.second >= 0) {
      this.second -= DT
      if (this.second < 0) { jump = true; this.hold = 0.4 }
    }
    if (run.onRoof) {
      const roof = run.roofs.find((r) => run.x >= r.x - 20 && run.x <= r.x + r.w + 20)
      const thing = run.things.find((t) => t.x > run.x && !this.done.has(t.id))
      const wait = (distance: number) => distance / run.speed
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
    return { jump, hold: this.hold > 0, dash }
  }
}

function play(seed: number, sloppy: number, seconds: number): { run: Run; hits: number; falls: number } {
  const run = new Run(seeded(seed))
  const bot = new Bot(seeded(seed + 999), sloppy)
  let hits = 0; let falls = 0
  for (let t = 0; t < seconds && !run.over; t += DT) {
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

const idle = new Run(seeded(1))
let falls = 0; let rescues = 0
for (let i = 0; i < 120 * 60 && !idle.over; i++) {
  for (const e of idle.step(DT, { jump: false, hold: false, dash: false })) {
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
