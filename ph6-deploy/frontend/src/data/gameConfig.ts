// src/data/gameConfig.ts
// ALL numeric constants for the project. No hardcoded values elsewhere.

// Game dimensions
export const GAME_HEIGHT = 400
export const GAME_MIN_WIDTH = 800
export const GAME_MAX_WIDTH = 960

// Phones are wider than 2:1. Show more of the level there instead of black bars.
function pickGameWidth(): number {
  if (typeof window === 'undefined' || !window.matchMedia('(pointer: coarse)').matches) {
    return GAME_MIN_WIDTH
  }
  const long = Math.max(screen.width, screen.height)
  const short = Math.min(screen.width, screen.height)
  const width = Math.round(GAME_HEIGHT * long / short / 2) * 2
  return Math.min(GAME_MAX_WIDTH, Math.max(GAME_MIN_WIDTH, width))
}
export const GAME_WIDTH = pickGameWidth()
// Buttons and counters stay in the central 800 px, clear of the notch and rounded corners
export const UI_INSET_X = (GAME_WIDTH - GAME_MIN_WIDTH) / 2
export const GAME_BG_COLOR = '#5C94FC'

// Physics
export const PHYSICS_GRAVITY_Y = 800

// Player movement
export const PLAYER_MOVE_SPEED = 160
export const PLAYER_RUN_SPEED = 240
// Horizontal acceleration, px/s^2
export const PLAYER_ACCEL = 900
export const PLAYER_DECEL = 1200
export const PLAYER_TURN_DECEL = 1800
export const PLAYER_AIR_CONTROL = 0.7
// Ice: share of the normal rates while standing on it
export const ICE_ACCEL_FACTOR = 0.6
export const ICE_DECEL_FACTOR = 0.25
export const ICE_TURN_FACTOR = 0.4
// Longest frame used for acceleration, so a lag spike does not jump to full speed
export const PLAYER_MAX_ACCEL_STEP_MS = 50
// Touch has no Shift: holding a direction this long starts a run
export const TOUCH_RUN_DELAY_MS = 600
export const PLAYER_JUMP_VELOCITY = -500
export const PLAYER_MIN_JUMP_VELOCITY = -200
export const PLAYER_MAX_FALL_SPEED = 600

// FEEL PARAMETERS — MANDATORY FROM PH1
export const COYOTE_TIME_MS = 80
export const JUMP_BUFFER_MS = 100
export const STOMP_BOUNCE_VELOCITY = -300
export const INVINCIBILITY_MS = 2000

// Hitbox sizes (physics body — constitution 4.6)
export const MARIO_SMALL_W = 20
export const MARIO_SMALL_H = 26
export const MARIO_BIG_W = 20
export const MARIO_BIG_H = 44

// Display sizes (visual — proportional to 70px tiles)
export const MARIO_DISPLAY_SMALL_W = 30
export const MARIO_DISPLAY_SMALL_H = 38
export const MARIO_DISPLAY_BIG_W = 42
export const MARIO_DISPLAY_BIG_H = 56
// Size of the standing frame; every display size is relative to it
export const PLAYER_FRAME_W = 66
export const PLAYER_FRAME_H = 92

// Enemies (used from PH3)
export const GOOMBA_SPEED = 60
export const KOOPA_SPEED_PATROL = 50
export const KOOPA_SPEED_SHELL = 300
export const GOOMBA_W = 28
export const GOOMBA_H = 24
export const KOOPA_W = 28
export const KOOPA_H = 40
export const KOOPA_SHELL_W = 28
export const KOOPA_SHELL_H = 24
// After a stomp or kick the shell ignores the player for this long
export const KOOPA_SHELL_GRACE_MS = 300
// Extra grace while a just-kicked shell is still touching a running player
export const KOOPA_SHELL_CONTACT_GRACE_MS = 50

// Collectibles and scoring
export const COIN_SCORE = 10
export const GOOMBA_STOMP_SCORE = 100
export const KOOPA_STOMP_SCORE = 150
export const KOOPA_SHELL_KILL_SCORE = 200
export const LEVEL_COMPLETE_SCORE = 500
export const ALL_COINS_BONUS = 300
export const LIFE_BONUS_SCORE = 500
export const MUSHROOM_SPEED = 80
export const COIN_W = 20
export const COIN_H = 20
export const MUSHROOM_W = 24
export const MUSHROOM_H = 24

// Display size for mushroom (visual — proportional to 70px tiles)
export const MUSHROOM_DISPLAY_W = 36
export const MUSHROOM_DISPLAY_H = 36

// Timer and lives
export const LEVEL_TIMER_START = 400
export const LIVES_START = 3
export const LIVES_MAX = 5
export const COINS_PER_LIFE = 50

// Virtual D-pad
export const VIRTUAL_BTN_SIZE = 72
export const VIRTUAL_BTN_MARGIN = 20
// Buttons sit on the ground strip so they do not cover the player
export const VIRTUAL_BTN_MARGIN_BOTTOM = 0

// UI colors
export const UI_BG_COLOR = '#1A1A2E'
export const UI_TEXT_COLOR = '#FFFFFF'
export const UI_ACCENT_COLOR = '#FFD700'
export const DANGER_COLOR = '#E74C3C'
export const SUCCESS_COLOR = '#27AE60'

// Level backgrounds
export const SKY_COLOR = '#5C94FC'
export const CAVE_COLOR = '#1A1A2E'
export const DESERT_COLOR = '#7A4B8C'
export const SNOW_COLOR = '#3E6FA8'
export const CASTLE_COLOR = '#2C1810'

// Player start position
export const PLAYER_START_X = 100
export const PLAYER_START_Y = 180

// Tile size (Kenney platformer tiles)
export const TILE_SIZE = 70

// Death boundary offset below game world
export const DEATH_BOUNDARY_OFFSET = 100

// Camera dead zone
export const CAMERA_DEADZONE_WIDTH = 50
export const CAMERA_DEADZONE_HEIGHT = 50

// D-pad button gap
export const VIRTUAL_BTN_GAP = 8

// D-pad label font size
export const DPAD_LABEL_FONT_SIZE = 24

// Menu title font size
export const MENU_TITLE_FONT_SIZE = 48

// Menu button font size
export const MENU_BUTTON_FONT_SIZE = 32

// Menu button padding
export const MENU_BUTTON_PADDING_X = 40
export const MENU_BUTTON_PADDING_Y = 16
export const MENU_BUTTON_RADIUS = 12

// Virtual D-pad alpha
export const VIRTUAL_BTN_ALPHA = 0.6

