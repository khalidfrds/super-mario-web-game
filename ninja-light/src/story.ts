import type { ThingKind } from './run'

export type Who = 'hero' | 'shadow' | 'granny' | 'boy'
/** What happens on the roof when a line appears */
export type Act = 'shadowLeaves' | 'kittenRuns' | 'lantern' | 'kittenHome' | 'share' | 'friends'
export interface Line { who: Who; text: string; act?: Act }

/** How a run is built. Without it the run is endless. */
export interface Rules {
  startSpeed: number; maxSpeed: number
  /** 0 to 1: gaps, number of obstacles, angry robots */
  hard: number
  /** Share of houses without obstacles */
  rest?: number
  weights: Partial<Record<ThingKind, number>>
  /** Obstacles of the first houses */
  lessons: Record<number, ThingKind[]>
  /** The way ends after this distance, */
  length?: number
  /** or with this many lights, */
  lights?: number
  /** or when the one who runs ahead is caught */
  quarry?: 'kitten' | 'shadow'
  /** The Shadow follows; friends wait on these houses and push it back */
  hunter?: boolean
  helpers?: Record<number, 'granny' | 'boy'>
}

export interface Chapter {
  title: string; icon: string; goal: string
  /** How bright the city is at the start and at the end */
  glow: [number, number]
  rules: Rules
  /** Who stands on the first and on the last roof */
  before: Who[]; after: Who[]
  intro: Line[]; outro: Line[]
}

export const CHAPTERS: Chapter[] = [
  {
    title: 'Город погас', icon: 'moon', goal: 'Беги за Тенью!', glow: [0, 0.14],
    rules: { startSpeed: 280, maxSpeed: 330, hard: 0.05, rest: 0.4, weights: { vent: 4, robot: 1 }, lessons: { 1: [], 2: ['vent'], 3: ['vent'], 4: ['robot'], 5: [] }, length: 11000 },
    before: ['shadow'], after: ['granny'],
    intro: [
      { who: 'hero', text: 'Почему так темно? Весь город погас!' },
      { who: 'shadow', text: 'Свет теперь мой. Весь, до последнего огонька.' },
      { who: 'hero', text: 'Стой! Людям нельзя без света!', act: 'shadowLeaves' }
    ],
    outro: [
      { who: 'hero', text: 'Улетела… Но там, где я пробежал, снова горят окна!' },
      { who: 'granny', text: 'Кто здесь? Подойди поближе, я ничего не вижу. Мой фонарь погас.' }
    ]
  },
  {
    title: 'Бабушкин фонарь', icon: 'lanternOn', goal: 'Собери огоньки для фонаря', glow: [0.14, 0.34],
    rules: { startSpeed: 290, maxSpeed: 360, hard: 0.15, weights: { vent: 2, robot: 3, drone: 2 }, lessons: { 1: [], 2: ['robot'], 3: ['drone'] }, lights: 130 },
    before: ['granny'], after: ['granny'],
    intro: [
      { who: 'granny', text: 'Каждый вечер я светила детям дорогу домой. А теперь фонарь погас.' },
      { who: 'hero', text: 'Я соберу огоньки, и он загорится!' }
    ],
    outro: [
      { who: 'hero', text: 'Вот, держите. Все огоньки для вас.' },
      { who: 'granny', text: 'Горит! Смотри, вся улица проснулась. Спасибо тебе!', act: 'lantern' },
      { who: 'granny', text: 'А Тень не всегда была такой. Просто она очень давно одна.' }
    ]
  },
  {
    title: 'Рыжик', icon: 'kittenSit', goal: 'Собирай огоньки и догони Рыжика!', glow: [0.34, 0.5],
    rules: { startSpeed: 300, maxSpeed: 380, hard: 0.25, weights: { vent: 3, robot: 3, drone: 2, rival: 2 }, lessons: { 1: [], 2: ['vent'], 3: ['rival'] }, quarry: 'kitten' },
    before: [], after: ['boy'],
    intro: [
      { who: 'boy', text: 'Ниндзя! Помоги! Мой котёнок Рыжик испугался темноты и убежал на крышу!' },
      { who: 'hero', text: 'Вижу его! Рыжик, стой!', act: 'kittenRuns' }
    ],
    outro: [
      { who: 'boy', text: 'Рыжик! Ты нашёлся!', act: 'kittenHome' },
      { who: 'boy', text: 'Когда рядом свет, он ничего не боится. Может, Тени тоже просто страшно?' }
    ]
  },
  {
    title: 'Погоня', icon: 'shadowFace', goal: 'Беги! Огоньки отгоняют Тень', glow: [0.5, 0.5],
    rules: { startSpeed: 310, maxSpeed: 390, hard: 0.25, weights: { vent: 3, robot: 3, drone: 2, rival: 1 }, lessons: { 1: [], 2: ['vent'] }, length: 18500, hunter: true, helpers: { 7: 'granny', 13: 'boy' } },
    before: [], after: ['granny', 'boy'],
    intro: [
      { who: 'shadow', text: 'Вы зажигаете окна, и мне негде спрятаться! Отдай огоньки!' },
      { who: 'hero', text: 'Она прямо за мной. Бежим!' }
    ],
    outro: [
      { who: 'granny', text: 'Успел! Мы светили тебе изо всех сил.' },
      { who: 'boy', text: 'Смотри, Тень улетает. И в руках у неё маленький огонёк. Она его бережёт!' }
    ]
  },
  {
    title: 'Последний огонёк', icon: 'light', goal: 'Собирай огоньки и догони Тень!', glow: [0.4, 0.6],
    rules: { startSpeed: 320, maxSpeed: 410, hard: 0.35, weights: { vent: 2, robot: 3, drone: 3, rival: 2 }, lessons: { 1: [] }, quarry: 'shadow' },
    before: ['shadow'], after: [],
    intro: [
      { who: 'shadow', text: 'Не подходи! Это последний огонёк, и он мой!' },
      { who: 'hero', text: 'Подожди! Я просто хочу поговорить!', act: 'shadowLeaves' }
    ],
    outro: [
      { who: 'shadow', text: 'Не забирай его… Я боюсь темноты. И я всегда одна.' },
      { who: 'hero', text: 'Я не заберу. Я поделюсь своими.', act: 'share' },
      { who: 'shadow', text: 'Как тепло… Значит, если светом делиться, его становится больше?' },
      { who: 'granny', text: 'Конечно, милая. Приходи к нам, у фонаря места хватит всем.', act: 'friends' }
    ]
  }
]
