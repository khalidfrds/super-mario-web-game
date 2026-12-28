import type { FoeKind } from './config'

export type Side = 'left' | 'right' | 'down'
export type Who = 'hero' | 'blot' | 'note'
export interface Line { who: Who; text: string }
export interface Exit { side: Side; to: number; sign?: string }
export interface Wave { foes: { kind: FoeKind; x: number }[]; afterBridge?: boolean }

export interface Panel {
  picture: string
  /** Place on the page: column and row */
  column: number; row: number
  /** Where the hero lands */
  start: number
  waves: Wave[]
  /** A hole in the drawing, to be closed with the pencil */
  gap?: [number, number]
  /** A new pencil lies here: all strength back */
  pencil?: number
  gift?: boolean
  /** Dustbins to throw */
  bins?: number[]
  /** Foes answer less often */
  gentle?: boolean
  before: Line[]; after: Line[]
  exits: Exit[]
}

/** The first page. It is read like a snake: right, down, left, down. */
export const PAGE: Panel[] = [
  {
    picture: 'street', column: 0, row: 0, start: 170, gentle: true,
    waves: [{ foes: [{ kind: 'normal', x: 660 }] }, { foes: [{ kind: 'normal', x: 860 }, { kind: 'small', x: 80 }] }],
    before: [
      { who: 'note', text: 'Полночь. Комикс так и не дорисован…' },
      { who: 'hero', text: 'Стоп. Это же моя улица. Я сам её рисовал!' },
      { who: 'hero', text: 'Я что, внутри собственного комикса?!' }
    ],
    after: [{ who: 'hero', text: 'Мои же каракули на меня и напали. Обидно!' }],
    exits: [{ side: 'right', to: 1 }]
  },
  {
    picture: 'alley', column: 1, row: 0, start: 90, bins: [330],
    waves: [
      { foes: [{ kind: 'normal', x: 600 }, { kind: 'small', x: 820 }] },
      { foes: [{ kind: 'small', x: 120 }, { kind: 'small', x: 900 }, { kind: 'normal', x: 760 }] }
    ],
    gift: true,
    before: [{ who: 'blot', text: 'Ты меня выбросил. Теперь я перепишу твою историю!' }, { who: 'hero', text: 'Кто это сказал?' }],
    after: [{ who: 'hero', text: 'Карандаш светится. Кажется, он чему-то научился.' }],
    exits: [{ side: 'down', to: 2 }]
  },
  {
    picture: 'roofs', column: 1, row: 1, start: 850,
    waves: [{ foes: [{ kind: 'normal', x: 690 }] }, { foes: [{ kind: 'thrower', x: 240 }] }, { foes: [{ kind: 'normal', x: 230 }, { kind: 'small', x: 90 }], afterBridge: true }],
    gap: [400, 590],
    before: [{ who: 'note', text: 'А тут художник бросил рисовать на полпути.' }],
    after: [{ who: 'hero', text: 'Два кадра на выбор. Куда прыгаем?' }],
    exits: [{ side: 'left', to: 3, sign: 'Драка: больше очков' }, { side: 'down', to: 4, sign: 'Тихий кадр: новый карандаш' }]
  },
  {
    picture: 'fight', column: 0, row: 1, start: 900, bins: [560],
    waves: [
      { foes: [{ kind: 'small', x: 640 }, { kind: 'shield', x: 420 }] },
      { foes: [{ kind: 'big', x: 260 }, { kind: 'thrower', x: 880 }] },
      { foes: [{ kind: 'shield', x: 140 }, { kind: 'normal', x: 860 }] }
    ],
    before: [{ who: 'hero', text: 'Красный кадр. Ничего хорошего это не значит.' }],
    after: [{ who: 'hero', text: 'Фух. Большого я точно рисовал на математике.' }],
    exits: [{ side: 'down', to: 5 }]
  },
  {
    picture: 'door', column: 1, row: 2, start: 860,
    waves: [{ foes: [{ kind: 'small', x: 560 }, { kind: 'shield', x: 260 }] }],
    pencil: 520,
    before: [{ who: 'note', text: 'Тихий кадр. Почти.' }],
    after: [{ who: 'hero', text: 'Тут вся стена в моих старых рисунках. Я про них совсем забыл.' }],
    exits: [{ side: 'left', to: 5 }]
  },
  {
    picture: 'boss', column: 0, row: 2, start: 860, bins: [640],
    waves: [{ foes: [{ kind: 'boss', x: 300 }] }],
    before: [
      { who: 'blot', text: 'Узнаёшь меня? Твой самый первый рисунок!' },
      { who: 'hero', text: 'Клякса?..' },
      { who: 'blot', text: 'Ты скомкал меня и выбросил. Теперь я король всех черновиков!' }
    ],
    after: [
      { who: 'blot', text: 'Ну давай. Сотри меня. Я же просто ошибка…' },
      { who: 'hero', text: 'Подожди. Ты не ошибка. С тебя всё началось.' },
      { who: 'blot', text: 'Не верю! Сначала догони меня в следующем выпуске!' }
    ],
    exits: []
  }
]
