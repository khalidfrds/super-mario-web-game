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
  vent: { halfWidth: 20, height: 36 },
  robot: { halfWidth: 22, height: 96 },
  drone: { halfWidth: 7, height: 250 },
  /** Harmless itself, its star is the danger */
  rival: { halfWidth: 20, height: 84 }
} as const

export const ENEMY = {
  /** Seconds before the meeting when an enemy notices the ninja */
  notice: 1.15, alert: 0.3,
  walk: 38, patrol: 42, charge: 120, swingAt: 170,
  droneFlight: 215, droneSway: 34, beamOn: 1.15, beamOff: 0.8, beamWarn: 0.3,
  rivalNotice: 1.6, aim: 0.5, starSpeed: 250, starHeight: 42, starRadius: 11,
  /** Falling onto a robot from this far above its feet switches it off */
  stompAbove: 58, bounce: 620
}

export const STAR = { start: 3, most: 5, perLights: 25, speed: 760, range: 680, cooldown: 0.25, life: 0.9, reward: 5 }

/** The story: whoever runs ahead gets closer with every light, the Shadow behind falls back */
export const CHASE = {
  lead: 620, caught: 45, leadPerLight: 3.4, leadPerSecond: 3, leadPerHit: 80,
  gap: 400, mostGap: 470, touch: 75, gapPerLight: 2.4, gapPerSecond: 11, gapPerHit: 90, afterTouch: 330, helper: 170
}
/** The last roof of a chapter */
export const FINALE = { width: 2400, goal: 560, sight: 1150 }

export const LIGHT = { radius: 34, forFullGlow: 240 }

/** This many lights make the whole city shine */
export const CITY_LIGHTS = 3000

export const NINJAS = [
  { id: 'blue', name: 'Полночь', scarf: 0xff2e55 },
  { id: 'red', name: 'Огонёк', scarf: 0xff8a1f },
  /** Joins after the story */
  { id: 'shadow', name: 'Тень', scarf: 0x7ee8ff }
] as const
export type NinjaId = typeof NINJAS[number]['id']
