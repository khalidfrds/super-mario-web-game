/** All numbers of the game. Lengths are design pixels, times are seconds. */
export const PANEL = { w: 1000, h: 430, floor: 384, gutter: 26 }
export const VIEW = { landscapeHeight: 450, minWidth: 640, maxWidth: 1080, portraitWidth: 640 }

export const HERO = {
  hp: 10, speed: 330, jump: 780, gravity: 2150, edge: 46,
  dodge: { time: 0.34, speed: 780, wait: 0.42, perfect: 0.26 },
  hurt: 0.34, shield: 0.9, lunge: 430,
  super: { time: 0.95, hit: 0.5, reach: 290, damage: 6, knock: 620 },
  air: { reach: 118, damage: 1.5, knock: 170 },
  /** Hold the button: the pencil swings back, and breaks shields */
  heavy: { after: 0.26, full: 0.38, longest: 1.6, time: 0.44, hit: 0.1, reach: 190, damage: 4, knock: 640 },
  /** Finger up and a strike: the foe flies up */
  lift: { time: 0.34, hit: 0.08, reach: 122, damage: 1, speed: 800 },
  /** The next strike of a series has to start within this time */
  series: 0.5
}

export interface Blow { time: number; hit: number; reach: number; damage: number; knock: number }
export const SERIES: Blow[] = [
  { time: 0.24, hit: 0.07, reach: 118, damage: 1, knock: 70 },
  { time: 0.27, hit: 0.08, reach: 112, damage: 1, knock: 90 },
  { time: 0.32, hit: 0.1, reach: 132, damage: 1.5, knock: 210 },
  { time: 0.46, hit: 0.15, reach: 178, damage: 2.5, knock: 560 }
]

export type FoeKind = 'normal' | 'small' | 'big' | 'shield' | 'thrower' | 'boss'
export const FOES: Record<FoeKind, { hp: number; speed: number; size: number; reach: number; wind: number; strike: number; rest: number; damage: number; half: number }> = {
  normal: { hp: 8, speed: 135, size: 1, reach: 150, wind: 0.55, strike: 0.2, rest: 0.75, damage: 1, half: 34 },
  small: { hp: 4, speed: 215, size: 0.72, reach: 108, wind: 0.5, strike: 0.17, rest: 0.85, damage: 1, half: 26 },
  big: { hp: 17, speed: 95, size: 1.3, reach: 190, wind: 0.85, strike: 0.24, rest: 1.05, damage: 2, half: 46 },
  shield: { hp: 7, speed: 105, size: 1.05, reach: 150, wind: 0.6, strike: 0.2, rest: 1.1, damage: 1, half: 38 },
  thrower: { hp: 5, speed: 150, size: 0.9, reach: 560, wind: 0.85, strike: 0.2, rest: 1.5, damage: 1, half: 32 },
  boss: { hp: 44, speed: 125, size: 1, reach: 285, wind: 0.8, strike: 0.36, rest: 1.5, damage: 2, half: 40 }
}
export const FOE = { draw: 1, hurt: 0.3, down: 0.45, dead: 0.95, gravity: 1900, wall: 2 }

export const INK = { full: 100, hit: 5, foe: 11 }
/** Ink that falls from above in the last fight */
export const DROP = { warn: 0.95, fall: 0.3, half: 44, damage: 1 }
/** Ink balls: they can be jumped over, dodged or struck back */
export const BALL = { speed: 430, back: 900, height: 92, damage: 4, knock: 470, parry: 0.2, reach: 128 }
export const BIN = { reach: 62, speed: 860, damage: 4, knock: 560 }
/** How long a shield bearer needs to notice that the hero is behind him */
export const TURN = 0.75
export const SLOW = { factor: 0.22, time: 1.3 }
/** "Мастер" for those who want it harder */
export const MASTER = { wind: 0.7, rest: 0.7, damage: 2, together: 2 }

export type Gift = 'fire' | 'twin' | 'slow'
export const GIFTS: { id: Gift; title: string; text: string; color: number }[] = [
  { id: 'fire', title: 'Огненные чернила', text: 'Враги горят после удара', color: 0xff6a1f },
  { id: 'twin', title: 'Чернильная волна', text: 'Удар карандашом летит вперёд', color: 0x8d4dff },
  { id: 'slow', title: 'Стоп-кадр', text: 'Точный рывок лечит, а время стоит дольше', color: 0x27c4e8 }
]
