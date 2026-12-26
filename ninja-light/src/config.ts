/** All numbers of the game. Distances are in pixels of the design size, times in seconds. */
export const VIEW = {
  landscapeHeight: 450, minWidth: 640, maxWidth: 1080, portraitWidth: 640,
  /** Where the ninja runs on the screen */
  ninjaLandscape: 0.24, ninjaPortrait: 0.18,
  /** Height of the middle roof on the screen, as a share of the height */
  groundLandscape: 0.76, groundPortrait: 0.62
}

export const RUN = {
  startSpeed: 290, maxSpeed: 540, speedPerSecond: 3.6,
  gravity: 2100, jump: 740, doubleJump: 650, shortJump: 0.45, maxFall: 1100,
  coyote: 0.1, buffer: 0.13,
  dashTime: 0.22, dashBoost: 520, dashCooldown: 1,
  hearts: 3, hitShield: 1.6, fallShield: 2,
  halfWidth: 14, height: 78,
  /** Feet this far below a roof edge still climb onto it */
  ledge: 30,
  /** A fall this deep costs a heart */
  fallDepth: 280,
  metre: 30
}

export const ROOF = { highest: -90, lowest: 60, maxStep: 80 }

/** Hit boxes, smaller than the pictures: a near miss should feel like a miss */
export const THING = {
  vent: { halfWidth: 26, height: 40 },
  robot: { halfWidth: 22, height: 96 },
  drone: { halfWidth: 7, height: 250, flight: 215 }
} as const

export const LIGHT = { radius: 34, forFullGlow: 240 }

/** This many lights make the whole city shine */
export const CITY_LIGHTS = 3000

export const NINJAS = [
  { id: 'blue', name: 'Полночь', scarf: 0xff2e55 },
  { id: 'red', name: 'Огонёк', scarf: 0xff8a1f }
] as const
export type NinjaId = typeof NINJAS[number]['id']