// Virtual D-pad depth
export const VIRTUAL_BTN_DEPTH = 100
export const DPAD_LABEL_DEPTH = 101

// D-pad button colors
export const DPAD_ARROW_COLOR = 0xffffff
export const DPAD_JUMP_COLOR = 0xffff00

// Animation frame rates
export const ANIM_IDLE_FRAMERATE = 1
export const ANIM_WALK_FRAMERATE = 8
export const ANIM_WALK_REPEAT = -1
export const ANIM_JUMP_FRAMERATE = 1
export const ANIM_DIE_FRAMERATE = 1

// Menu layout
export const MENU_TITLE_X = GAME_WIDTH / 2
export const MENU_TITLE_Y = 62
export const MENU_BEST_Y = 104
export const MENU_PRIMARY_Y = 165
export const MENU_ROW_Y = 236
export const MENU_ROW_HEIGHT = 44
export const MENU_NOTE_Y = 370
export const MENU_BUTTON_X = GAME_WIDTH / 2
export const MENU_BUTTON_Y = GAME_HEIGHT / 2 + MENU_BUTTON_FONT_SIZE
export const MENU_BUTTON_DEPTH = 1

// Death restart delay
export const DEATH_RESTART_DELAY_MS = 1500

// Full alpha for opaque elements
export const FULL_ALPHA = 1

// Half divisor for centering
export const CENTER_ORIGIN = 0.5

// Right alignment origin
export const RIGHT_ORIGIN = 1

// PH2 — HUD layout
export const HUD_FONT_SIZE = 16
export const HUD_PADDING = 16
export const HUD_DEPTH = 50
export const HUD_HEART_SPACING = 32
export const HUD_ICON_SIZE = 28
export const HUD_HEARTS_X = 300 + UI_INSET_X
export const HUD_COINS_X = 480 + UI_INSET_X
export const HUD_COINS_ICON_OFFSET = 4
export const HUD_PAUSE_BTN_SIZE = 40
export const HUD_PAUSE_BTN_ALPHA = 0.35
export const HUD_PAUSE_BAR_W = 5
export const HUD_PAUSE_BAR_H = 18
export const HUD_PAUSE_BAR_OFFSET = 5

// PH2 — Coin animation
export const ANIM_COIN_FRAMERATE = 8
export const ANIM_COIN_REPEAT = -1

// PH2 — Timer speed (units per second)
export const TIMER_SPEED = 1
export const TIMER_INTERVAL_MS = 1000
export const TIMER_DIGITS = 3

// PH2 — GameOver layout
export const GAMEOVER_TITLE_FONT_SIZE = 48
export const GAMEOVER_SCORE_FONT_SIZE = 24
export const GAMEOVER_TITLE_Y = 80
export const GAMEOVER_SCORE_Y = 145
export const GAMEOVER_BEST_Y = 180
export const GAMEOVER_MENU_Y = 340
export const GAMEOVER_BUTTON_OFFSET = 115
export const GAMEOVER_BUTTON_Y = GAMEOVER_SCORE_Y + GAMEOVER_BUTTON_OFFSET

// PH3 — Stomp detection
export const STOMP_THRESHOLD = 16

// PH3 — Enemy animation frame rates
export const ANIM_GOOMBA_WALK_FRAMERATE = 6
export const ANIM_GOOMBA_DEAD_FRAMERATE = 1
export const ANIM_KOOPA_WALK_FRAMERATE = 6
export const ANIM_KOOPA_SHELL_FRAMERATE = 1

// PH3 — Goomba death delay before disappearing (ms)
export const GOOMBA_DEATH_DELAY_MS = 500

// PH3 — Invincibility blink cycle (ms per toggle)
export const INVINCIBILITY_BLINK_CYCLE = 100
export const INVINCIBILITY_ALPHA_DIM = 0.3

// HUD initial emit delay (ms)
export const HUD_INIT_DELAY_MS = 50

// PH4 — QuestionBlock
export const QUESTION_BLOCK_W = 70
export const QUESTION_BLOCK_H = 70
export const BUMP_HEIGHT = 16
export const BUMP_DURATION_MS = 150

// PH4 — Mushroom emerge
// Half a block plus half an item: the item ends up standing on the block
export const MUSHROOM_EMERGE_HEIGHT = 54
export const MUSHROOM_EMERGE_DURATION_MS = 300

// PH4 — Level 1 layout (platform sections)
export const LEVEL_1_ID              = 1
export const LEVEL_1_WIDTH           = 6440
export const SINGLE_TILE             = 1
export const TILE_LAST_OFFSET        = 1
export const TILE_GROUND_SEC1_X      = 0
export const TILE_GROUND_SEC1_COUNT  = 8
export const TILE_GROUND_SEC2_START  = 10
export const TILE_GROUND_SEC2_COUNT  = 6
export const TILE_FLOAT_1_START      = 7
export const TILE_FLOAT_1_HEIGHT     = 3
export const TILE_FLOAT_1_COUNT      = 3
export const TILE_GROUND_SEC3_START  = 18
export const TILE_GROUND_SEC3_COUNT  = 5
export const TILE_FLOAT_2_START      = 16
export const TILE_FLOAT_2_HEIGHT     = 2
export const TILE_FLOAT_2_COUNT      = 2
export const TILE_GROUND_SEC4_START  = 25
export const TILE_GROUND_SEC4_COUNT  = 4
export const TILE_STAIR_1_COL        = 30
export const TILE_STAIR_2_COL        = 31
export const TILE_STAIR_3_COL        = 32
export const TILE_GROUND_FINAL_START = 34
export const TILE_GROUND_FINAL_COUNT = 10

// PH4 — Level 1 staircase heights (tile units)
export const STAIR_HEIGHT_1 = 1
export const STAIR_HEIGHT_2 = 2
export const STAIR_HEIGHT_3 = 3

// PH4 — Level 1 row offsets above ground
export const ROW_ABOVE_GROUND  = 1
export const ROW_QBLOCK_HEIGHT = 3

// PH4 — Level 1 enemy positions (tile column multipliers)
export const ENEMY_GOOMBA_1_COL = 5
export const ENEMY_GOOMBA_2_COL = 12
export const ENEMY_GOOMBA_3_COL = 20
export const ENEMY_KOOPA_1_COL  = 14
export const ENEMY_KOOPA_2_COL  = 37

