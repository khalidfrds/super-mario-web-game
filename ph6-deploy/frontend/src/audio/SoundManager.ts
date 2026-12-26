// src/audio/SoundManager.ts
// PH6: Centralized sound manager — tech contract section 3
// Shared via scene.registry. Silent fail if sounds unavailable.

import Phaser from 'phaser'
import {
  AUDIO_KEY_COIN,
  AUDIO_KEY_JUMP,
  AUDIO_KEY_RUMBLE,
  AUDIO_KEY_STOMP,
  AUDIO_KEY_DIE,
  MUSIC_VOLUME,
  MUSIC_STORAGE_KEY
} from '../data/gameConfig'
import { MusicTrack } from '../types'

export class SoundManager {
  private scene: Phaser.Scene
  private musicInstance: Phaser.Sound.BaseSound | null = null
  private isMusicPlaying: boolean = false
  private isMusicPaused: boolean = false
  private currentTrack: MusicTrack | null = null
  private musicEnabled: boolean = true

  constructor(scene: Phaser.Scene) {
    this.scene = scene
    try {
      this.musicEnabled = localStorage.getItem(MUSIC_STORAGE_KEY) !== 'false'
    } catch {
      // Storage may be blocked — music stays on
    }
  }

  isMusicEnabled(): boolean {
    return this.musicEnabled
  }

  // Mutes music only; sound effects keep playing. The choice is remembered.
  toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled
    if (this.musicInstance) {
      (this.musicInstance as Phaser.Sound.WebAudioSound).setVolume(this.musicVolume())
    }
    try {
      localStorage.setItem(MUSIC_STORAGE_KEY, String(this.musicEnabled))
    } catch {
      // Not remembered, but still applied
    }
    return this.musicEnabled
  }

  private musicVolume(): number {
    return this.musicEnabled ? MUSIC_VOLUME : 0
  }

  // Event sound: one-shot coin
  playCoin(): void {
    this.playOneShot(AUDIO_KEY_COIN)
  }

  // Event sound: one-shot jump
  playJump(): void {
    this.playOneShot(AUDIO_KEY_JUMP)
  }

  // Event sound: one-shot stomp
  playRumble(): void {
    this.playOneShot(AUDIO_KEY_RUMBLE)
  }

  playStomp(): void {
    this.playOneShot(AUDIO_KEY_STOMP)
  }

  // Event sound: one-shot die
  playDie(): void {
    this.playOneShot(AUDIO_KEY_DIE)
  }

  // Music: start a looped track; a different track replaces the current one
  // Tech contract 4.12: guard against duplicate playback
  playMusic(track: MusicTrack): void {
    try {
      if (this.isMusicPlaying && this.currentTrack === track) {
        return
      }
      if (!this.scene.cache.audio.exists(track)) {
        return
      }
      this.stopMusic()
      this.musicInstance = this.scene.sound.add(track, {
        loop: true,
        volume: this.musicVolume()
      })
      this.musicInstance.play()
      this.currentTrack = track
      this.isMusicPlaying = true
      this.isMusicPaused = false
    } catch {
      // Silent fail — edge case 5.4
    }
  }

  // Music: full stop (GameOver / Win)
  stopMusic(): void {
    try {
      if (this.musicInstance) {
        this.musicInstance.stop()
        this.musicInstance.destroy()
        this.musicInstance = null
      }
      this.isMusicPlaying = false
      this.isMusicPaused = false
    } catch {
      // Silent fail
    }
  }

  // Music: pause only (PauseScene) — tech contract 4.13
  pauseMusic(): void {
    try {
      if (this.musicInstance && this.isMusicPlaying && !this.isMusicPaused) {
        this.musicInstance.pause()
        this.isMusicPaused = true
      }
    } catch {
      // Silent fail
    }
  }

  // Music: resume after pause — tech contract 4.14
  resumeMusic(): void {
    try {
      if (this.musicInstance && this.isMusicPaused) {
        this.musicInstance.resume()
        this.isMusicPaused = false
      }
    } catch {
      // Silent fail
    }
  }

  // Internal helper: play one-shot sound with silent fail
  private playOneShot(key: string): void {
    try {
      if (!this.scene.cache.audio.exists(key)) {
        return
      }
      this.scene.sound.play(key)
    } catch {
      // Silent fail — edge case 5.4
    }
  }
}
