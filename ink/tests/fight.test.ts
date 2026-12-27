/** A bot plays every panel: the page can be finished, foes can be read, and mistakes cost something. */
import { FOES, HERO, PANEL, type FoeKind, type Gift } from '../src/config'
import { Fight, REST, type FightEvent, type Input } from '../src/fight'
import { PAGE, type Panel } from '../src/panels'

const seeded = (seed: number) => (): number => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const STEP = 1 / 120
let failed = 0
const check = (name: string, ok: boolean, info: unknown = ''): void => { if (!ok) { failed += 1 } console.log(ok ? 'ok  ' : 'FAIL', name, info) }

/** Watches with a delay, sometimes misses an attack, and presses the buttons like a person */
function bot(random: () => number, delay: number, blind: number, simple = false): (f: Fight) => Input {
  const seen = new Map<number, { at: number; miss: boolean }>()
  let nextHit = 0
  return (f) => {
    const { hero } = f
    const input: Input = { ...REST }
    const drop = f.drops.find((d) => d.time > delay && Math.abs(d.x - hero.x) < 70)
    for (const foe of f.foes) {
      if (foe.state !== 'wind') { if (foe.state !== 'strike') { seen.delete(foe.id) } continue }
      const know = seen.get(foe.id) ?? { at: f.time, miss: random() < blind }
      seen.set(foe.id, know)
      const wind = FOES[foe.kind].wind * (f.master ? 0.7 : 1)
      const danger = Math.abs(foe.x - hero.x) < FOES[foe.kind].reach + 40
      if (danger && !know.miss && f.time - know.at > delay && wind - foe.time < 0.1) {
        return { ...input, dodge: true, move: foe.x > hero.x ? 1 : -1 }
      }
    }
    const ball = f.balls.find((b) => !b.mine && (hero.x - b.x) * b.vx > 0 && Math.abs(b.x - hero.x) < 330)
    if (ball && !simple) {
      const know = seen.get(ball.id) ?? { at: f.time, miss: random() < blind }
      seen.set(ball.id, know)
      if (!know.miss) { return Math.abs(ball.x - hero.x) < 118 ? { ...input, move: ball.x > hero.x ? 1 : -1, hit: true } : { ...input, move: ball.x > hero.x ? 0.21 : -0.21 } }
    }
    if (drop) { return { ...input, move: drop.x > hero.x ? (hero.x < 120 ? 1 : -1) : hero.x > PANEL.w - 120 ? -1 : 1 } }
    const foe = f.foes.filter((e) => e.state !== 'dead' && e.state !== 'sad').sort((a, b) => Math.abs(a.x - hero.x) - Math.abs(b.x - hero.x))[0]
    if (!foe) {
      if (f.canDraw) { return { ...input, hit: hero.state === 'free' } }
      const goal = !f.bridge && f.panel.gap ? (hero.x > f.panel.gap[1] ? f.panel.gap[1] + 40 : f.panel.gap[0] - 40) : f.pencil ?? f.exitX
      return { ...input, move: Math.abs(goal - hero.x) < 8 ? 0 : goal > hero.x ? 1 : -1 }
    }
    const gap = f.panel.gap
    if (gap && !f.bridge && (foe.x > gap[1]) !== (hero.x > gap[1])) {
      const edge = hero.x > gap[1] ? gap[1] + 70 : gap[0] - 70
      return Math.abs(edge - hero.x) > 12 ? { ...input, move: edge > hero.x ? 1 : -1 } : { ...input, hit: f.canDraw && f.balls.length === 0 && hero.state === 'free' }
    }
    if (foe.guard && !simple && Math.abs(foe.x - hero.x) < 200) { return { ...input, hold: !(hero.state === 'charge' && hero.time > 0.45), hit: hero.state === 'free' && random() < 0.05 } }
    if (hero.ink >= 100 && Math.abs(foe.x - hero.x) < 200) { return { ...input, super: true } }
    if (Math.abs(foe.x - hero.x) < 95 + FOES[foe.kind].half) {
      if (f.time < nextHit) { return input }
      nextHit = f.time + 0.16 + random() * 0.12
      return { ...input, hit: true }
    }
    return { ...input, move: foe.x > hero.x ? 1 : -1 }
  }
}