// PH4 — Level 1 coin positions (tile column multipliers)
export const COIN_COL_1  = 3
export const COIN_COL_2  = 4
export const COIN_COL_3  = 5
export const COIN_COL_4  = 8
export const COIN_COL_5  = 11
export const COIN_COL_6  = 12
export const COIN_COL_7  = 13
export const COIN_COL_8  = 16
export const COIN_COL_9  = 17
export const COIN_COL_10 = 19
export const COIN_COL_11 = 20
export const COIN_COL_12 = 36
export const COIN_COL_13 = 37
export const COIN_COL_14 = 38

// PH4 — Level 1 question block positions (tile column multipliers)
export const QBLOCK_1_COL = 4
export const QBLOCK_2_COL = 12
export const QBLOCK_3_COL = 19
export const QBLOCK_4_COL = 36
export const QBLOCK_5_COL = 38

// PH4 — Invincibility blink phase modulo
export const BLINK_PHASE_MODULO = 2

// PH4 — Bump tween half-duration divisor
export const BUMP_HALF_DIVISOR = 2

// PH4 — Virtual D-pad half button size (for centering)
export const VIRTUAL_BTN_HALF = VIRTUAL_BTN_SIZE / 2

// Direction constants (Koopa, Goomba, Mushroom)
export const DIRECTION_LEFT  = -1
export const DIRECTION_RIGHT = 1
// PH4 — Block coin popup
export const BLOCK_COIN_RISE_HEIGHT = 50
export const BLOCK_COIN_DISPLAY_MS = 500

// PH5 — Level transition
export const LEVEL_TRANSITION_DELAY_MS = 1500
export const LEVEL_COUNT = 5
export const LAST_LEVEL_INDEX = LEVEL_COUNT - 1

// PH5 — Checkpoint visual
export const CHECKPOINT_LINE_WIDTH = 4
export const CHECKPOINT_LINE_HEIGHT = 80
export const CHECKPOINT_COLOR_INACTIVE = 0x27ae60
export const CHECKPOINT_COLOR_ACTIVE = 0xffffff

// PH5 — Flagpole hitbox
export const FLAGPOLE_HITBOX_W = 40
export const FLAGPOLE_HITBOX_H = 120

// PH5 — Pause key
export const PAUSE_KEY = 'ESC'

// PH5 — LevelComplete / Win layout
export const SCENE_TITLE_FONT_SIZE = 40
export const SCENE_INFO_FONT_SIZE = 24
export const SCENE_BUTTON_FONT_SIZE = 28
export const SCENE_INFO_LINE_HEIGHT = 36
export const SCENE_BUTTON_DELAY_MS = 500

// PH5 — Level 2 layout constants
export const L2_ID = 2
export const L2_WIDTH = 8120

// Level 3 (desert) and level 4 (snow) layout constants
export const L3_ID = 3
export const L3_WIDTH = 11270
export const L4_ID = 4
export const L4_WIDTH = 9380

// Level 5 (castle) layout constants
export const L5_ID = 5
export const L5_WIDTH = 10920

// Level blueprint data. Units are tiles; height 0 is the ground, height N is the top of a tile N rows up.
// Design rules that keep levels beatable (jump is ~2.2 tiles high, ~2.8 long walking, ~4.2 running):
//  - keep 2 columns before a gap, the gap itself and 1 column after it free of floating tiles
//  - each step up is at most 2 rows
//  - level 1 has no gap wider than 2 tiles, so it can be finished without running
//  - gaps wider than 3 tiles need a moving platform

export const L1_GROUND_SECTIONS: readonly { startCol: number; count: number }[] = [
  { startCol: 0, count: 14 }, { startCol: 16, count: 14 }, { startCol: 32, count: 13 },
  { startCol: 47, count: 14 }, { startCol: 63, count: 13 }, { startCol: 78, count: 14 }
]
export const L1_FLOAT_SECTIONS: readonly { startCol: number; heightAbove: number; count: number }[] = [
  { startCol: 7, heightAbove: 1, count: 1 }, { startCol: 8, heightAbove: 2, count: 2 },
  { startCol: 18, heightAbove: 1, count: 1 }, { startCol: 19, heightAbove: 2, count: 2 },
  { startCol: 22, heightAbove: 3, count: 3 }, { startCol: 35, heightAbove: 2, count: 4 },
  { startCol: 51, heightAbove: 1, count: 1 }, { startCol: 52, heightAbove: 2, count: 2 },
  { startCol: 55, heightAbove: 3, count: 3 }, { startCol: 66, heightAbove: 2, count: 3 },
  { startCol: 83, heightAbove: 1, count: 3 }, { startCol: 84, heightAbove: 2, count: 2 },
  { startCol: 85, heightAbove: 3, count: 1 }
]
export const L1_MOVING_PLATFORMS: readonly { fromCol: number; fromHeight: number; toCol: number; toHeight: number; speed: number }[] = []
export const L1_ENEMY_COLS: readonly { type: string; col: number; height: number }[] = [
  { type: 'goomba', col: 12, height: 0 }, { type: 'goomba', col: 26, height: 0 }, { type: 'goomba', col: 36, height: 0 },
  { type: 'goomba', col: 56, height: 0 }, { type: 'goomba', col: 71, height: 0 }, { type: 'goomba', col: 80, height: 0 }
]
export const L1_COIN_ROWS: readonly { startCol: number; height: number; count: number }[] = [
  { startCol: 3, height: 0, count: 2 }, { startCol: 8, height: 2, count: 2 }, { startCol: 14, height: 1, count: 2 },
  { startCol: 17, height: 0, count: 1 }, { startCol: 22, height: 3, count: 3 }, { startCol: 33, height: 0, count: 2 },
  { startCol: 35, height: 2, count: 4 }, { startCol: 45, height: 1, count: 2 }, { startCol: 55, height: 3, count: 3 },
  { startCol: 64, height: 0, count: 2 }, { startCol: 66, height: 2, count: 3 }, { startCol: 76, height: 1, count: 2 },
  { startCol: 79, height: 0, count: 2 }
]
export const L1_QBLOCK_DATA: readonly { col: number; content: string }[] = [
  { col: 5, content: 'mushroom' }, { col: 26, content: 'flower' }, { col: 40, content: 'coin' },
  { col: 50, content: 'star' }, { col: 70, content: 'coin' }
]
export const L1_CHECKPOINT_COL = 48
export const L1_FLAG_COL = 88

