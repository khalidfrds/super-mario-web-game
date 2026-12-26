// src/objects/Snake.ts
// Hides in the sand with only its eyes showing, jumps out when the player comes close

import Phaser from 'phaser'
import { SnakeState } from '../types'
import {
  SNAKE_TEXTURE,
  SNAKE_HIDDEN_TEXTURE,
  SNAKE_BODY_W,
  SNAKE_BODY_H,
  SNAKE_TRIGGER_DISTANCE,
  SNAKE_WARN_MS,
  SNAKE_UP_MS,
  SNAKE_REST_MS,
  SNAKE_SHAKE_PX,
  SNAKE_SHAKE_MS,
  GOOMBA_DEATH_DELAY_MS,
  GAME_HEIGHT,
  TILE_SIZE,
  CENTER_ORIGIN,
  FULL_ALPHA
} from '../data/gameConfig'

export class Snake extends Phaser.Physics.Arcade.Sprite {
  private currentState: SnakeState = 'hidden'
  private timer: number = 0
  private readonly homeX: number

  constructor(scene: Phaser.Scene, x: number) {
    super(scene, x, GAME_HEIGHT - TILE_SIZE, SNAKE_HIDDEN_TEXTURE)
    this.homeX = x
    scene.add.existing(this)
    scene.physics.add.existing(this)
    this.setOrigin(CENTER_ORIGIN, 1)
  }

  getState(): SnakeState {
    return this.currentState
  }

  update(_time: number, delta: number, playerX: number = Infinity): void {
    this.timer -= delta
    switch (this.currentState) {
      case 'hidden':
        if (this.timer <= 0 && Math.abs(playerX - this.homeX) < SNAKE_TRIGGER_DISTANCE) {
          this.enter('warn', SNAKE_WARN_MS)
        }
        break
      case 'warn':
        this.x = this.homeX + Math.sin(this.timer / SNAKE_SHAKE_MS) * SNAKE_SHAKE_PX
        if (this.timer <= 0) {
          this.x = this.homeX
          this.setFlipX(playerX > this.homeX)
          this.enter('up', SNAKE_UP_MS)
        }
        break
      case 'up':
        if (this.timer <= 0) { this.enter('hidden', SNAKE_REST_MS) }
        break
    }
  }

  stomp(): void {
    if (this.currentState !== 'up') { return }
    this.enter('dead', 0)
    this.setScale(1, 0.3)
    this.scene.time.delayedCall(GOOMBA_DEATH_DELAY_MS, () => {
      if (this.currentState === 'dead') { this.setActive(false).setVisible(false) }
    })
  }

  // Defeated by a fireball or star
  defeat(): void {
    this.stomp()
  }

  resetEnemy(): void {
    this.setPosition(this.homeX, GAME_HEIGHT - TILE_SIZE)
    this.setActive(true).setVisible(true).setScale(1).setAlpha(FULL_ALPHA)
    // The enemies group turns gravity on when the snake is added to it
    const body = this.body as Phaser.Physics.Arcade.Body
    body.setAllowGravity(false)
    body.setVelocity(0, 0)
    this.enter('hidden', 0)
  }

  private enter(state: SnakeState, ms: number): void {
    this.currentState = state
    this.timer = ms
    this.setTexture(state === 'up' || state === 'dead' ? SNAKE_TEXTURE : SNAKE_HIDDEN_TEXTURE)
    const body = this.body as Phaser.Physics.Arcade.Body
    body.setSize(SNAKE_BODY_W, SNAKE_BODY_H, false)
    body.setOffset((this.width - SNAKE_BODY_W) * CENTER_ORIGIN, this.height - SNAKE_BODY_H)
    body.enable = state === 'up'
  }
}
