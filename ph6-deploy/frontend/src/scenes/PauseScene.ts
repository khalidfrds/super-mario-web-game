// src/scenes/PauseScene.ts
// Pause overlay — launched over GameScene via scene.launch
// Resume: stop PauseScene + resume GameScene (tech contract 4.4/4.14)

import Phaser from 'phaser'
import { canGoFullscreen, isInstalledApp, toggleFullscreenOnRelease } from '../fullscreen'
import { addTextButton } from '../objects/buttons'
import { SoundManager } from '../audio/SoundManager'
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  UI_BG_COLOR,
  UI_TEXT_COLOR,
  UI_ACCENT_COLOR,
  SCENE_TITLE_FONT_SIZE,
  SCENE_BUTTON_FONT_SIZE,
  CENTER_ORIGIN,
  PAUSE_OVERLAY_ALPHA,
  SCENE_TITLE_Y_DIVISOR,
  SOUND_MANAGER_KEY,
  SCENE_INFO_FONT_SIZE,
  SCENE_INFO_LINE_HEIGHT,
  FULLSCREEN_TEXT,
  MUSIC_ON_TEXT,
  MUSIC_OFF_TEXT
} from '../data/gameConfig'

export class PauseScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PauseScene' })
  }

  create(): void {
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.shutdown, this)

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
    this.add.text(
      GAME_WIDTH * CENTER_ORIGIN,
      GAME_HEIGHT / SCENE_TITLE_Y_DIVISOR,
      'PAUSED',
      {
        fontSize: SCENE_TITLE_FONT_SIZE + 'px',
        color: UI_ACCENT_COLOR,
        fontStyle: 'bold'
      }
    ).setOrigin(CENTER_ORIGIN)

    // Resume button
    const resumeText = this.add.text(
      GAME_WIDTH * CENTER_ORIGIN,
      GAME_HEIGHT * CENTER_ORIGIN + SCENE_BUTTON_FONT_SIZE,
      'RESUME',
      {
        fontSize: SCENE_BUTTON_FONT_SIZE + 'px',
        color: UI_TEXT_COLOR,
        fontStyle: 'bold'
      }
    ).setOrigin(CENTER_ORIGIN).setInteractive({ useHandCursor: true })

    resumeText.on('pointerover', () => {
      resumeText.setColor(UI_ACCENT_COLOR)
    })

    resumeText.on('pointerout', () => {
      resumeText.setColor(UI_TEXT_COLOR)
    })

    // Tech contract 4.14: Resume → stop PauseScene + resume GameScene + resumeMusic
    resumeText.on('pointerdown', () => {
      this.doResume()
    })

    this.createMusicToggle(resumeText.y + SCENE_INFO_LINE_HEIGHT * 1.5)

    if (canGoFullscreen() && !isInstalledApp()) {
      addTextButton(
        this, resumeText.x, resumeText.y + SCENE_INFO_LINE_HEIGHT * 3, FULLSCREEN_TEXT, toggleFullscreenOnRelease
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
    const text = this.add.text(GAME_WIDTH * CENTER_ORIGIN, y, label(soundManager.isMusicEnabled()), {
      fontSize: SCENE_INFO_FONT_SIZE + 'px',
      color: UI_TEXT_COLOR
    }).setOrigin(CENTER_ORIGIN).setInteractive({ useHandCursor: true })
    text.on('pointerdown', () => { text.setText(label(soundManager.toggleMusic())) })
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
