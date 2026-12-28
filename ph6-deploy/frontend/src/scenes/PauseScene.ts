// src/scenes/PauseScene.ts
// Pause overlay — launched over GameScene via scene.launch
// Resume: stop PauseScene + resume GameScene (tech contract 4.4/4.14)

import Phaser from 'phaser'
import { canGoFullscreen, isInstalledApp, toggleFullscreenOnRelease } from '../fullscreen'
import { addPrimaryButton, addTextButton } from '../objects/buttons'
import { addText, setupCamera } from '../objects/ui'
import { SoundManager } from '../audio/SoundManager'
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  UI_BG_COLOR,
  UI_ACCENT_COLOR,
  SCENE_TITLE_FONT_SIZE,
  SCENE_BUTTON_FONT_SIZE,
  CENTER_ORIGIN,
  PAUSE_OVERLAY_ALPHA,
  SCENE_TITLE_Y_DIVISOR,
  SOUND_MANAGER_KEY,
  SCENE_INFO_LINE_HEIGHT,
  FULLSCREEN_TEXT,
  CONTINUE_TEXT,
  MUSIC_ON_TEXT,
  MUSIC_OFF_TEXT
} from '../data/gameConfig'

export class PauseScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PauseScene' })
  }

  create(): void {
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.shutdown, this)

    setupCamera(this)

    // Semi-transparent background overlay
    const overlay = this.add.rectangle(
      GAME_WIDTH * CENTER_ORIGIN,
      GAME_HEIGHT * CENTER_ORIGIN,
      GAME_WIDTH,
      GAME_HEIGHT,
      Phaser.Display.Color.HexStringToColor(UI_BG_COLOR).color,
      PAUSE_OVERLAY_ALPHA
    )
    overlay.setOrigin(CENTER_ORIGIN)

    // Pause title
    const x = GAME_WIDTH * CENTER_ORIGIN
    addText(this, x, GAME_HEIGHT / SCENE_TITLE_Y_DIVISOR, 'Пауза', SCENE_TITLE_FONT_SIZE, UI_ACCENT_COLOR)

    // Tech contract 4.14: Resume → stop PauseScene + resume GameScene + resumeMusic
    const buttonY = GAME_HEIGHT * CENTER_ORIGIN - SCENE_BUTTON_FONT_SIZE
    addPrimaryButton(this, x, buttonY, CONTINUE_TEXT, () => { this.doResume() })

    this.createMusicToggle(buttonY + SCENE_INFO_LINE_HEIGHT * 2)

    if (canGoFullscreen() && !isInstalledApp()) {
      addTextButton(
        this, x, buttonY + SCENE_INFO_LINE_HEIGHT * 3.4, FULLSCREEN_TEXT, toggleFullscreenOnRelease
      )
    }

    // ESC key also resumes
    if (this.input.keyboard) {
      this.input.keyboard.once('keydown-ESC', () => {
        this.doResume()
      })
    }
  }

  private createMusicToggle(y: number): void {
    const soundManager = this.registry.get(SOUND_MANAGER_KEY) as SoundManager | null
    if (!soundManager) {
      return
    }
    const label = (enabled: boolean): string => (enabled ? MUSIC_ON_TEXT : MUSIC_OFF_TEXT)
    const text = addTextButton(this, GAME_WIDTH * CENTER_ORIGIN, y, label(soundManager.isMusicEnabled()), () => {
      text.setText(label(soundManager.toggleMusic()))
    })
  }

  // Tech contract 4.14: stop PauseScene → resume GameScene → resumeMusic
  private doResume(): void {
    this.scene.stop('PauseScene')
    this.scene.resume('GameScene')
    this.scene.resume('HUDScene')

    // PH6: Resume music after unpause — tech contract 4.14
    const soundManager = this.registry.get(SOUND_MANAGER_KEY) as SoundManager | null
    if (soundManager) {
      soundManager.resumeMusic()
    }
  }

  shutdown(): void {
    this.input.keyboard?.removeAllKeys()
    this.input.removeAllListeners()
    this.time.removeAllEvents()
  }
}
