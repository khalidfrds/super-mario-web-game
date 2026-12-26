// src/data/levels.ts
// Level configurations — PH5: three full levels

import { LevelConfig, PlatformData, EnemyData, CoinData, QuestionBlockData, MovingPlatformData, BlockContent, BossData } from '../types'
import {
  SKY_COLOR,
  CAVE_COLOR,
  CASTLE_COLOR,
  TILE_SIZE,
  GAME_HEIGHT,
  CENTER_ORIGIN,
  SINGLE_TILE,
  TILE_LAST_OFFSET,
  LEVEL_1_ID,
  LEVEL_1_WIDTH,
  ROW_ABOVE_GROUND,
  ROW_QBLOCK_HEIGHT,
  COIN_ABOVE_PLATFORM,
  MOVING_PLATFORM_TILES,
  MOVING_PLATFORM_THICKNESS,
  L2_ID,
  L2_WIDTH,
  L3_ID,
  L3_WIDTH,
  L1_GROUND_SECTIONS,
  L1_FLOAT_SECTIONS,
  L1_ENEMY_COLS,
  L1_COIN_ROWS,
  L1_MOVING_PLATFORMS,
  L1_QBLOCK_DATA,
  L1_CHECKPOINT_COL,
  L1_FLAG_COL,
  L2_GROUND_SECTIONS,
  L2_FLOAT_SECTIONS,
  L2_ENEMY_COLS,
  L2_COIN_ROWS,
  L2_MOVING_PLATFORMS,
  L2_QBLOCK_DATA,
  L2_CHECKPOINT_COL,
  L2_FLAG_COL,
  L3_GROUND_SECTIONS,
  L3_FLOAT_SECTIONS,
  L3_ENEMY_COLS,
  L3_COIN_ROWS,
  L3_MOVING_PLATFORMS,
  L3_QBLOCK_DATA,
  L3_CHECKPOINT_COL,
  L3_FLAG_COL,
  L3_BOSS,
  BOSS_BODY_H
} from './gameConfig'

// Ground Y position: near the bottom of the game world
const GROUND_Y = GAME_HEIGHT - TILE_SIZE

// Tile half-size for centering within a tile cell
const TILE_HALF = TILE_SIZE * CENTER_ORIGIN

// Helper: create a row of ground tiles with given tile prefix
function createGroundPlatform(
  startCol: number,
  y: number,
  tileCount: number,
  prefix: string
): PlatformData[] {
  const tiles: PlatformData[] = []
  for (let i = 0; i < tileCount; i++) {
    let tileType = prefix + 'Mid'
    if (tileCount === SINGLE_TILE) {
      tileType = prefix + 'Center'
    } else if (i === 0) {
      tileType = prefix + 'Left'
    } else if (i === tileCount - TILE_LAST_OFFSET) {
      tileType = prefix + 'Right'
    }
    tiles.push({
      x: (startCol + i) * TILE_SIZE + TILE_HALF,
      y: y + TILE_HALF,
      width: TILE_SIZE,
      tileType: tileType
    })
  }
  return tiles
}

// Helper: build platforms from blueprint ground + float sections
function buildPlatforms(
  groundSections: readonly { startCol: number; count: number }[],
  floatSections: readonly { startCol: number; heightAbove: number; count: number }[],
  prefix: string
): PlatformData[] {
  const platforms: PlatformData[] = []
  // Ground sections: named fields startCol, count
  groundSections.forEach((section) => {
    platforms.push(...createGroundPlatform(section.startCol, GROUND_Y, section.count, prefix))
  })
  // Floating sections: named fields startCol, heightAbove, count
  floatSections.forEach((section) => {
    platforms.push(...createGroundPlatform(
      section.startCol,
      GROUND_Y - TILE_SIZE * section.heightAbove,
      section.count,
      prefix
    ))
  })
  return platforms
}

// Helper: build enemies from blueprint
function buildEnemies(
  enemyCols: readonly { type: string; col: number; height: number }[]
): EnemyData[] {
  return enemyCols.map((e) => ({
    type: e.type as 'goomba' | 'koopa',
    x: e.col * TILE_SIZE + TILE_HALF,
    y: GROUND_Y - TILE_SIZE * (e.height + ROW_ABOVE_GROUND)
  }))
}

// Helper: build coins from rows — ground coins need a hop, platform coins do not
function buildCoins(
  coinRows: readonly { startCol: number; height: number; count: number }[]
): CoinData[] {
  return coinRows.flatMap((row) => Array.from({ length: row.count }, (_, i) => ({
    x: (row.startCol + i) * TILE_SIZE + TILE_HALF,
    y: row.height === 0
      ? GROUND_Y - TILE_SIZE * ROW_ABOVE_GROUND
      : GROUND_Y - TILE_SIZE * row.height - COIN_ABOVE_PLATFORM
  })))
}

