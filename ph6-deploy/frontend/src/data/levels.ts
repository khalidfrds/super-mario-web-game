// src/data/levels.ts
// Level configurations — five levels, the castle with the boss is last

import { LevelConfig, PlatformData, EnemyData, CoinData, QuestionBlockData, MovingPlatformData, BlockContent, BossData, DesertData } from '../types'
import {
  SKY_COLOR,
  CAVE_COLOR,
  DESERT_COLOR,
  SNOW_COLOR,
  CASTLE_COLOR,
  TILE_SIZE,
  GAME_HEIGHT,
  CENTER_ORIGIN,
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
  L3_GROUND_SECTIONS,
  L3_FLOAT_SECTIONS,
  L3_ENEMY_COLS,
  L3_COIN_ROWS,
  L3_MOVING_PLATFORMS,
  L3_QBLOCK_DATA,
  L3_CHECKPOINT_COL,
  L3_FLAG_COL,
  L3_QUICKSAND,
  L3_SLABS,
  L3_PYRAMID,
  HINT_TEXT_ICE,
  HINT_TEXT_SAND,
  L4_ID,
  L4_WIDTH,
  L4_GROUND_SECTIONS,
  L4_FLOAT_SECTIONS,
  L4_ENEMY_COLS,
  L4_COIN_ROWS,
  L4_MOVING_PLATFORMS,
  L4_QBLOCK_DATA,
  L4_CHECKPOINT_COL,
  L4_FLAG_COL,
  L5_ID,
  L5_WIDTH,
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
  L5_GROUND_SECTIONS,
  L5_FLOAT_SECTIONS,
  L5_ENEMY_COLS,
  L5_COIN_ROWS,
  L5_MOVING_PLATFORMS,
  L5_QBLOCK_DATA,
  L5_CHECKPOINT_COL,
  L5_FLAG_COL,
  L5_BOSS,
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
    tiles.push({
      x: (startCol + i) * TILE_SIZE + TILE_HALF,
      y: y + TILE_HALF,
      width: TILE_SIZE,
      tileType: prefix,
      frame: 0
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
  chooseFrames(platforms)
  return platforms
}

// Helper: open sides of a tile have their own frames, see ground() in tools/build_art.py
function chooseFrames(platforms: PlatformData[]): void {
  const taken = new Set(platforms.map((p) => p.x + ':' + p.y))
  platforms.forEach((p) => {
    const isTaken = (dx: number, dy: number): boolean => taken.has((p.x + dx * TILE_SIZE) + ':' + (p.y + dy * TILE_SIZE))
    p.frame = (isTaken(0, -1) ? 1 : 0) +
      (isTaken(-1, 0) || p.x < TILE_SIZE ? 0 : 2) +
      (isTaken(1, 0) ? 0 : 4) +
      // The ground goes on below the screen
      (isTaken(0, 1) || p.y > GROUND_Y ? 0 : 8)
  })
}

// Helper: build enemies from blueprint
function buildEnemies(
  enemyCols: readonly { type: string; col: number; height: number }[]
): EnemyData[] {
  return enemyCols.map((e) => ({
    type: e.type as EnemyData['type'],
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
    tileType: prefix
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
function buildBoss(cols: typeof L5_BOSS): BossData {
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

// Helper: desert features from columns
function buildDesert(): DesertData {
  const centerX = (col: number): number => col * TILE_SIZE + TILE_HALF
  const p = L3_PYRAMID
  return {
    quicksand: L3_QUICKSAND.map((pit) => ({
      fromX: pit.startCol * TILE_SIZE, toX: (pit.startCol + pit.count) * TILE_SIZE
    })),
    slabs: L3_SLABS.flatMap((row) => Array.from({ length: row.count }, (_, i) => centerX(row.startCol + i))),
    insideFromX: p.insideFromCol * TILE_SIZE,
    insideToX: p.insideToCol * TILE_SIZE,
    secret: {
      fromX: p.secretFromCol * TILE_SIZE, toX: p.secretToCol * TILE_SIZE, topY: GROUND_Y - TILE_SIZE * p.secretRows
    },
    roomX: centerX(p.roomCol),
    treasureX: centerX(p.treasureCol),
    // Floats above a pedestal one tile high
    treasureY: GROUND_Y - TILE_SIZE - TILE_HALF,
    doorX: centerX(p.doorCol),
    boulderFromX: centerX(p.boulderFromCol),
    boulderStopX: centerX(p.boulderStopCol)
  }
}

export const LEVELS: LevelConfig[] = [
  // L1 — Grassland
  {
    id: LEVEL_1_ID,
    name: 'Лес',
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
    name: 'Пещера',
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
  // L3 — Desert
  {
    id: L3_ID,
    name: 'Пустыня',
    bgColor: DESERT_COLOR,
    backdrop: 'desert',
    music: 'music_desert',
    width: L3_WIDTH,
    platforms: buildPlatforms(L3_GROUND_SECTIONS, L3_FLOAT_SECTIONS, 'sand'),
    movingPlatforms: buildMovingPlatforms(L3_MOVING_PLATFORMS, 'sand'),
    enemies: buildEnemies(L3_ENEMY_COLS),
    coins: buildCoins(L3_COIN_ROWS),
    questionBlocks: buildQuestionBlocks(L3_QBLOCK_DATA),
    hint: HINT_TEXT_SAND,
    desert: buildDesert(),
    boss: null,
    checkpointX: L3_CHECKPOINT_COL * TILE_SIZE + TILE_HALF,
    flagX: L3_FLAG_COL * TILE_SIZE + TILE_HALF
  },
  // L4 — Snow
  {
    id: L4_ID,
    name: 'Снежные вершины',
    bgColor: SNOW_COLOR,
    backdrop: 'snow',
    music: 'music_snow',
    width: L4_WIDTH,
    platforms: buildPlatforms(L4_GROUND_SECTIONS, L4_FLOAT_SECTIONS, 'snow'),
    movingPlatforms: buildMovingPlatforms(L4_MOVING_PLATFORMS, 'snow'),
    enemies: buildEnemies(L4_ENEMY_COLS),
    coins: buildCoins(L4_COIN_ROWS),
    questionBlocks: buildQuestionBlocks(L4_QBLOCK_DATA),
    slippery: true,
    hint: HINT_TEXT_ICE,
    boss: null,
    checkpointX: L4_CHECKPOINT_COL * TILE_SIZE + TILE_HALF,
    flagX: L4_FLAG_COL * TILE_SIZE + TILE_HALF
  },
  // L5 — Castle
  {
    id: L5_ID,
    name: 'Замок',
    bgColor: CASTLE_COLOR,
    backdrop: 'castle',
    music: 'music_castle',
    width: L5_WIDTH,
    platforms: buildPlatforms(L5_GROUND_SECTIONS, L5_FLOAT_SECTIONS, 'castle'),
    movingPlatforms: buildMovingPlatforms(L5_MOVING_PLATFORMS, 'castle'),
    enemies: buildEnemies(L5_ENEMY_COLS),
    coins: buildCoins(L5_COIN_ROWS),
    questionBlocks: buildQuestionBlocks(L5_QBLOCK_DATA),
    boss: buildBoss(L5_BOSS),
    checkpointX: L5_CHECKPOINT_COL * TILE_SIZE + TILE_HALF,
    flagX: L5_FLAG_COL * TILE_SIZE + TILE_HALF
  }
]
