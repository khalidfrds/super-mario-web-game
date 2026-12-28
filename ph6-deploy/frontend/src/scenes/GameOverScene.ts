// src/scenes/GameOverScene.ts
// Game Over screen: score, personal best, continue from the reached level

import Phaser from 'phaser'
import { addPicture, addText, setupCamera } from '../objects/ui'
import { loadGame, getBestScore } from '../data/storage'
import { addPrimaryButton, addTextButton } from '../objects/buttons'
import {
  MENU_X,
  UI_ACCENT_COLOR,
  DANGER_COLOR,
  GAMEOVER_TITLE_FONT_SIZE,
  GAMEOVER_SCORE_FONT_SIZE,
  GAMEOVER_TITLE_Y,
  GAMEOVER_SCORE_Y,
  GAMEOVER_BEST_Y,
  GAMEOVER_BUTTON_Y,
  GAMEOVER_MENU_Y,
  SCORE_TEXT,
  BEST_TEXT,
  CONTINUE_LEVEL_TEXT,
  NEW_GAME_TEXT,
  BACK_TO_MENU_TEXT,
  NEW_RECORD_TEXT
} from '../data/gameConfig'

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' })
  }

  create(data: { score: number; isRecord: boolean }): void {
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.shutdown, this)
    setupCamera(this)
    addPicture(this, 'screenOver')

    addText(this, MENU_X, GAMEOVER_TITLE_Y, 'Игра окончена', GAMEOVER_TITLE_FONT_SIZE, DANGER_COLOR)
    addText(this, MENU_X, GAMEOVER_SCORE_Y, SCORE_TEXT + data.score, GAMEOVER_SCORE_FONT_SIZE)
    addText(
      this, MENU_X, GAMEOVER_BEST_Y, data.isRecord ? NEW_RECORD_TEXT : BEST_TEXT + getBestScore(),
      GAMEOVER_SCORE_FONT_SIZE, UI_ACCENT_COLOR
    )

    const save = loadGame()
    const primary = (): void => {
      this.scene.start('GameScene', save ? { continue: true } : { restart: true })
    }
    addPrimaryButton(
      this, MENU_X, GAMEOVER_BUTTON_Y,
      save ? CONTINUE_LEVEL_TEXT + (save.levelIndex + 1) : NEW_GAME_TEXT, primary
    )
    addTextButton(this, MENU_X, GAMEOVER_MENU_Y, BACK_TO_MENU_TEXT, () => { this.scene.start('MainMenuScene') })

    // Keyboard shortcut — SPACE or ENTER presses the main button
    this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE).on('down', primary)
    this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER).on('down', primary)
  }

  shutdown(): void {
    this.input.keyboard?.removeAllKeys()
    this.input.removeAllListeners()
    this.time.removeAllEvents()
  }
}
