import { CITY_LIGHTS, NINJAS, type NinjaId } from './config'

interface Data { lights: number; runs: number; muted: boolean; ninja: NinjaId; best: Record<NinjaId, number>; lessons: Record<string, number> }

const KEY = 'ninja-light-v1'
const fresh = (): Data => ({ lights: 0, runs: 0, muted: false, ninja: 'blue', best: { blue: 0, red: 0 }, lessons: {} })
const count = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0

function load(): Data {
  const data = fresh()
  try {
    const old = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Data>
    data.lights = count(old.lights)
    data.runs = count(old.runs)
    data.muted = old.muted === true
    data.ninja = NINJAS.find((n) => n.id === old.ninja)?.id ?? 'blue'
    for (const { id } of NINJAS) { data.best[id] = count(old.best?.[id]) }
    for (const [key, times] of Object.entries(old.lessons ?? {})) { data.lessons[key] = count(times) }
  } catch { /* No storage or broken data: start fresh */ }
  return data
}

export const save = load()

export function store(): void {
  try { localStorage.setItem(KEY, JSON.stringify(save)) } catch { /* The game works without it */ }
}

/** Says whether a lesson is still needed, and remembers that it was shown */
export function learn(key: string): boolean {
  const times = save.lessons[key] ?? 0
  if (times >= 2) { return false }
  save.lessons[key] = times + 1
  store()
  return true
}

/** Lights are never lost: each one stays in the city after the run. Returns true for a new record. */
export function finishRun(metres: number, lights: number): boolean {
  save.runs += 1
  save.lights += lights
  const record = metres > save.best[save.ninja]
  if (record) { save.best[save.ninja] = metres }
  store()
  return record
}

export const cityShare = (lights = save.lights): number => Math.min(1, lights / CITY_LIGHTS)
export const percent = (share: number): string =>
  `${share > 0 && share < 0.01 ? 1 : Math.floor(share * 100)}%`