export const L2_GROUND_SECTIONS: readonly { startCol: number; count: number }[] = [
  { startCol: 0, count: 14 }, { startCol: 16, count: 14 }, { startCol: 33, count: 14 },
  { startCol: 53, count: 14 }, { startCol: 69, count: 12 }, { startCol: 84, count: 12 },
  { startCol: 102, count: 14 }
]
export const L2_FLOAT_SECTIONS: readonly { startCol: number; heightAbove: number; count: number }[] = [
  { startCol: 6, heightAbove: 1, count: 1 }, { startCol: 7, heightAbove: 2, count: 2 },
  { startCol: 10, heightAbove: 3, count: 2 }, { startCol: 20, heightAbove: 2, count: 4 },
  { startCol: 25, heightAbove: 3, count: 2 }, { startCol: 36, heightAbove: 1, count: 3 },
  { startCol: 57, heightAbove: 1, count: 1 }, { startCol: 58, heightAbove: 2, count: 1 },
  { startCol: 59, heightAbove: 3, count: 4 }, { startCol: 73, heightAbove: 2, count: 4 },
  { startCol: 87, heightAbove: 1, count: 4 }, { startCol: 88, heightAbove: 2, count: 2 },
  { startCol: 107, heightAbove: 1, count: 3 }, { startCol: 108, heightAbove: 2, count: 2 },
  { startCol: 109, heightAbove: 3, count: 1 }
]
export const L2_MOVING_PLATFORMS: readonly { fromCol: number; fromHeight: number; toCol: number; toHeight: number; speed: number }[] = [
  { fromCol: 47, fromHeight: 0, toCol: 51, toHeight: 0, speed: 70 },
  { fromCol: 96, fromHeight: 0, toCol: 100, toHeight: 0, speed: 85 }
]
export const L2_ENEMY_COLS: readonly { type: string; col: number; height: number }[] = [
  { type: 'goomba', col: 10, height: 0 }, { type: 'koopa', col: 26, height: 0 }, { type: 'koopa', col: 42, height: 0 },
  { type: 'goomba', col: 63, height: 0 }, { type: 'goomba', col: 61, height: 3 }, { type: 'koopa', col: 75, height: 0 },
  { type: 'goomba', col: 92, height: 0 }, { type: 'goomba', col: 105, height: 0 }
]
export const L2_COIN_ROWS: readonly { startCol: number; height: number; count: number }[] = [
  { startCol: 2, height: 0, count: 2 }, { startCol: 7, height: 2, count: 2 }, { startCol: 10, height: 3, count: 2 },
  { startCol: 14, height: 1, count: 2 }, { startCol: 17, height: 0, count: 1 }, { startCol: 20, height: 2, count: 4 },
  { startCol: 25, height: 3, count: 2 }, { startCol: 30, height: 1, count: 3 }, { startCol: 34, height: 0, count: 2 },
  { startCol: 49, height: 1, count: 2 }, { startCol: 59, height: 3, count: 4 }, { startCol: 67, height: 1, count: 2 },
  { startCol: 70, height: 0, count: 1 }, { startCol: 73, height: 2, count: 4 }, { startCol: 85, height: 0, count: 1 },
  { startCol: 88, height: 2, count: 2 }, { startCol: 98, height: 1, count: 2 }, { startCol: 103, height: 0, count: 2 }
]
export const L2_QBLOCK_DATA: readonly { col: number; content: string }[] = [
  { col: 4, content: 'coin' }, { col: 18, content: 'mushroom' }, { col: 43, content: 'flower' },
  { col: 56, content: 'star' }, { col: 71, content: 'mushroom' }, { col: 78, content: 'coin' },
  { col: 92, content: 'coin' }, { col: 105, content: 'flower' }
]
export const L2_CHECKPOINT_COL = 54
export const L2_FLAG_COL = 112

// Desert: sands, then the pyramid (58-148) with the diamond and the boulder chase
export const L3_GROUND_SECTIONS: readonly { startCol: number; count: number }[] = [
  { startCol: 0, count: 10 }, { startCol: 14, count: 14 }, { startCol: 31, count: 8 },
  { startCol: 45, count: 22 }, { startCol: 72, count: 22 }, { startCol: 98, count: 15 },
  { startCol: 115, count: 8 }, { startCol: 127, count: 7 }, { startCol: 137, count: 5 },
  { startCol: 145, count: 16 }
]
// Pits between ground sections that are filled instead of empty
export const L3_QUICKSAND: readonly { startCol: number; count: number }[] = [
  { startCol: 10, count: 4 }, { startCol: 39, count: 6 }
]
export const L3_SLABS: readonly { startCol: number; count: number }[] = [
  { startCol: 67, count: 5 }, { startCol: 94, count: 4 }, { startCol: 123, count: 4 }, { startCol: 142, count: 3 }
]
// 79-87 is the roof of the secret room; 87 is its solid far wall
export const L3_FLOAT_SECTIONS: readonly { startCol: number; heightAbove: number; count: number }[] = [
  { startCol: 17, heightAbove: 2, count: 3 }, { startCol: 48, heightAbove: 1, count: 5 },
  { startCol: 49, heightAbove: 2, count: 3 }, { startCol: 50, heightAbove: 3, count: 1 },
  { startCol: 76, heightAbove: 1, count: 2 }, { startCol: 77, heightAbove: 2, count: 1 },
  { startCol: 79, heightAbove: 3, count: 9 }, { startCol: 87, heightAbove: 1, count: 1 },
  { startCol: 87, heightAbove: 2, count: 1 }, { startCol: 103, heightAbove: 1, count: 1 },
  { startCol: 118, heightAbove: 1, count: 2 }
]
export const L3_MOVING_PLATFORMS: readonly { fromCol: number; fromHeight: number; toCol: number; toHeight: number; speed: number }[] = []
export const L3_ENEMY_COLS: readonly { type: string; col: number; height: number }[] = [
  { type: 'goomba', col: 20, height: 0 }, { type: 'snake', col: 24, height: 0 }, { type: 'snake', col: 34, height: 0 },
  { type: 'snake', col: 55, height: 0 }, { type: 'mummy', col: 62, height: 0 }, { type: 'mummy', col: 84, height: 3 },
  { type: 'mummy', col: 91, height: 0 }, { type: 'mummy', col: 131, height: 0 }
]
export const L3_COIN_ROWS: readonly { startCol: number; height: number; count: number }[] = [
  { startCol: 3, height: 0, count: 2 }, { startCol: 11, height: 1, count: 2 }, { startCol: 17, height: 2, count: 3 },
  { startCol: 28, height: 1, count: 3 }, { startCol: 40, height: 1, count: 4 }, { startCol: 50, height: 3, count: 1 },
  { startCol: 68, height: 1, count: 3 }, { startCol: 81, height: 3, count: 5 }, { startCol: 95, height: 1, count: 2 },
  // Secret room
  { startCol: 80, height: 0.15, count: 6 }, { startCol: 80, height: 1, count: 6 },
  { startCol: 113, height: 1, count: 2 }, { startCol: 124, height: 1, count: 2 }, { startCol: 134, height: 1, count: 3 },
  { startCol: 151, height: 0, count: 3 }
]
export const L3_QBLOCK_DATA: readonly { col: number; content: string }[] = [
  { col: 5, content: 'mushroom' }, { col: 22, content: 'coin' }, { col: 36, content: 'flower' },
  { col: 64, content: 'mushroom' }, { col: 74, content: 'coin' }, { col: 90, content: 'flower' },
  { col: 100, content: 'mushroom' }
]
export const L3_CHECKPOINT_COL = 59
export const L3_FLAG_COL = 156
export const L3_PYRAMID = {
  insideFromCol: 58, insideToCol: 149, secretFromCol: 79, secretToCol: 87, secretRows: 2,
  roomCol: 99, treasureCol: 103, doorCol: 106, boulderFromCol: 94, boulderStopCol: 148
}

