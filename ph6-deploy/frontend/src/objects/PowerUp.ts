// src/objects/PowerUp.ts
// Mushroom, fire flower and star: idle → emerging → moving → collected
// Reverses on wall (blocked.left/right), falls off edges.

import Phaser from 'phaser'
import { PowerUpKind, PowerUpState } from '../types'
import {
  MUSHROOM_W,
  MUSHROOM_H,
  MUSHROOM_DISPLAY_W,
  MUSHROOM_DISPLAY_H,
  MUSHROOM_SPEED,
  DIRECTION_LEFT,
  DIRECTION_RIGHT,
  FLOWER_TEXTURE,
  STAR_TEXTURE,
  STAR_BOUNCE_VELOCITY,
  QUESTION_BLOCK_W
} from '../data/gameConfig'

const TEXTURES: Record<PowerUpKind, string> = {
  mushroom: 'mushroomRed',
  flower: FLOWER_TEXTURE,
  star: STAR_TEXTURE
}

export class PowerUp extends Phaser.Physics.Arcade.Sprite {
  private currentState: PowerUpState = 'idle'
  // Tech contract 1.2: direction stored as separate flag, not derived from scaleX
  private directionX: number = DIRECTION_RIGHT
  private readonly kind: PowerUpKind
  private readonly spawnX: number

  constructor(scene: Phaser.Scene, x: number, y: number, kind: PowerUpKind) {
    super(scene, x, y, TEXTURES[kind])
    this.kind = kind
    this.spawnX = x

    scene.add.existing(this)

    // Display size — larger visual proportional to 70px tiles
    this.setDisplaySize(MUSHROOM_DISPLAY_W, MUSHROOM_DISPLAY_H)
  }

  getKind(): PowerUpKind {
    return this.kind
  }

  getState(): PowerUpState {
    return this.currentState
  }

  setCurrentState(state: PowerUpState): void {
    this.currentState = state
  }

  // Tech contract 4.5: emerging → moving
  startMoving(): void {
    if (this.currentState !== 'emerging') {
      return
    }

    this.currentState = 'moving'

    // Initial direction: right
    this.directionX = DIRECTION_RIGHT

    // Apply velocity
    this.setVelocityX(this.directionX * MUSHROOM_SPEED)

    // Enable gravity for moving state
    const body = this.body as Phaser.Physics.Arcade.Body
    body.setAllowGravity(true)

    // Hitbox: display + body via frame dims
    this.setDisplaySize(MUSHROOM_DISPLAY_W, MUSHROOM_DISPLAY_H)
    body.setSize(this.frame.realWidth, this.frame.realHeight, true)
  }

  update(_time: number, _delta: number): void {
    if (this.currentState !== 'moving') {
      return
    }

    if (!this.active) {
      return
    }

    const body = this.body as Phaser.Physics.Arcade.Body

    if (this.kind === 'star' && body.blocked.down) {
      this.setVelocityY(STAR_BOUNCE_VELOCITY)
    }
    // The flower rolls off its block, then stays where it lands
    if (this.kind === 'flower' && body.blocked.down &&
        Math.abs(this.x - this.spawnX) > QUESTION_BLOCK_W) {
      this.setVelocityX(0)
      return
    }

    // Tech contract 3.4 & 4.6: wall turn via blocked flags only
    // Tech contract 3.5: NO edge turn — mushroom falls off edges
    if (body.blocked.left) {
      this.directionX = DIRECTION_RIGHT
      this.setVelocityX(this.directionX * MUSHROOM_SPEED)
    } else if (body.blocked.right) {
      this.directionX = DIRECTION_LEFT
      this.setVelocityX(this.directionX * MUSHROOM_SPEED)
    }
  }

  // Tech contract 4.7: moving → collected
  collect(): void {
    if (this.currentState !== 'moving') {
      return
    }

    this.currentState = 'collected'
    this.disableBody(true, true)
  }
}
