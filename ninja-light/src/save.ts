import { CITY_LIGHTS, NINJAS, type NinjaId } from './config'
import { SKINS, findSkin, type Skin } from './skins'
import { CHAPTERS } from './story'

interface Data {
  /** All lights ever collected: they stay in the city */
  lights: number
  /** Lights to spend in the shop */
  wallet: number; skins: string[]; worn: Partial<Record<NinjaId, string>>
  runs: number; muted: boolean; ninja: NinjaId; best: Record<NinjaId, number>; lessons: Record<string, number>; chapters: number
}

const KEY = 'ninja-light-v1'
const fresh = (): Data => ({ lights: 0, wallet: 0, skins: [], worn: {}, runs: 0, muted: false, ninja: 'blue', best: { blue: 0, red: 0, shadow: 0 }, lessons: {}, chapters: 0 })
const count = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0

export function load(): Data {
  const data = fresh()
  try {
    const old = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Data>
    data.lights = count(old.lights)
    // Before the shop all lights went to the city only
    data.wallet = old.wallet === undefined ? data.lights : count(old.wallet)
    data.skins = SKINS.map((s) => s.id).filter((id) => Array.isArray(old.skins) && old.skins.includes(id))
    for (const { id } of NINJAS) {
      const skin = findSkin(old.worn?.[id])
      if (skin && data.skins.includes(skin.id)) { data.worn[id] = skin.id }
    }
    data.runs = count(old.runs)
    data.muted = old.muted === true
    data.chapters = Math.min(CHAPTERS.length, count(old.chapters))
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

/** The story is finished: the Shadow is a friend now */
export const storyDone = (): boolean => save.chapters >= CHAPTERS.length

export function finishChapter(chapter: number, lights: number): void {
  save.lights += lights
  save.wallet += lights
  save.chapters = Math.max(save.chapters, chapter + 1)
  if (chapter === CHAPTERS.length - 1) { save.lights = Math.max(save.lights, CITY_LIGHTS) }
  store()
}

/** Lights are never lost: each one stays in the city after the run. Returns true for a new record. */
export function finishRun(metres: number, lights: number): boolean {
  save.runs += 1
  save.lights += lights
  save.wallet += lights
  const record = metres > save.best[save.ninja]
  if (record) { save.best[save.ninja] = metres }
  store()
  return record
}

export function buy(skin: Skin): boolean {
  if (save.skins.includes(skin.id) || save.wallet < skin.price) { return false }
  save.wallet -= skin.price
  save.skins.push(skin.id)
  store()
  return true
}

/** Puts an outfit on; an empty id takes it off */
export function wear(ninja: NinjaId, skin: string): void {
  if (skin === '') { delete save.worn[ninja] } else if (save.skins.includes(skin)) { save.worn[ninja] = skin }
  store()
}

/** There is an outfit that the lights are enough for */
export const canBuy = (): boolean => SKINS.some((s) => !save.skins.includes(s.id) && save.wallet >= s.price)

export const cityShare = (lights = save.lights): number => Math.min(1, lights / CITY_LIGHTS)
export const percent = (share: number): string =>
  `${share > 0 && share < 0.01 ? 1 : Math.floor(share * 100)}%`
