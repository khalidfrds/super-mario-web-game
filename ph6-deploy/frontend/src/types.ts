// src/types.ts
// All TypeScript interfaces for the project

export interface PlatformData {
  x: number
  y: number
  width: number
  // First part of the texture name: grass, stone, sand, snow or castle
  tileType: string
  frame: number
}

export interface EnemyData {
  type: 'goomba' | 'koopa' | 'snake' | 'mummy'
  x: number
  y: number
}

export interface CoinData {
  x: number
  y: number
}

export type PowerUpKind = 'mushroom' | 'flower' | 'star'
export type BlockContent = 'coin' | PowerUpKind
export type PlayerPower = 'small' | 'big' | 'fire'

export interface SavedGame {
  version?: number
  levelIndex: number
  score: number
  coins: number
  lives: number
  power: PlayerPower
}

export interface QuestionBlockData {
  x: number
  y: number
  content: BlockContent
}

export interface MovingPlatformData {
  fromX: number
  fromY: number
  toX: number
  toY: number
  width: number
  height: number
  speed: number
  tileType: string
}

// World coordinates of the boss arena
export interface BossData {
  x: number
  y: number
  minX: number
  maxX: number
  arenaX: number
  gateX: number
}

export type SnakeState = 'hidden' | 'warn' | 'up' | 'dead'

// World coordinates of the desert features
export interface DesertData {
  quicksand: { fromX: number; toX: number }[]
  slabs: number[]
  insideFromX: number
  insideToX: number
  secret: { fromX: number; toX: number; topY: number }
  roomX: number
  treasureX: number
  treasureY: number
  doorX: number
  boulderFromX: number
  boulderStopX: number
}

export type BossState = 'idle' | 'walk' | 'windup' | 'leap' | 'spit' | 'hurt' | 'dead'

export type MusicTrack = 'music_grass' | 'music_cave' | 'music_desert' | 'music_snow' | 'music_castle' | 'music_boss'

export type BackdropTheme = 'hills' | 'cave' | 'desert' | 'snow' | 'castle'

export interface LevelConfig {
  id: number
  name: string
  bgColor: string
  backdrop: BackdropTheme
  music: MusicTrack
  width: number
  platforms: PlatformData[]
  movingPlatforms: MovingPlatformData[]
  enemies: EnemyData[]
  coins: CoinData[]
  questionBlocks: QuestionBlockData[]
  slippery?: boolean
  hint?: string
  desert?: DesertData
  boss: BossData | null
  checkpointX: number
  flagX: number
}

export type PlayerState =
  | 'idle'
  | 'walking'
  | 'jumping'
  | 'falling'
  | 'dying'
  | 'powered_up'
  | 'invincible'

export type GoombaState = 'patrolling' | 'dead'

export type KoopaState = 'patrolling' | 'in_shell' | 'shell_sliding'

export type QuestionBlockState = 'active' | 'bumping' | 'empty'

export type PowerUpState = 'idle' | 'emerging' | 'moving' | 'collected'

export interface ScoreEntry {
  rank: number
  name: string
  score: number
}

export interface ScoreSubmitResponse {
  id: number
  name: string
  score: number
}