// Ice is slippery here, so landings are wider and most gaps are 2-3 tiles
export const L4_GROUND_SECTIONS: readonly { startCol: number; count: number }[] = [
  { startCol: 0, count: 18 }, { startCol: 20, count: 14 }, { startCol: 37, count: 16 },
  { startCol: 59, count: 16 }, { startCol: 78, count: 6 }, { startCol: 90, count: 18 },
  { startCol: 111, count: 23 }
]
export const L4_FLOAT_SECTIONS: readonly { startCol: number; heightAbove: number; count: number }[] = [
  { startCol: 6, heightAbove: 2, count: 3 }, { startCol: 10, heightAbove: 3, count: 3 },
  { startCol: 24, heightAbove: 1, count: 4 }, { startCol: 25, heightAbove: 2, count: 2 },
  { startCol: 41, heightAbove: 2, count: 3 }, { startCol: 45, heightAbove: 3, count: 3 },
  { startCol: 63, heightAbove: 1, count: 1 }, { startCol: 64, heightAbove: 2, count: 2 },
  { startCol: 67, heightAbove: 3, count: 4 }, { startCol: 97, heightAbove: 3, count: 4 },
  { startCol: 103, heightAbove: 2, count: 2 }, { startCol: 115, heightAbove: 1, count: 5 },
  { startCol: 116, heightAbove: 2, count: 3 }, { startCol: 117, heightAbove: 3, count: 1 },
  { startCol: 123, heightAbove: 2, count: 3 }
]
export const L4_MOVING_PLATFORMS: readonly { fromCol: number; fromHeight: number; toCol: number; toHeight: number; speed: number }[] = [
  { fromCol: 53, fromHeight: 0, toCol: 57, toHeight: 0, speed: 75 },
  { fromCol: 84, fromHeight: 0, toCol: 88, toHeight: 0, speed: 85 },
  { fromCol: 94, fromHeight: 0, toCol: 94, toHeight: 3, speed: 60 }
]
export const L4_ENEMY_COLS: readonly { type: string; col: number; height: number }[] = [
  { type: 'goomba', col: 10, height: 0 }, { type: 'koopa', col: 30, height: 0 }, { type: 'goomba', col: 43, height: 0 },
  { type: 'koopa', col: 48, height: 0 }, { type: 'goomba', col: 68, height: 0 }, { type: 'goomba', col: 69, height: 3 },
  { type: 'koopa', col: 72, height: 0 }, { type: 'goomba', col: 99, height: 3 }, { type: 'koopa', col: 101, height: 0 },
  { type: 'goomba', col: 105, height: 0 }, { type: 'koopa', col: 122, height: 0 }, { type: 'goomba', col: 126, height: 0 }
]
export const L4_COIN_ROWS: readonly { startCol: number; height: number; count: number }[] = [
  { startCol: 6, height: 2, count: 3 }, { startCol: 10, height: 3, count: 3 }, { startCol: 18, height: 1, count: 2 },
  { startCol: 25, height: 2, count: 2 }, { startCol: 34, height: 1, count: 3 }, { startCol: 41, height: 2, count: 3 },
  { startCol: 45, height: 3, count: 3 }, { startCol: 55, height: 1, count: 2 }, { startCol: 67, height: 3, count: 4 },
  { startCol: 75, height: 1, count: 3 }, { startCol: 80, height: 0, count: 2 }, { startCol: 86, height: 1, count: 2 },
  { startCol: 97, height: 3, count: 4 }, { startCol: 103, height: 2, count: 2 }, { startCol: 108, height: 1, count: 3 },
  { startCol: 117, height: 3, count: 1 }, { startCol: 123, height: 2, count: 3 }
]
export const L4_QBLOCK_DATA: readonly { col: number; content: string }[] = [
  { col: 3, content: 'mushroom' }, { col: 22, content: 'coin' }, { col: 30, content: 'flower' },
  { col: 39, content: 'coin' }, { col: 50, content: 'star' }, { col: 61, content: 'mushroom' },
  { col: 72, content: 'coin' }, { col: 92, content: 'flower' }, { col: 113, content: 'mushroom' },
  { col: 121, content: 'coin' }
]
export const L4_CHECKPOINT_COL = 60
export const L4_FLAG_COL = 130