function play(panel: Panel, seed: number, delay: number, blind: number, master = false, gifts: Gift[] = [], hp: number = HERO.hp, simple = false): { f: Fight; events: FightEvent[] } {
  const f = new Fight(panel, { hp, ink: 0, gifts }, master, seeded(seed))
  const press = bot(seeded(seed + 7), delay, blind, simple)
  const events: FightEvent[] = []
  while (f.time < 150 && !f.over && !f.atExit && !(f.cleared && panel.exits.length === 0)) { events.push(...f.step(STEP, press(f))) }
  return { f, events }
}

PAGE.forEach((panel, i) => {
  const good = Array.from({ length: 40 }, (_, n) => play(panel, 100 + n, 0.15, 0.05))
  check(`panel ${i} (${panel.picture}): an attentive player always finishes it`, good.every((g) => g.f.cleared && !g.f.over),
    { seconds: Math.round(good.reduce((s, g) => s + g.f.time, 0) / 40), hurts: +(good.reduce((s, g) => s + g.f.hurts, 0) / 40).toFixed(1) })
  const share = (delay: number, blind: number, master: boolean): string => {
    const runs = Array.from({ length: 60 }, (_, n) => play(panel, 900 + n, delay, blind, master, i > 1 ? ['fire'] : []))
    const lost = runs.reduce((s, r) => s + HERO.hp - r.f.hero.hp, 0) / 60
    return `${Math.round(runs.filter((r) => r.f.cleared && !r.f.over).length / 0.6)} % (-${lost.toFixed(1)})`
  }
  const plain = Array.from({ length: 40 }, (_, n) => play(panel, 300 + n, 0.25, 0.3, false, [], HERO.hp, true)).filter((r) => r.f.cleared).length
  check(`panel ${i}: can be won without the new tricks`, plain >= 34, `${plain} of 40`)
  console.log(`     won (strength lost): misses half ${share(0.3, 0.5, false)}, never dodges ${share(9, 1, false)}; master: attentive ${share(0.2, 0.15, true)}, misses half ${share(0.3, 0.5, true)}`)
})

