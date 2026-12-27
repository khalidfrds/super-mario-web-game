// src/scenes/MainMenuScene.ts
// Main menu: continue or start, leaderboard, full screen

import Phaser from 'phaser'
import { loadGame, getBestScore } from '../data/storage'
import { goToHub, hasHub } from '../hub'
import { addPrimaryButton, addTextButton } from '../objects/buttons'
import {
  canGoFullscreen,
  enterFullscreenOnRelease,
  isInstalledApp,
  toggleFullscreenOnRelease
} from '../fullscreen'
import {
  UI_BG_COLOR,
  UI_TEXT_COLOR,
  UI_ACCENT_COLOR,
  MENU_TITLE_FONT_SIZE,
  MENU_TITLE_X,
  MENU_TITLE_Y,
  MENU_BEST_Y,
  MENU_PRIMARY_Y,
  MENU_ROW_Y,
  MENU_ROW_HEIGHT,
  MENU_NOTE_Y,
  CENTER_ORIGIN,
  HUD_FONT_SIZE,
  LEADERBOARD_BUTTON_TEXT,
  FULLSCREEN_TEXT,
  HUB_TEXT,
  HUB_X,
  HUB_Y,
  HOME_SCREEN_NOTE
} from '../data/gameConfig'

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MainMenuScene' })
  }

  create(): void {
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.shutdown, this)
    this.cameras.main.setBackgroundColor(UI_BG_COLOR)

    this.add.text(MENU_TITLE_X, MENU_TITLE_Y, 'SUPER MARIO', {
      fontSize: MENU_TITLE_FONT_SIZE + 'px', color: UI_ACCENT_COLOR, fontStyle: 'bold'
    }).setOrigin(CENTER_ORIGIN)

    const best = getBestScore()
    if (best > 0) {
      this.addNote(MENU_BEST_Y, 'BEST: ' + best)
    }

    const save = loadGame()
    const primary = (): void => { this.play(save ? { continue: true } : { restart: true }) }
    addPrimaryButton(
      this, MENU_TITLE_X, MENU_PRIMARY_Y,
      save ? 'CONTINUE - LEVEL ' + (save.levelIndex + 1) : 'START', primary
    )

    const rows: [string, () => void][] = []
    if (save) {
      rows.push(['NEW GAME', () => { this.play({ restart: true }) }])
    }
    rows.push([LEADERBOARD_BUTTON_TEXT, () => { this.scene.start('LeaderboardScene') }])
    if (canGoFullscreen() && !isInstalledApp()) {
      rows.push([FULLSCREEN_TEXT, toggleFullscreenOnRelease])
    }
    rows.forEach(([label, action], i) => {
      addTextButton(this, MENU_TITLE_X, MENU_ROW_Y + i * MENU_ROW_HEIGHT, label, action)
    })

    if (hasHub()) {
      addTextButton(this, HUB_X, HUB_Y, HUB_TEXT, goToHub).setOrigin(0, 0)
    }

    if (this.registry.get('isMobile') && !canGoFullscreen() && !isInstalledApp()) {
      this.addNote(MENU_NOTE_Y, HOME_SCREEN_NOTE)
    }

    // Keyboard shortcut — SPACE or ENTER presses the main button
    this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE).on('down', primary)
    this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER).on('down', primary)
  }

  private play(data: { restart?: boolean; continue?: boolean }): void {
    if (this.registry.get('isMobile')) {
      enterFullscreenOnRelease()
    }
    this.scene.start('GameScene', data)
  }

  private addNote(y: number, text: string): void {
    this.add.text(MENU_TITLE_X, y, text, {
      fontSize: HUD_FONT_SIZE + 'px', color: UI_TEXT_COLOR, align: 'center'
    }).setOrigin(CENTER_ORIGIN)
  }

  shutdown(): void {
    this.input.keyboard?.removeAllKeys()
    this.input.removeAllListeners()
    this.time.removeAllEvents()
  }
}