export const L5_GROUND_SECTIONS: readonly { startCol: number; count: number }[] = [
  { startCol: 0, count: 16 }, { startCol: 19, count: 12 }, { startCol: 37, count: 14 },
  { startCol: 54, count: 16 }, { startCol: 76, count: 4 }, { startCol: 86, count: 14 },
  { startCol: 103, count: 12 }, { startCol: 117, count: 39 }
]
export const L5_FLOAT_SECTIONS: readonly { startCol: number; heightAbove: number; count: number }[] = [
  { startCol: 5, heightAbove: 1, count: 3 }, { startCol: 6, heightAbove: 2, count: 1 },
  { startCol: 9, heightAbove: 3, count: 3 }, { startCol: 23, heightAbove: 2, count: 4 },
  { startCol: 40, heightAbove: 1, count: 1 }, { startCol: 41, heightAbove: 2, count: 2 },
  { startCol: 44, heightAbove: 3, count: 3 }, { startCol: 58, heightAbove: 1, count: 6 },
  { startCol: 60, heightAbove: 2, count: 2 }, { startCol: 92, heightAbove: 3, count: 4 },
  { startCol: 106, heightAbove: 2, count: 3 }, { startCol: 110, heightAbove: 3, count: 2 },
  { startCol: 126, heightAbove: 1, count: 4 }, { startCol: 127, heightAbove: 2, count: 3 },
  { startCol: 128, heightAbove: 3, count: 2 }
]
export const L5_MOVING_PLATFORMS: readonly { fromCol: number; fromHeight: number; toCol: number; toHeight: number; speed: number }[] = [
  { fromCol: 31, fromHeight: 0, toCol: 35, toHeight: 0, speed: 80 },
  { fromCol: 70, fromHeight: 0, toCol: 74, toHeight: 0, speed: 80 },
  { fromCol: 80, fromHeight: 0, toCol: 84, toHeight: 0, speed: 100 },
  { fromCol: 89, fromHeight: 0, toCol: 89, toHeight: 3, speed: 60 }
]
export const L5_ENEMY_COLS: readonly { type: string; col: number; height: number }[] = [
  { type: 'goomba', col: 11, height: 0 }, { type: 'goomba', col: 25, height: 0 }, { type: 'koopa', col: 28, height: 0 },
  { type: 'koopa', col: 47, height: 0 }, { type: 'goomba', col: 65, height: 0 }, { type: 'goomba', col: 94, height: 3 },
  { type: 'koopa', col: 96, height: 0 }, { type: 'goomba', col: 107, height: 0 }, { type: 'koopa', col: 112, height: 0 },
  { type: 'goomba', col: 120, height: 0 }, { type: 'koopa', col: 123, height: 0 }
]
export const L5_COIN_ROWS: readonly { startCol: number; height: number; count: number }[] = [
  { startCol: 9, height: 3, count: 3 }, { startCol: 16, height: 1, count: 3 }, { startCol: 20, height: 0, count: 1 },
  { startCol: 23, height: 2, count: 4 }, { startCol: 33, height: 1, count: 2 }, { startCol: 38, height: 0, count: 2 },
  { startCol: 41, height: 2, count: 2 }, { startCol: 44, height: 3, count: 3 }, { startCol: 51, height: 1, count: 3 },
  { startCol: 60, height: 2, count: 2 }, { startCol: 72, height: 1, count: 2 }, { startCol: 77, height: 0, count: 2 },
  { startCol: 82, height: 1, count: 2 }, { startCol: 87, height: 0, count: 1 }, { startCol: 92, height: 3, count: 4 },
  { startCol: 100, height: 1, count: 3 }, { startCol: 106, height: 2, count: 3 }, { startCol: 110, height: 3, count: 2 },
  { startCol: 115, height: 1, count: 2 }, { startCol: 118, height: 0, count: 2 },
  { startCol: 130, height: 0, count: 2 }, { startCol: 150, height: 0, count: 2 }
]
export const L5_QBLOCK_DATA: readonly { col: number; content: string }[] = [
  { col: 3, content: 'mushroom' }, { col: 21, content: 'flower' }, { col: 48, content: 'coin' },
  { col: 57, content: 'star' }, { col: 67, content: 'coin' }, { col: 87, content: 'mushroom' },
  { col: 105, content: 'flower' }, { col: 121, content: 'star' },
  { col: 132, content: 'mushroom' }, { col: 141, content: 'flower' }
]
export const L5_CHECKPOINT_COL = 55
export const L5_FLAG_COL = 152
// Castle boss arena, in columns
export const L5_BOSS = { arenaCol: 134, spawnCol: 145, minCol: 136, maxCol: 147, gateCol: 149 }

// Desert: textures
export const SNAKE_HIDDEN_TEXTURE = 'snakeHidden'
export const SNAKE_TEXTURE = 'snake'
export const MUMMY_TEXTURE = 'mummy'
export const MUMMY_STEP_TEXTURE = 'mummyStep'
export const MUMMY_BARE_TEXTURE = 'mummyBare'
export const DIAMOND_TEXTURE = 'diamond'
export const BOULDER_TEXTURE = 'boulder'
export const SLAB_TEXTURE = 'slab'
export const QUICKSAND_TEXTURE = 'quicksand'
export const PYRAMID_WALL_TEXTURE = 'pyramidWall'
export const SAND_GRAIN_TEXTURE = 'sandGrain'

// Desert: quicksand. Standing still is deadly after about two seconds
export const SAND_SURFACE_Y = GAME_HEIGHT - TILE_SIZE
export const QUICKSAND_SINK_SPEED = 16
export const QUICKSAND_MOVE_SPEED = 90
export const QUICKSAND_DEATH_DEPTH = 52
export const QUICKSAND_FLOW_SPEED = 14

// Desert: snake
export const SNAKE_BODY_W = 24
export const SNAKE_BODY_H = 50
export const SNAKE_TRIGGER_DISTANCE = 190
export const SNAKE_WARN_MS = 450
export const SNAKE_UP_MS = 1100
export const SNAKE_REST_MS = 1200
export const SNAKE_SHAKE_PX = 3
export const SNAKE_SHAKE_MS = 15

// Desert: mummy
export const MUMMY_ANIMATION = 'mummy_walk'
export const MUMMY_FRAME_RATE = 4
export const MUMMY_BODY_W = 28
export const MUMMY_BODY_H = 54
export const MUMMY_FLEE_PX = 330
export const MUMMY_FLEE_MS = 1500
export const MUMMY_HOP_PX = 14
export const MUMMY_HOP_MS = 110

// Desert: pyramid
export const PYRAMID_WALL_DEPTH = -5
// Drawn past the screen edges, so a camera shake shows no sky
export const PYRAMID_WALL_MARGIN = 20
export const PYRAMID_PIT_COLOR = 0x1a110b
export const FOREGROUND_DEPTH = 2
export const PYRAMID_SLOPE_COLOR = 0xc98f4e
export const PYRAMID_SLOPE_W = 260
export const PYRAMID_TILE_TINT = 0xd0a878
export const SECRET_FADE_PER_MS = 0.005
export const SLAB_HEIGHT = 26
export const SLAB_SHAKE_MS = 500
export const SLAB_GONE_MS = 2500
export const SLAB_FALL_SPEED = 420
export const DIAMOND_BOB_PX = 5
export const DIAMOND_BOB_MS = 300
export const DIAMOND_SCORE = 1000
export const RUN_TEXT_DESKTOP = 'RUN! HOLD SHIFT!'
export const RUN_TEXT_MOBILE = 'RUN!'
export const RUN_WARNING_Y = 95
export const RUN_WARNING_FONT_SIZE = 34
export const RUN_WARNING_MS = 2200
export const DOOR_TILES = 5
export const DOOR_OPEN_MS = 700