// Helper: build moving platforms — fromCol/toCol are the leftmost column covered
function buildMovingPlatforms(
  rows: readonly { fromCol: number; fromHeight: number; toCol: number; toHeight: number; speed: number }[],
  prefix: string
): MovingPlatformData[] {
  const width = MOVING_PLATFORM_TILES * TILE_SIZE
  const centerX = (col: number): number => col * TILE_SIZE + width * CENTER_ORIGIN
  const centerY = (height: number): number =>
    GROUND_Y - TILE_SIZE * height + MOVING_PLATFORM_THICKNESS * CENTER_ORIGIN
  return rows.map((row) => ({
    fromX: centerX(row.fromCol),
    fromY: centerY(row.fromHeight),
    toX: centerX(row.toCol),
    toY: centerY(row.toHeight),
    width,
    height: MOVING_PLATFORM_THICKNESS,
    speed: row.speed,
    tileType: prefix + 'Mid'
  }))
}

// Helper: build question blocks from blueprint
function buildQuestionBlocks(
  qblockData: readonly { col: number; content: string }[]
): QuestionBlockData[] {
  return qblockData.map((qb) => ({
    x: qb.col * TILE_SIZE + TILE_HALF,
    y: GROUND_Y - TILE_SIZE * ROW_QBLOCK_HEIGHT + TILE_HALF,
    content: qb.content as BlockContent
  }))
}

// Helper: boss arena from columns
function buildBoss(cols: typeof L3_BOSS): BossData {
  const centerX = (col: number): number => col * TILE_SIZE + TILE_HALF
  return {
    x: centerX(cols.spawnCol),
    y: GROUND_Y - BOSS_BODY_H,
    minX: centerX(cols.minCol),
    maxX: centerX(cols.maxCol),
    arenaX: centerX(cols.arenaCol),
    gateX: centerX(cols.gateCol)
  }
}

export const LEVELS: LevelConfig[] = [
  // L1 — Grassland
  {
    id: LEVEL_1_ID,
    name: 'Grassland',
    bgColor: SKY_COLOR,
    backdrop: 'hills',
    music: 'music_grass',
    width: LEVEL_1_WIDTH,
    platforms: buildPlatforms(L1_GROUND_SECTIONS, L1_FLOAT_SECTIONS, 'grass'),
    movingPlatforms: buildMovingPlatforms(L1_MOVING_PLATFORMS, 'grass'),
    enemies: buildEnemies(L1_ENEMY_COLS),
    coins: buildCoins(L1_COIN_ROWS),
    questionBlocks: buildQuestionBlocks(L1_QBLOCK_DATA),
    boss: null,
    checkpointX: L1_CHECKPOINT_COL * TILE_SIZE + TILE_HALF,
    flagX: L1_FLAG_COL * TILE_SIZE + TILE_HALF
  },
  // L2 — Underground
  {
    id: L2_ID,
    name: 'Underground',
    bgColor: CAVE_COLOR,
    backdrop: 'cave',
    music: 'music_cave',
    width: L2_WIDTH,
    platforms: buildPlatforms(L2_GROUND_SECTIONS, L2_FLOAT_SECTIONS, 'stone'),
    movingPlatforms: buildMovingPlatforms(L2_MOVING_PLATFORMS, 'stone'),
    enemies: buildEnemies(L2_ENEMY_COLS),
    coins: buildCoins(L2_COIN_ROWS),
    questionBlocks: buildQuestionBlocks(L2_QBLOCK_DATA),
    boss: null,
    checkpointX: L2_CHECKPOINT_COL * TILE_SIZE + TILE_HALF,
    flagX: L2_FLAG_COL * TILE_SIZE + TILE_HALF
  },
  // L3 — Castle
  {
    id: L3_ID,
    name: 'Castle',
    bgColor: CASTLE_COLOR,
    backdrop: 'castle',
    music: 'music_castle',
    width: L3_WIDTH,
    platforms: buildPlatforms(L3_GROUND_SECTIONS, L3_FLOAT_SECTIONS, 'castle'),
    movingPlatforms: buildMovingPlatforms(L3_MOVING_PLATFORMS, 'castle'),
    enemies: buildEnemies(L3_ENEMY_COLS),
    coins: buildCoins(L3_COIN_ROWS),
    questionBlocks: buildQuestionBlocks(L3_QBLOCK_DATA),
    boss: buildBoss(L3_BOSS),
    checkpointX: L3_CHECKPOINT_COL * TILE_SIZE + TILE_HALF,
    flagX: L3_FLAG_COL * TILE_SIZE + TILE_HALF
  }
]