// ---- Single rules
const empty: Panel = { ...PAGE[0], waves: [], exits: [{ side: 'right', to: 1 }] }
const stage = (kind: FoeKind, x: number, gifts: Gift[] = []): Fight => {
  const f = new Fight({ ...empty, start: 400, waves: [{ foes: [{ kind, x }] }] }, { hp: 10, ink: 0, gifts }, false, seeded(1))
  for (let i = 0; i < 125; i++) { f.step(STEP, REST) }
  return f
}
const until = (f: Fight, done: () => boolean, input: () => Input = () => REST): FightEvent[] => {
  const events: FightEvent[] = []
  for (let i = 0; i < 1200 && !done(); i++) { events.push(...f.step(STEP, input())) }
  return events
}
{
  const f = stage('normal', 560)
  until(f, () => f.hurts > 0)
  check('standing still costs strength', f.hero.hp === 9, f.hero.hp)
}
{
  const f = stage('normal', 560)
  until(f, () => f.foes[0].state === 'strike')
  const events = f.step(STEP, { ...REST, dodge: true, move: 1 })
  events.push(...until(f, () => f.hero.state === 'free'))
  check('a dodge at the last moment: no harm, slow time, a strong strike', f.hero.hp === 10 && f.perfects === 1 && f.slow > 0 && f.charged)
}
{
  const f = stage('normal', 520)
  let presses = 0
  const events = until(f, () => f.foes.length === 0 || f.foes[0].state === 'dead', () => ({ ...REST, hit: presses++ % 24 === 0 }))
  const kinds = events.filter((e) => e.type === 'struck').map((e) => (e.type === 'struck' ? e.how : ''))
  check('pressing in rhythm makes a series', kinds.slice(0, 3).join() === '0,1,2', kinds.join())
}
{
  const f = stage('normal', 900)
  f.hero.x = 800
  f.hero.ink = 100
  const events = f.step(STEP, { ...REST, super: true })
  events.push(...until(f, () => f.foes.length === 0))
  check('the super strike beats a scribble and empties the ink', events.some((e) => e.type === 'slam') && events.some((e) => e.type === 'beaten') && f.hero.ink < 30, f.hero.ink)
}
{
  const roofs = PAGE[2]
  const f = new Fight({ ...roofs, waves: [] }, { hp: 10, ink: 0, gifts: [] }, false, seeded(3))
  const events = until(f, () => f.hurts > 0, () => ({ ...REST, move: -1 }))
  check('the hole: a fall costs strength and brings back', events.some((e) => e.type === 'fell') && f.hero.x > 590 && f.hero.hp === 9)
  until(f, () => f.canDraw && f.hero.state === 'free')
  f.step(STEP, { ...REST, hit: true })
  until(f, () => f.bridge)
  until(f, () => f.atExit, () => ({ ...REST, move: -1 }))
  check('the pencil closes the hole', f.atExit && f.hero.hp === 9)
}
{
  const f = stage('shield', 520)
  const front = until(f, () => f.hero.state === 'free' && f.time > 1.3, () => ({ ...REST, hit: f.time < 1.06 }))
  check('a shield stops a strike from the front', front.some((e) => e.type === 'blocked') && f.foes[0].hp === FOES.shield.hp)
  const events = until(f, () => f.foes.length === 0 || !f.foes[0].guard, () => ({ ...REST, hold: !(f.hero.state === 'charge' && f.hero.time > 0.45) }))
  check('a strike with a run-up breaks the shield', events.some((e) => e.type === 'broken') && events.some((e) => e.type === 'struck' && e.how === 'heavy'))
}
{
  const f = stage('shield', 520)
  f.hero.x = 640
  f.foes[0].face = -1
  f.foes[0].state = 'walk'
  f.foes[0].x = 560
  const start = f.time
  const events = until(f, () => f.time > start + 0.3, () => ({ ...REST, hit: f.hero.state === 'free' }))
  check('from behind the shield does not help', events.some((e) => e.type === 'struck'))
}
{
  const f = stage('normal', 510)
  let first = true
  const events = until(f, () => f.time > 2.6 || f.foes.length === 0, () => {
    const lift = first
    first = false
    return { ...REST, lift, hit: !lift && Math.round(f.time * 120) % 22 === 0 }
  })
  const kinds = events.filter((e) => e.type === 'struck').map((e) => (e.type === 'struck' ? e.how : ''))
  check('thrown up and struck in the air', kinds[0] === 'lift' && kinds.filter((k) => k === 'air').length >= 2, kinds.join())
}
{
  const f = stage('thrower', 800)
  const events = until(f, () => f.foes.length === 0 || f.hurts > 0, () => ({ ...REST, hit: f.balls.some((b) => !b.mine && b.x - f.hero.x < 110) }))
  check('a ball struck back beats its thrower', events.filter((e) => e.type === 'parry').length >= 2 && f.hurts === 0 && f.foes.length === 0)
}
{
  const f = new Fight({ ...empty, start: 400, bins: [420], waves: [{ foes: [{ kind: 'shield', x: 700 }, { kind: 'normal', x: 760 }] }] }, { hp: 10, ink: 0, gifts: [] }, false, seeded(1))
  f.step(STEP, { ...REST, hit: true })
  check('the dustbin is picked up', f.held !== null && f.action === 'throw')
  until(f, () => f.time > 1.4)
  const events = f.step(STEP, { ...REST, hit: true })
  events.push(...until(f, () => f.bins.length === 0))
  check('and flies into the crowd', events.filter((e) => e.type === 'struck').length === 2 && events.some((e) => e.type === 'broken'))
}
if (failed > 0) { process.exit(1) }