// Desert: boulder. A player at full run is faster, so one mistake is forgiven
export const BOULDER_RADIUS = 75
export const BOULDER_HIT_RADIUS = 82
export const BOULDER_DELAY_MS = 1300
export const BOULDER_SPEED = 200
export const BOULDER_CATCH_UP_SPEED = 300
export const BOULDER_CATCH_UP_DISTANCE = 390
export const CHASE_RUMBLE_MS = 1300
export const CHASE_SHAKE_MS = 700
export const CHASE_SHAKE_INTENSITY = 0.004

// Bonuses
export const FLOWER_TEXTURE = 'itemFlower'
export const STAR_TEXTURE = 'itemStar'
export const FIREBALL_TEXTURE = 'fireball'
export const STAR_DURATION_MS = 8000
export const STAR_ENDING_MS = 2000
export const STAR_BOUNCE_VELOCITY = -330
export const STAR_TINTS = [0xffe066, 0xff8fd0, 0x8fe3ff, 0xb6ff8f]
export const STAR_TINT_CYCLE_MS = 80
export const FIRE_TINT = 0xffa04d
export const FIREBALL_SPEED = 380
export const FIREBALL_BOUNCE_VELOCITY = -230
export const FIREBALL_LIFETIME_MS = 1600
export const FIREBALL_MAX = 2
export const BONUS_KILL_SCORE = 100
export const DPAD_FIRE_COLOR = 0xff8c42

// Saved in the browser
export const SAVE_STORAGE_KEY = 'savedGame'
// Version 1 had three levels, with the castle at index 2
export const SAVE_VERSION = 2
export const SAVE_V1_CASTLE_INDEX = 2
export const BEST_STORAGE_KEY = 'bestScore'
export const NEW_RECORD_TEXT = 'NEW RECORD!'
export const FULLSCREEN_TEXT = 'FULL SCREEN'
export const HUB_TEXT = '< ALL GAMES'
export const HUB_X = 12
export const HUB_Y = 10
export const HOME_SCREEN_NOTE = 'For full screen: Share > Add to Home Screen'

// Boss
export const BOSS_NAME = 'SLIME KING'
export const BOSS_TEXTURE = 'bossKing'
export const BOSS_ANGRY_TEXTURE = 'bossKingAngry'
export const BOSS_ORB_TEXTURE = 'bossOrb'
export const BOSS_BODY_W = 92
export const BOSS_BODY_H = 80
export const BOSS_HP = 8
export const BOSS_STOMP_DAMAGE = 2
export const BOSS_FIRE_DAMAGE = 1
export const BOSS_STOMP_THRESHOLD = 24
export const BOSS_STOMP_BOUNCE_VELOCITY = -420
export const BOSS_WALK_SPEED = 65
export const BOSS_FLEE_SPEED = 230
export const BOSS_LEAP_VELOCITY = -500
export const BOSS_LEAP_AIR_TIME_S = 1.25
export const BOSS_LEAP_MAX_SPEED = 260
export const BOSS_WALK_MS = 1900
export const BOSS_WINDUP_MS = 550
export const BOSS_SPIT_GAP_MS = 700
export const BOSS_HURT_MS = 1100
export const BOSS_ENRAGED_FACTOR = 1.4
export const BOSS_WOBBLE_DEG = 4
export const BOSS_WOBBLE_MS = 90
export const BOSS_ORB_SPEED = 210
export const BOSS_ORB_HEIGHT = 20
export const BOSS_ORB_LIFETIME_MS = 4000
export const BOSS_SCORE = 1000
export const BOSS_GATE_TILES = 4
export const BOSS_GATE_OPEN_MS = 900
export const BOSS_DEATH_MS = 900
export const BOSS_SHAKE_MS = 160
export const BOSS_SHAKE_INTENSITY = 0.008
export const BOSS_BAR_W = 220
export const BOSS_BAR_H = 10
export const BOSS_BAR_Y = 78
export const BOSS_BAR_BG = 0x111111
export const BOSS_BAR_FILL = 0xe74c3c

// Floating score text
export const POPUP_RISE = 40
export const POPUP_DURATION_MS = 700
export const POPUP_FONT_SIZE = 16

// Coin spin
export const COIN_SPIN_MIN_SCALE = 0.15
export const COIN_SPIN_DURATION_MS = 450

// Controls hint at the start of level 1
export const HINT_X = 300
export const HINT_Y = 80
export const HINT_FONT_SIZE = 16
export const HINT_TEXT_DESKTOP = 'ARROWS: MOVE   SPACE: JUMP   SHIFT: RUN   X: FIRE'
export const HINT_TEXT_MOBILE = 'HOLD AN ARROW TO RUN'
export const HINT_TEXT_ICE = 'SLIPPERY ICE: BRAKE EARLY!'
export const HINT_TEXT_SAND = 'QUICKSAND AHEAD: KEEP JUMPING!'

// Coins on platforms sit within reach of a standing player
export const COIN_ABOVE_PLATFORM = 35

// Moving platforms
export const MOVING_PLATFORM_TILES = 2
export const MOVING_PLATFORM_THICKNESS = 26

// Parallax backdrop
export const BACKDROP_TILE_W = 1024
export const BACKDROP_DEPTH = -10
export const BACKDROP_FAR_FACTOR = 0.15
export const BACKDROP_NEAR_FACTOR = 0.35
export const BACKDROP_BATTLEMENT = 14
export const BACKDROP_COLORS = {
  cloud: 0x9dbefd,
  hills: { far: 0x5488e8, near: 0x4a9a8c },
  cave: { far: 0x23233c, near: 0x2c2c4a },
  castle: { far: 0x3a2217, near: 0x482b1d },
  sun: 0xf2a65a,
  desert: { far: 0x935c96, near: 0xa8687f },
  snowcap: 0xc9def2,
  snow: { far: 0x5583b8, near: 0x6f9aca }
}
export const BACKDROP_CLOUDS = [
  { x: 130, y: 110, r: 26 }, { x: 430, y: 75, r: 20 }, { x: 760, y: 130, r: 30 }
]
export const BACKDROP_HILLS_FAR = [
  { x: 200, top: 190, r: 190 }, { x: 560, top: 150, r: 170 }, { x: 830, top: 210, r: 190 }
]
export const BACKDROP_HILLS_NEAR = [
  { x: 150, top: 120, r: 140 }, { x: 420, top: 145, r: 160 }, { x: 860, top: 130, r: 150 }
]
export const BACKDROP_SPIKES_FAR = [
  { x: 90, w: 60, h: 170 }, { x: 330, w: 80, h: 140 }, { x: 600, w: 60, h: 185 }, { x: 880, w: 90, h: 150 }
]
export const BACKDROP_SPIKES_NEAR = [
  { x: 200, w: 45, h: 110 }, { x: 480, w: 60, h: 130 }, { x: 760, w: 45, h: 105 }
]
export const BACKDROP_TOWERS_FAR = [
  { x: 60, w: 112, h: 250 }, { x: 380, w: 84, h: 290 }, { x: 700, w: 140, h: 230 }
]
export const BACKDROP_TOWERS_NEAR = [
  { x: 200, w: 140, h: 160 }, { x: 540, w: 112, h: 190 }, { x: 860, w: 84, h: 150 }
]

