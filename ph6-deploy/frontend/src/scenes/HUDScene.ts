// src/scenes/HUDScene.ts
// HUD overlay: Score, Lives (hearts), Coins, Timer
// Stays alive alongside GameScene — never restarted on respawn

import Phaser from 'phaser'
import { GameState } from '../data/GameState'
import { addText, setupCamera } from '../objects/ui'
import {
  UI_ACCENT_COLOR,
  SCORE_TEXT,
  HUD_FONT_SIZE,
  HUD_PADDING,
  HUD_DEPTH,
  HUD_HEART_SPACING,
  HUD_COINS_ICON_OFFSET,
  HUD_ICON_SIZE,
  HUD_HEARTS_X,
  UI_INSET_X,
  HUD_COINS_X,
  HUD_PAUSE_BTN_SIZE,
  HUD_PAUSE_BTN_ALPHA,
  HUD_PAUSE_BAR_W,
  HUD_PAUSE_BAR_H,
  HUD_PAUSE_BAR_OFFSET,
  DPAD_ARROW_COLOR,
  FULL_ALPHA,
  LIVES_START,
  LIVES_MAX,
  LEVEL_TIMER_START,
  TIMER_INTERVAL_MS,
  TIMER_DIGITS,
  GAME_WIDTH,
  CENTER_ORIGIN,
  RIGHT_ORIGIN
} from '../data/gameConfig'

const HUD_TEXT_Y = HUD_PADDING + HUD_FONT_SIZE * CENTER_ORIGIN

export class HUDScene extends Phaser.Scene {
  private scoreText!: Phaser.GameObjects.Text
  private coinsText!: Phaser.GameObjects.Text
  private timerText!: Phaser.GameObjects.Text
  private heartImages: Phaser.GameObjects.Image[] = []
  private timerValue: number = LEVEL_TIMER_START
  private timerEvent: Phaser.Time.TimerEvent | null = null

  constructor() {
    super({ key: 'HUDScene' })
  }

  create(): void {
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.shutdown, this)

    this.heartImages = []
    setupCamera(this).setBackgroundColor('rgba(0,0,0,0)')

    // Score — top left (read from GameState)
    this.scoreText = addText(
      this, UI_INSET_X + HUD_PADDING, HUD_TEXT_Y, SCORE_TEXT + GameState.score.toString(), HUD_FONT_SIZE
    ).setOrigin(0, CENTER_ORIGIN).setScrollFactor(0).setDepth(HUD_DEPTH)

    // Lives — top center (read from GameState)
    for (let i = 0; i < LIVES_MAX; i++) {
      const texture = i < GameState.lives ? 'heart' : 'heartEmpty'
      const heart = this.add.image(
        HUD_HEARTS_X + i * HUD_HEART_SPACING,
        HUD_TEXT_Y,
        texture
      ).setOrigin(0, CENTER_ORIGIN).setScrollFactor(0).setDepth(HUD_DEPTH)
      heart.setScale(HUD_ICON_SIZE / heart.width)
      heart.setVisible(i < Math.max(LIVES_START, GameState.lives))
      this.heartImages.push(heart)
    }

    // Coins
    this.add.image(
      HUD_COINS_X,
      HUD_TEXT_Y,
      'coin'
    ).setDisplaySize(HUD_ICON_SIZE, HUD_ICON_SIZE).setScrollFactor(0).setDepth(HUD_DEPTH)

    this.coinsText = addText(
      this, HUD_COINS_X + HUD_PADDING + HUD_COINS_ICON_OFFSET, HUD_TEXT_Y, 'x' + GameState.coins.toString(), HUD_FONT_SIZE
    ).setOrigin(0, CENTER_ORIGIN).setScrollFactor(0).setDepth(HUD_DEPTH)

    // Timer — top right, left of the pause button
    this.timerValue = LEVEL_TIMER_START
    this.timerText = addText(
      this, GAME_WIDTH - UI_INSET_X - HUD_PADDING - HUD_PAUSE_BTN_SIZE - HUD_PADDING, HUD_TEXT_Y, this.formatTimer(this.timerValue), HUD_FONT_SIZE, UI_ACCENT_COLOR
    ).setOrigin(RIGHT_ORIGIN, CENTER_ORIGIN).setScrollFactor(0).setDepth(HUD_DEPTH)

