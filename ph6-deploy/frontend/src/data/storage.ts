// src/data/storage.ts
// Progress and personal best, kept in this browser. Every call works without storage too.

import { GameState } from './GameState'
import { LEVEL_COUNT, LIVES_MAX, LIVES_START, SAVE_STORAGE_KEY, BEST_STORAGE_KEY, SAVE_VERSION, SAVE_V1_CASTLE_INDEX, LAST_LEVEL_INDEX } from './gameConfig'
import { PlayerPower, SavedGame } from '../types'

const POWERS: PlayerPower[] = ['small', 'big', 'fire']

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Private mode or storage blocked — play on without saving
  }
}

function isCount(value: unknown, min: number, max: number = Number.MAX_SAFE_INTEGER): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max
}

export function loadGame(): SavedGame | null {
  const save = read(SAVE_STORAGE_KEY) as SavedGame | null
  const valid = save !== null && typeof save === 'object' &&
    isCount(save.levelIndex, 1, LEVEL_COUNT - 1) && isCount(save.score, 0) &&
    isCount(save.coins, 0) && isCount(save.lives, 1, LIVES_MAX) && POWERS.includes(save.power)
  if (!valid) { return null }
  // Saves made before the desert and snow levels: the castle has moved to the end
  if (save.version === undefined) {
    save.version = SAVE_VERSION
    if (save.levelIndex === SAVE_V1_CASTLE_INDEX) { save.levelIndex = LAST_LEVEL_INDEX }
  }
  return save
}

// Called at the start of a level. Level 1 is not saved, so NEW GAME keeps the old save until level 2.
export function saveLevelStart(power: PlayerPower): void {
  if (GameState.currentLevelIndex === 0) { return }
  write(SAVE_STORAGE_KEY, {
    version: SAVE_VERSION,
    levelIndex: GameState.currentLevelIndex,
    score: GameState.score,
    coins: GameState.coins,
    lives: GameState.lives,
    power
  } satisfies SavedGame)
}

// Lost lives are saved at once, so reloading the page does not bring them back.
// After a game over the reached level stays available with fresh lives and no score.
export function saveLifeLost(): void {
  const save = loadGame()
  if (!save || save.levelIndex !== GameState.currentLevelIndex) { return }
  if (GameState.lives > 0) {
    write(SAVE_STORAGE_KEY, { ...save, lives: Math.min(save.lives, GameState.lives), power: 'small' })
  } else {
    write(SAVE_STORAGE_KEY, {
      version: SAVE_VERSION, levelIndex: save.levelIndex, score: 0, coins: 0, lives: LIVES_START, power: 'small'
    } satisfies SavedGame)
  }
}

export function clearGame(): void {
  write(SAVE_STORAGE_KEY, null)
}

export function getBestScore(): number {
  const best = read(BEST_STORAGE_KEY)
  return isCount(best, 0) ? best : 0
}

export function recordScore(score: number): void {
  if (score > getBestScore()) {
    write(BEST_STORAGE_KEY, score)
  }
}