export const BACKDROP_SUN = { x: 700, y: 120, r: 44 }
export const BACKDROP_PYRAMIDS = [
  { x: 210, w: 200, h: 250 }, { x: 500, w: 130, h: 180 }, { x: 840, w: 180, h: 220 }
]
export const BACKDROP_DUNES = [
  { x: 180, top: 105, r: 170 }, { x: 520, top: 130, r: 190 }, { x: 850, top: 110, r: 170 }
]
export const BACKDROP_PEAKS_FAR = [
  { x: 190, w: 180, h: 300 }, { x: 520, w: 200, h: 260 }, { x: 830, w: 180, h: 320 }
]
export const BACKDROP_PEAKS_NEAR = [
  { x: 130, w: 125, h: 170 }, { x: 400, w: 150, h: 200 }, { x: 700, w: 140, h: 160 }, { x: 900, w: 120, h: 185 }
]
// Part of a peak covered with snow
export const BACKDROP_SNOWCAP_SHARE = 0.3

// PH5 — Scene layout divisors
export const PAUSE_OVERLAY_ALPHA              = 0.8
export const SCENE_TITLE_Y_DIVISOR           = 3
export const WIN_TITLE_Y                     = 45
export const SCENE_LINE_OFFSET_2             = 2
export const SCENE_LINE_OFFSET_3             = 3
export const SCENE_LINE_OFFSET_5             = 5
export const NEXT_LEVEL_OFFSET               = 1

// PH5 — Checkpoint zone multipliers
export const CHECKPOINT_ZONE_WIDTH_MULTIPLIER = 4

// PH6 — Audio asset keys
export const AUDIO_KEY_COIN = 'coin'
export const AUDIO_KEY_JUMP = 'jump'
export const AUDIO_KEY_RUMBLE = 'rumble'
export const AUDIO_KEY_STOMP = 'stomp'
export const AUDIO_KEY_DIE = 'die'

// PH6 — Audio paths (relative to public/). The browser takes the first format it can play
export const AUDIO_PATH_COIN = ['assets/audio/coin.ogg', 'assets/audio/coin.mp3']
export const AUDIO_PATH_RUMBLE = ['assets/audio/rumble.ogg', 'assets/audio/rumble.mp3']
export const AUDIO_PATH_JUMP = ['assets/audio/jump.ogg', 'assets/audio/jump.mp3']
export const AUDIO_PATH_STOMP = ['assets/audio/stomp.ogg', 'assets/audio/stomp.mp3']
export const AUDIO_PATH_DIE = ['assets/audio/die.ogg', 'assets/audio/die.mp3']

// PH6 — Music volume
export const MUSIC_VOLUME = 0.35

// Background tracks, rendered by tools/make_music.py
export const MUSIC_TRACKS = ['music_grass', 'music_cave', 'music_desert', 'music_snow', 'music_castle', 'music_boss'] as const
export const MUSIC_BOSS = 'music_boss'
export const MUSIC_PATH_PREFIX = 'assets/audio/'
export const MUSIC_STORAGE_KEY = 'musicEnabled'
export const MUSIC_ON_TEXT = 'MUSIC: ON'
export const MUSIC_OFF_TEXT = 'MUSIC: OFF'

// PH6 — SoundManager registry key
export const SOUND_MANAGER_KEY = 'soundManager'

// PH6 — Leaderboard layout
export const LEADERBOARD_TITLE_FONT_SIZE = 36
export const LEADERBOARD_ENTRY_FONT_SIZE = 20
export const LEADERBOARD_ENTRY_LINE_HEIGHT = 30
export const LEADERBOARD_TOP_COUNT = 10
export const LEADERBOARD_TITLE_Y_OFFSET = 40
export const LEADERBOARD_LIST_START_Y = 90
export const LEADERBOARD_RANK_X = 150 + UI_INSET_X
export const LEADERBOARD_NAME_X = 220 + UI_INSET_X
export const LEADERBOARD_SCORE_X = 650 + UI_INSET_X
export const LEADERBOARD_BACK_BUTTON_Y = 370

// PH6 — WinScene submit layout
export const WIN_INPUT_WIDTH = 200
export const WIN_INPUT_HEIGHT = 32
export const WIN_INPUT_FONT_SIZE = 16
export const WIN_INPUT_MAX_LENGTH = 12
export const WIN_SUBMIT_BUTTON_Y_OFFSET = 7
export const WIN_LEADERBOARD_BUTTON_Y_OFFSET = 9

// PH6 — API fallback text
export const API_FALLBACK_TEXT = 'Could not connect to server'
export const API_LOADING_TEXT = 'Loading...'
export const SUBMIT_SUCCESS_TEXT = 'Score saved!'
export const SUBMIT_BUTTON_TEXT = 'SUBMIT'
export const SUBMITTING_TEXT = 'Submitting...'
export const LEADERBOARD_BUTTON_TEXT = 'LEADERBOARD'
export const BACK_TO_MENU_TEXT = 'BACK TO MENU'
export const PLAY_AGAIN_TEXT = 'PLAY AGAIN'

// PH6 — Menu leaderboard button offset
export const MENU_LEADERBOARD_BUTTON_OFFSET = 60

// PH6 — Win input background color
export const WIN_INPUT_BG_COLOR = '#222222'

// PH6 — Rank offset for zero-based index
export const RANK_INDEX_OFFSET = 1

// PH6 — Win input CSS styling values
export const WIN_INPUT_BORDER_WIDTH = 2
export const WIN_INPUT_BORDER_RADIUS = 4
