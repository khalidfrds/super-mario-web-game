// src/scenes/GameOverScene.ts
// Game Over screen: score, personal best, continue from the reached level

import Phaser from 'phaser'
import { loadGame, getBestScore } from '../data/storage'
import { addPrimaryButton, addTextButton } from '../objects/buttons'
import {
  UI_BG_COLOR,
  UI_TEXT_COLOR,
  UI_ACCENT_COLOR,
  DANGER_COLOR,
  GAME_WIDTH,
  GAMEOVER_TITLE_FONT_SIZE,
  GAMEOVER_SCORE_FONT_SIZE,
  GAMEOVER_TITLE_Y,
  GAMEOVER_SCORE_Y,
  GAMEOVER_BEST_Y,
  GAMEOVER_BUTTON_Y,
  GAMEOVER_MENU_Y,
  CENTER_ORIGIN,
  BACK_TO_MENU_TEXT,
  NEW_RECORD_TEXT
} from '../data/gameConfig'

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' })
  }

  create(data: { score: number; isRecord: boolean }): void {
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.shutdown, this)
    this.cameras.main.setBackgroundColor(UI_BG_COLOR)
    const x = GAME_WIDTH * CENTER_ORIGIN

    this.add.text(x, GAMEOVER_TITLE_Y, 'GAME OVER', {
      fontSize: GAMEOVER_TITLE_FONT_SIZE + 'px', color: DANGER_COLOR, fontStyle: 'bold'
    }).setOrigin(CENTER_ORIGIN)
    this.add.text(x, GAMEOVER_SCORE_Y, 'SCORE: ' + data.score, {
      fontSize: GAMEOVER_SCORE_FONT_SIZE + 'px', color: UI_TEXT_COLOR
    }).setOrigin(CENTER_ORIGIN)
    this.add.text(x, GAMEOVER_BEST_Y, data.isRecord ? NEW_RECORD_TEXT : 'BEST: ' + getBestScore(), {
      fontSize: GAMEOVER_SCORE_FONT_SIZE + 'px', color: UI_ACCENT_COLOR
    }).setOrigin(CENTER_ORIGIN)

    const save = loadGame()
    const primary = (): void => {
      this.scene.start('GameScene', save ? { continue: true } : { restart: true })
    }
    addPrimaryButton(
      this, x, GAMEOVER_BUTTON_Y,
      save ? 'CONTINUE - LEVEL ' + (save.levelIndex + 1) : 'RESTART', primary
    )
    addTextButton(this, x, GAMEOVER_MENU_Y, BACK_TO_MENU_TEXT, () => { this.scene.start('MainMenuScene') })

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
