// src/main.ts
// Entry point — Phaser Game initialization

import Phaser from 'phaser'
import cyrillic from '@fontsource/balsamiq-sans/files/balsamiq-sans-cyrillic-700-normal.woff2'
import latin from '@fontsource/balsamiq-sans/files/balsamiq-sans-latin-700-normal.woff2'
import { BootScene } from './scenes/BootScene'
import { PreloadScene } from './scenes/PreloadScene'
import { MainMenuScene } from './scenes/MainMenuScene'
import { GameScene } from './scenes/GameScene'
import { HUDScene } from './scenes/HUDScene'
import { PauseScene } from './scenes/PauseScene'
import { GameOverScene } from './scenes/GameOverScene'
import { LevelCompleteScene } from './scenes/LevelCompleteScene'
import { WinScene } from './scenes/WinScene'
import { LeaderboardScene } from './scenes/LeaderboardScene'
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  GAME_BG_COLOR,
  RENDER_SCALE,
  FONT_FAMILY,
  PHYSICS_GRAVITY_Y
} from './data/gameConfig'

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: GAME_WIDTH * RENDER_SCALE,
  height: GAME_HEIGHT * RENDER_SCALE,
  backgroundColor: GAME_BG_COLOR,
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: PHYSICS_GRAVITY_Y },
      debug: false
    }
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: [
    BootScene,
    PreloadScene,
    MainMenuScene,
    GameScene,
    HUDScene,
    PauseScene,
    GameOverScene,
    LevelCompleteScene,
    WinScene,
    LeaderboardScene
  ]
}

// Texts are drawn on the canvas, so the font has to be there before the first scene
const fonts = [[cyrillic, 'U+0400-04FF'], [latin, 'U+0000-00FF, U+2000-206F']].map(([url, unicodeRange]) =>
  new FontFace(FONT_FAMILY, 'url(' + url + ')', { weight: '700', unicodeRange }).load()
    .then((font) => { document.fonts.add(font) }))
Promise.allSettled(fonts).then(() => new Phaser.Game(config))
