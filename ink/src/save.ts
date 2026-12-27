import type { Grade } from './style'

/** How the buttons lie: moved by so much, separately for a lying and a standing phone */
export interface Pads { size: number; alpha: number; wide: Record<string, [number, number]>; tall: Record<string, [number, number]> }
export const freshPads = (): Pads => ({ size: 1, alpha: 0.74, wide: {}, tall: {} })

interface Data { best: { normal: number; master: number }; grade: Grade | ''; master: boolean; muted: boolean; done: boolean; lessons: Record<string, number>; buzz: boolean; pads: Pads }

const KEY = 'klyaksa-v1'
const count = (value: unknown): number => typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0

function load(): Data {
  const data: Data = { best: { normal: 0, master: 0 }, grade: '', master: false, muted: false, done: false, lessons: {}, buzz: true, pads: freshPads() }
  try {
    const old = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Data>
    data.best = { normal: count(old.best?.normal), master: count(old.best?.master) }
    data.grade = (['C', 'B', 'A', 'S'] as const).find((g) => g === old.grade) ?? ''
    data.master = old.master === true
    data.muted = old.muted === true
    data.done = old.done === true
    data.buzz = old.buzz !== false
    if (old.pads) {
      const between = (value: unknown, low: number, high: number, usual: number): number => typeof value === 'number' && value >= low && value <= high ? value : usual
      data.pads.size = between(old.pads.size, 0.7, 1.4, 1)
      data.pads.alpha = between(old.pads.alpha, 0.2, 1, 0.74)
      for (const kind of ['wide', 'tall'] as const) {
        for (const [key, at] of Object.entries(old.pads[kind] ?? {})) { if (Array.isArray(at)) { data.pads[kind][key] = [between(at[0], -900, 900, 0), between(at[1], -1500, 1500, 0)] } }
      }
    }
    for (const [key, times] of Object.entries(old.lessons ?? {})) { data.lessons[key] = count(times) }
  } catch { /* No storage or broken data: start fresh */ }
  return data
}

export const save = load()

export function store(): void {
  try { localStorage.setItem(KEY, JSON.stringify(save)) } catch { /* The game works without it */ }
}

/** Says whether a lesson is still needed, and remembers that it was shown */
export function learn(key: string, times = 2): boolean {
  if ((save.lessons[key] ?? 0) >= times) { return false }
  save.lessons[key] = (save.lessons[key] ?? 0) + 1
  store()
  return true
}

/** Returns true for a new record */
export function finishPage(score: number, grade: Grade, master: boolean): boolean {
  const kind = master ? 'master' : 'normal'
  const record = score > save.best[kind]
  if (record) { save.best[kind] = score }
  if ('CBAS'.indexOf(grade) > 'CBAS'.indexOf(save.grade || 'C') || !save.grade) { save.grade = grade }
  save.done = true
  store()
  return record
}

/** A short shake of the phone. iPhones do not offer it to pages */
export function buzz(length: number): void {
  if (save.buzz && typeof navigator.vibrate === 'function') { try { navigator.vibrate(length) } catch { /* Not allowed here */ } }
}
