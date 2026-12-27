import type { FightEvent, How } from './fight'

export type Grade = 'C' | 'B' | 'A' | 'S'

/** Points and the style of the fight: different strikes in a row are worth more than the same one */
export class Style {
  score = 0; combo = 0; best = 0; hurts = 0; perfects = 0
  private quiet = 0
  private last: How | '' = ''

  constructor(private readonly master: boolean) {}

  step(dt: number, events: FightEvent[]): void {
    this.quiet += dt
    if (this.quiet > 2.4) { this.combo = 0 }
    for (const event of events) {
      if (event.type === 'struck') {
        this.combo += 1
        this.quiet = 0
        this.best = Math.max(this.best, this.combo)
        this.add(event.damage * 10 * (event.how === this.last ? 1 : 1.5) * (1 + Math.min(this.combo, 40) / 20))
        this.last = event.how
      } else if (event.type === 'perfect') { this.perfects += 1; this.quiet = 0; this.add(60) } else if (event.type === 'beaten') { this.add(event.foe.kind === 'boss' ? 1000 : 50) } else if (event.type === 'wall' || event.type === 'broken') { this.add(40) } else if (event.type === 'parry') { this.perfects += 1; this.quiet = 0; this.add(80) } else if (event.type === 'lost') { this.add(120) } else if (event.type === 'hurt') { this.hurts += 1; this.combo = 0 }
    }
  }

  private add(points: number): void { this.score += Math.round(points * (this.master ? 1.5 : 1)) }

  get grade(): Grade { return gradeOf(this.best, this.perfects, this.hurts) }
}

export function gradeOf(combo: number, perfects: number, hurts: number): Grade {
  const value = 55 + Math.min(30, combo) + Math.min(40, perfects * 5) - hurts * 6
  return value >= 100 ? 'S' : value >= 78 ? 'A' : value >= 50 ? 'B' : 'C'
}
