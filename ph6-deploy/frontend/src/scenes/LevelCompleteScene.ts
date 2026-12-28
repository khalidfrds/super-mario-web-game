// src/scenes/LevelCompleteScene.ts
// Intermediate screen between levels — tech contract 4.5
// GameScene is paused when this scene launches as overlay

import Phaser from 'phaser'
import { LEVELS } from '../data/levels'
import { addPicture, addText, setupCamera } from '../objects/ui'
import { addPrimaryButton } from '../objects/buttons'
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  UI_INSET_X,
  MENU_X,
  UI_ACCENT_COLOR,
  SUCCESS_COLOR,
  SCENE_TITLE_FONT_SIZE,
  SCENE_INFO_FONT_SIZE,
  SCENE_INFO_LINE_HEIGHT,
  SCENE_BUTTON_DELAY_MS,
  SCENE_TITLE_Y_DIVISOR,
  SCORE_TEXT,
  LIVES_TEXT,
  CONTINUE_TEXT
} from '../data/gameConfig'

const PICTURE_SHADE = 0.35
const HERO_X = GAME_WIDTH - UI_INSET_X - 200
const HERO_Y = 205
const HERO_SCALE = 1.5
const JUMP_FRAME = 5

interface LevelCompleteData {
  score: number
  lives: number
  nextLevelIndex: number
  nextLevelName: string
}

export class LevelCompleteScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LevelCompleteScene' })
  }

  create(data: LevelCompleteData): void {
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.shutdown, this)

    setupCamera(this)
    // The place where the next level is, with the hero jumping into it
    addPicture(this, 'bg_' + LEVELS[data.nextLevelIndex].backdrop, PICTURE_SHADE)
    this.add.image(HERO_X, HERO_Y, 'hero', JUMP_FRAME).setScale(HERO_SCALE)

    const titleY = GAME_HEIGHT / SCENE_TITLE_Y_DIVISOR
    const lineY = (line: number): number => titleY + SCENE_INFO_LINE_HEIGHT * line
    addText(this, MENU_X, titleY, 'Уровень пройден!', SCENE_TITLE_FONT_SIZE, SUCCESS_COLOR)
    addText(this, MENU_X, lineY(1.5), 'Дальше: ' + data.nextLevelName, SCENE_INFO_FONT_SIZE)
    addText(this, MENU_X, lineY(2.5), SCORE_TEXT + data.score, SCENE_INFO_FONT_SIZE, UI_ACCENT_COLOR)
    addText(this, MENU_X, lineY(3.5), LIVES_TEXT + data.lives, SCENE_INFO_FONT_SIZE)

    // Delayed to prevent accidental skip
    this.time.delayedCall(SCENE_BUTTON_DELAY_MS, () => {
      // Tech contract 4.5: stop LevelComplete → resume GameScene → loadLevel
      addPrimaryButton(this, MENU_X, lineY(5.5), CONTINUE_TEXT, () => {
        this.scene.stop('LevelCompleteScene')
        this.scene.resume('GameScene')
        const gameScene = this.scene.get('GameScene') as Phaser.Scene & { loadLevel: (idx: number) => void }
        gameScene.loadLevel(data.nextLevelIndex)
      })
    })
  }

  shutdown(): void {
    this.input.keyboard?.removeAllKeys()
    this.input.removeAllListeners()
    this.time.removeAllEvents()
  }
}