    this.createPauseButton()

    // Listen for events from GameScene
    const gameScene = this.scene.get('GameScene')

    gameScene.events.on('scoreChanged', (score: number) => {
      this.scoreText.setText(SCORE_TEXT + score.toString())
    }, this)

    gameScene.events.on('coinsChanged', (coins: number) => {
      this.coinsText.setText('x' + coins.toString())
    }, this)

    gameScene.events.on('livesChanged', (lives: number) => {
      this.updateLivesDisplay(lives)
    }, this)

    gameScene.events.on('timerStop', () => {
      this.stopTimer()
    }, this)

    gameScene.events.on('timerReset', () => {
      this.resetTimer()
    }, this)

    this.startTimer()
  }

  // Pause button — the only way to pause on touch devices
  private createPauseButton(): void {
    const x = GAME_WIDTH - UI_INSET_X - HUD_PADDING - HUD_PAUSE_BTN_SIZE * CENTER_ORIGIN
    const y = HUD_TEXT_Y

    this.add.rectangle(x, y, HUD_PAUSE_BTN_SIZE, HUD_PAUSE_BTN_SIZE, 0, HUD_PAUSE_BTN_ALPHA)
      .setDepth(HUD_DEPTH)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        this.scene.get('GameScene').events.emit('pauseRequested')
      })

    const barXs = [x - HUD_PAUSE_BAR_OFFSET, x + HUD_PAUSE_BAR_OFFSET]
    barXs.forEach((barX) => {
      this.add.rectangle(barX, y, HUD_PAUSE_BAR_W, HUD_PAUSE_BAR_H, DPAD_ARROW_COLOR, FULL_ALPHA)
        .setDepth(HUD_DEPTH)
    })
  }

  private formatTimer(value: number): string {
    return value.toString().padStart(TIMER_DIGITS, '0')
  }

  private startTimer(): void {
    this.timerEvent = this.time.addEvent({
      delay: TIMER_INTERVAL_MS,
      callback: this.tickTimer,
      callbackScope: this,
      loop: true
    })
  }

  private stopTimer(): void {
    if (this.timerEvent) {
      this.timerEvent.destroy()
      this.timerEvent = null
    }
  }

  private resetTimer(): void {
    this.stopTimer()
    this.timerValue = LEVEL_TIMER_START
    this.timerText.setText(this.formatTimer(this.timerValue))
    this.startTimer()
  }

  private tickTimer(): void {
    if (this.timerValue > 0) {
      this.timerValue--
      this.timerText.setText(this.formatTimer(this.timerValue))
    }
    if (this.timerValue <= 0) {
      this.stopTimer()
      const gameScene = this.scene.get('GameScene')
      gameScene.events.emit('timerExpired')
    }
  }

  private updateLivesDisplay(lives: number): void {
    if (!this.heartImages || this.heartImages.length === 0) {
      return
    }
    for (let i = 0; i < this.heartImages.length; i++) {
      if (!this.heartImages[i] || !this.heartImages[i].active) {
        continue
      }
      // Hearts beyond the starting three appear only while owned
      this.heartImages[i].setVisible(i < Math.max(LIVES_START, lives))
      if (i < lives) {
        this.heartImages[i].setTexture('heart')
      } else {
        this.heartImages[i].setTexture('heartEmpty')
      }
    }
  }

  shutdown(): void {
    this.stopTimer()
    const gameScene = this.scene.get('GameScene')
    if (gameScene) {
      gameScene.events.off('scoreChanged', undefined, this)
      gameScene.events.off('coinsChanged', undefined, this)
      gameScene.events.off('livesChanged', undefined, this)
      gameScene.events.off('timerStop', undefined, this)
      gameScene.events.off('timerReset', undefined, this)
    }
    this.heartImages = []
    this.input.keyboard?.removeAllKeys()
    this.input.removeAllListeners()
    this.time.removeAllEvents()
  }
}
