// src/scenes/PreloadScene.ts
// Loads ALL assets from Asset Manifest and creates animations

import Phaser from 'phaser'
import { SoundManager } from '../audio/SoundManager'
import {
  ANIM_WALK_FRAMERATE,
  ANIM_GOOMBA_WALK_FRAMERATE,
  ANIM_KOOPA_WALK_FRAMERATE,
  AUDIO_KEY_COIN,
  MUMMY_FRAME_RATE,
  AUDIO_KEY_JUMP,
  AUDIO_KEY_RUMBLE,
  AUDIO_PATH_RUMBLE,
  AUDIO_KEY_STOMP,
  AUDIO_KEY_DIE,
  MUSIC_TRACKS,
  MUSIC_PATH_PREFIX,
  AUDIO_PATH_COIN,
  AUDIO_PATH_JUMP,
  AUDIO_PATH_STOMP,
  AUDIO_PATH_DIE,
  SOUND_MANAGER_KEY,
  SAND_GRAIN_TEXTURE
} from '../data/gameConfig'

// Everything here is cut out of art/ by tools/build_art.py
const SPRITES = 'assets/sprites/'
const PICTURES = [
  'grassLift', 'stoneLift', 'sandLift', 'snowLift', 'castleLift', 'sandFill', 'pyramidWall', 'pyramidSlope',
  'crate', 'crateEmpty', 'coin', 'acorn', 'pepper', 'firefly', 'fireball', 'bubble', 'heart', 'heartEmpty',
  'diamond', 'dust', 'boulder', 'slab', 'gate', 'quicksand',
  'bg_hills', 'bg_cave', 'bg_desert', 'bg_snow', 'bg_castle', 'screenMenu', 'screenWin', 'screenOver'
]
// Pictures with several poses: size of one pose
const POSES: Record<string, [number, number]> = {
  hero: [152, 142], heroFire: [152, 142], burr: [84, 84], crab: [128, 112], snake: [128, 130], gopher: [164, 128],
  boss: [324, 278], flag: [280, 284], lantern: [92, 176]
}
const TILES = ['grassTiles', 'stoneTiles', 'sandTiles', 'snowTiles', 'castleTiles']

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PreloadScene' })
  }

  preload(): void {
    PICTURES.forEach((name) => { this.load.image(name, SPRITES + name + '.webp') })
    Object.entries(POSES).forEach(([name, [frameWidth, frameHeight]]) => {
      this.load.spritesheet(name, SPRITES + name + '.webp', { frameWidth, frameHeight })
    })
    // Tiles have a border of repeated pixels
    TILES.forEach((name) => {
      this.load.spritesheet(name, SPRITES + name + '.webp', { frameWidth: 140, frameHeight: 156, margin: 2, spacing: 4 })
    })

    // PH6: Audio assets — tech contract 3.4
    this.load.audio(AUDIO_KEY_COIN, AUDIO_PATH_COIN)
    this.load.audio(AUDIO_KEY_JUMP, AUDIO_PATH_JUMP)
    this.load.audio(AUDIO_KEY_RUMBLE, AUDIO_PATH_RUMBLE)
    this.load.audio(AUDIO_KEY_STOMP, AUDIO_PATH_STOMP)
    this.load.audio(AUDIO_KEY_DIE, AUDIO_PATH_DIE)
    MUSIC_TRACKS.forEach((key) => {
      this.load.audio(key, [MUSIC_PATH_PREFIX + key + '.ogg', MUSIC_PATH_PREFIX + key + '.mp3'])
    })
  }

  create(): void {
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.shutdown, this)

    // The hero in the yellow and in the red raincoat
    ;['hero', 'heroFire'].forEach((name) => {
      this.addAnimation(name + '_idle', name, [0])
      this.addAnimation(name + '_walk', name, [1, 2, 3, 2], ANIM_WALK_FRAMERATE)
      this.addAnimation(name + '_jump', name, [5])
      this.addAnimation(name + '_fall', name, [6])
      this.addAnimation(name + '_hurt', name, [7])
    })
    this.addAnimation('burr_walk', 'burr', [0, 1], ANIM_GOOMBA_WALK_FRAMERATE)
    this.addAnimation('crab_walk', 'crab', [0, 1], ANIM_KOOPA_WALK_FRAMERATE)
    this.addAnimation('gopher_walk', 'gopher', [0, 1], MUMMY_FRAME_RATE)

    this.make.graphics({}, false).fillStyle(0xe8b45e).fillRect(0, 0, 4, 4)
      .generateTexture(SAND_GRAIN_TEXTURE, 4, 4).destroy()

    // PH6: Create SoundManager after preload completion — tech contract 3.4 step 6
    const soundManager = new SoundManager(this)
    this.registry.set(SOUND_MANAGER_KEY, soundManager)

    // Proceed to main menu
    this.scene.start('MainMenuScene')
  }

  private addAnimation(key: string, texture: string, frames: number[], frameRate: number = 1): void {
    this.anims.create({
      key, frames: this.anims.generateFrameNumbers(texture, { frames }), frameRate, repeat: frames.length > 1 ? -1 : 0
    })
  }

  shutdown(): void {
    this.input.keyboard?.removeAllKeys()
    this.input.removeAllListeners()
    this.time.removeAllEvents()
  }
}
