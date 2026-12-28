// src/scenes/LeaderboardScene.ts
// PH6: Top-10 leaderboard from API — tech contract 4.6/4.7, 6.4

import Phaser from 'phaser'
import { addPicture, addText, setupCamera } from '../objects/ui'
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  UI_TEXT_COLOR,
  UI_ACCENT_COLOR,
  DANGER_COLOR,
  CENTER_ORIGIN,
  LEADERBOARD_TITLE_FONT_SIZE,
  LEADERBOARD_ENTRY_FONT_SIZE,
  LEADERBOARD_ENTRY_LINE_HEIGHT,
  LEADERBOARD_TITLE_Y_OFFSET,
  LEADERBOARD_LIST_START_Y,
  LEADERBOARD_RANK_X,
  LEADERBOARD_NAME_X,
  LEADERBOARD_SCORE_X,
  LEADERBOARD_BACK_BUTTON_Y,
  SCENE_BUTTON_FONT_SIZE,
  RANK_INDEX_OFFSET,
  API_LOADING_TEXT,
  API_FALLBACK_TEXT,
  BACK_TO_MENU_TEXT
} from '../data/gameConfig'

interface ScoreRow {
  rank: number
  name: string
  score: number
}

export class LeaderboardScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LeaderboardScene' })
  }

  create(): void {
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.shutdown, this)

    setupCamera(this)
    addPicture(this, 'screenMenu', 0.6)

    const centerX = GAME_WIDTH * CENTER_ORIGIN

    // Title
    addText(this, centerX, LEADERBOARD_TITLE_Y_OFFSET, 'Таблица рекордов', LEADERBOARD_TITLE_FONT_SIZE, UI_ACCENT_COLOR)

    // Tech contract 4.6 step 2: render loading state
    const loadingText = addText(this, centerX, GAME_HEIGHT * CENTER_ORIGIN, API_LOADING_TEXT, LEADERBOARD_ENTRY_FONT_SIZE)

    // Back to Menu button — tech contract 4.7 step 5: keep navigation available
    const backText = addText(this, centerX, LEADERBOARD_BACK_BUTTON_Y, BACK_TO_MENU_TEXT, SCENE_BUTTON_FONT_SIZE).setInteractive({ useHandCursor: true })

    backText.on('pointerover', () => { backText.setColor(UI_ACCENT_COLOR) })
    backText.on('pointerout', () => { backText.setColor(UI_TEXT_COLOR) })

    backText.on('pointerdown', () => {
      this.scene.start('MainMenuScene')
    })

    // Tech contract 4.6 step 3: GET /api/scores
    const apiUrl = import.meta.env.VITE_API_URL || ''

    if (!apiUrl) {
      loadingText.setText(API_FALLBACK_TEXT)
      loadingText.setColor(DANGER_COLOR)
      return
    }

    fetch(apiUrl + '/api/scores')
      .then((response) => {
        if (!response.ok) {
          throw new Error('Request failed')
        }
        return response.json()
      })
      .then((rows: ScoreRow[]) => {
        // Tech contract 4.6 step 4-6: render Top-10
        loadingText.destroy()

        // Column headers
        addText(this, LEADERBOARD_RANK_X, LEADERBOARD_LIST_START_Y - LEADERBOARD_ENTRY_LINE_HEIGHT, '#', LEADERBOARD_ENTRY_FONT_SIZE, UI_ACCENT_COLOR)

        addText(this, LEADERBOARD_NAME_X, LEADERBOARD_LIST_START_Y - LEADERBOARD_ENTRY_LINE_HEIGHT, 'Имя', LEADERBOARD_ENTRY_FONT_SIZE, UI_ACCENT_COLOR).setOrigin(0)

        addText(this, LEADERBOARD_SCORE_X, LEADERBOARD_LIST_START_Y - LEADERBOARD_ENTRY_LINE_HEIGHT, 'Счёт', LEADERBOARD_ENTRY_FONT_SIZE, UI_ACCENT_COLOR)

        rows.forEach((row) => {
          const rowY = LEADERBOARD_LIST_START_Y + (row.rank - RANK_INDEX_OFFSET) * LEADERBOARD_ENTRY_LINE_HEIGHT

          // Rank
          addText(this, LEADERBOARD_RANK_X, rowY, row.rank.toString(), LEADERBOARD_ENTRY_FONT_SIZE)

          // Name
          addText(this, LEADERBOARD_NAME_X, rowY, row.name, LEADERBOARD_ENTRY_FONT_SIZE).setOrigin(0)

          // Score
          addText(this, LEADERBOARD_SCORE_X, rowY, row.score.toString(), LEADERBOARD_ENTRY_FONT_SIZE, UI_ACCENT_COLOR)
        })
      })
      .catch(() => {
        // Tech contract 4.7: fallback on failure
        loadingText.setText(API_FALLBACK_TEXT)
        loadingText.setColor(DANGER_COLOR)
      })
  }

  shutdown(): void {
    this.input.keyboard?.removeAllKeys()
    this.input.removeAllListeners()
    this.time.removeAllEvents()
  }
}
