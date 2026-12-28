// src/objects/Boss.ts
// King Bolotnik the toad — castle boss. Walks at the player, alternates a leap and a spit attack.
// Every attack is announced by a wind-up with an angry face.

import Phaser from 'phaser'
import { BossData, BossState } from '../types'
import { standBody } from './sprites'
import {
  BOSS_BODY_W,
  BOSS_BODY_H,
  BOSS_HP,
  BOSS_WALK_SPEED,
  BOSS_FLEE_SPEED,
  BOSS_LEAP_VELOCITY,
  BOSS_LEAP_MAX_SPEED,
  BOSS_LEAP_AIR_TIME_S,
  BOSS_WALK_MS,
  BOSS_WINDUP_MS,
  BOSS_SPIT_GAP_MS,
  BOSS_SPIT_FACE_MS,
  BOSS_HURT_MS,
  BOSS_ENRAGED_FACTOR,
  BOSS_WOBBLE_DEG,
  BOSS_WOBBLE_MS,
  BOSS_STEP_MS,
  ART_SCALE,
  INVINCIBILITY_BLINK_CYCLE,
  INVINCIBILITY_ALPHA_DIM,
  FULL_ALPHA,
  CENTER_ORIGIN
} from '../data/gameConfig'

// Frames of the picture
const STAND = 0
const WALK = 1
const ANGRY = 2
const LEAP = 3
const SPIT = 4
const DIZZY = 5

export class Boss extends Phaser.Physics.Arcade.Sprite {
  private readonly info: BossData
  private currentState: BossState = 'idle'
  private hp: number = BOSS_HP
  private stateTimer: number = 0
  private nextAttack: 'leap' | 'spit' = 'spit'
  private shotsLeft: number = 0
  private fleeDirection: number = 0
  private lifeTime: number = 0
  // The mouth stays open for a moment after a shot
  private spitUntil: number = 0

  constructor(scene: Phaser.Scene, info: BossData) {
    super(scene, info.x, info.y, 'boss', STAND)
    this.info = info
    this.setScale(ART_SCALE)
    scene.add.existing(this)
    scene.physics.add.existing(this)

    standBody(this, BOSS_BODY_W, BOSS_BODY_H)
  }

  getState(): BossState {
    return this.currentState
  }

  getHp(): number {
    return this.hp
  }

  isFighting(): boolean {
    return this.currentState !== 'idle' && this.currentState !== 'dead'
  }

  startFight(): void {
    if (this.currentState === 'idle') {
      this.enterWalk()
    }
  }

  // Returns true when the hit counted (not while already hurt)
  takeHit(damage: number, playerX: number): boolean {
    if (!this.isFighting() || this.currentState === 'hurt') {
      return false
    }
    this.hp = Math.max(0, this.hp - damage)
    if (this.hp === 0) {
      this.currentState = 'dead'
      this.disableBody(false, false)
      this.setFrame(DIZZY).setAlpha(FULL_ALPHA).setAngle(0)
      return true
    }

    this.currentState = 'hurt'
    this.stateTimer = BOSS_HURT_MS
    // Run to the roomier side, so the player cannot keep bouncing on the boss
    const middle = (this.info.minX + this.info.maxX) * CENTER_ORIGIN
    const nearWall = Math.abs(this.x - middle) > (this.info.maxX - this.info.minX) / 4
    this.fleeDirection = nearWall ? Math.sign(middle - this.x) : (playerX < this.x ? 1 : -1)
    return true
  }

  // Back to the start of the fight after the player loses a life
  resetBoss(): void {
    if (this.currentState === 'dead') {
      return
    }
    this.currentState = 'idle'
    this.hp = BOSS_HP
    this.nextAttack = 'spit'
    this.setPosition(this.info.x, this.info.y)
    this.setVelocity(0, 0)
    this.setAlpha(FULL_ALPHA)
    this.setFrame(STAND)
  }

  updateBoss(delta: number, playerX: number): void {
    if (!this.isFighting()) {
      return
    }
    const body = this.body as Phaser.Physics.Arcade.Body
    this.stateTimer -= delta
    this.lifeTime += delta
    const pace = this.hp <= BOSS_HP / 2 ? BOSS_ENRAGED_FACTOR : 1
    const toPlayer = playerX < this.x ? -1 : 1
    this.setAlpha(FULL_ALPHA)

    switch (this.currentState) {
      case 'walk':
        this.setVelocityX(toPlayer * BOSS_WALK_SPEED * pace)
        this.setFlipX(toPlayer > 0)
        if (this.stateTimer <= 0 && body.blocked.down) {
          this.currentState = 'windup'
          this.stateTimer = BOSS_WINDUP_MS
          this.setFrame(ANGRY)
        }
        break
      case 'windup':
        this.setVelocityX(0)
        this.setFlipX(toPlayer > 0)
        if (this.stateTimer <= 0) {
          this.startAttack(playerX, pace)
        }
        break
      case 'leap':
        if (this.stateTimer <= 0 && body.blocked.down) {
          this.scene.events.emit('bossLanded')
          this.enterWalk(pace)
        }
        break
      case 'spit':
        this.setVelocityX(0)
        if (this.stateTimer <= 0) {
          this.scene.events.emit('bossSpit', this.x + toPlayer * body.halfWidth, body.bottom, toPlayer)
          this.shotsLeft--
          this.spitUntil = this.lifeTime + BOSS_SPIT_FACE_MS
          this.stateTimer = BOSS_SPIT_GAP_MS
          if (this.shotsLeft <= 0) {
            this.enterWalk(pace)
          }
        }
        break
      case 'hurt':
        this.setVelocityX(this.fleeDirection * BOSS_FLEE_SPEED)
        this.setAlpha(
          Math.floor(this.stateTimer / INVINCIBILITY_BLINK_CYCLE) % 2 === 0
            ? FULL_ALPHA
            : INVINCIBILITY_ALPHA_DIM
        )
        if (this.stateTimer <= 0) {
          this.setAlpha(FULL_ALPHA)
          this.enterWalk(pace)
        }
        break
    }

    this.keepInArena(body)
    const moving = body.blocked.down && body.velocity.x !== 0
    if (this.currentState === 'walk' || this.currentState === 'hurt') {
      const step = moving && Math.floor(this.lifeTime / BOSS_STEP_MS) % 2 === 0 ? WALK : STAND
      this.setFrame(this.lifeTime < this.spitUntil ? SPIT : step)
    }
    this.setAngle(moving ? Math.sin(this.lifeTime / BOSS_WOBBLE_MS) * BOSS_WOBBLE_DEG : 0)
  }

  private enterWalk(pace: number = 1): void {
    this.currentState = 'walk'
    this.stateTimer = BOSS_WALK_MS / pace
  }

  private startAttack(playerX: number, pace: number): void {
    this.currentState = this.nextAttack
    if (this.nextAttack === 'leap') {
      const speed = Phaser.Math.Clamp(
        (playerX - this.x) / BOSS_LEAP_AIR_TIME_S, -BOSS_LEAP_MAX_SPEED, BOSS_LEAP_MAX_SPEED
      )
      this.setFrame(LEAP)
      this.setVelocity(speed, BOSS_LEAP_VELOCITY)
      // Skip the first frames, when the body still reports ground contact
      this.stateTimer = BOSS_LEAP_AIR_TIME_S * 500
      this.nextAttack = 'spit'
    } else {
      this.setFrame(SPIT)
      this.shotsLeft = pace > 1 ? 2 : 1
      this.stateTimer = 0
      this.nextAttack = 'leap'
    }
  }

  private keepInArena(body: Phaser.Physics.Arcade.Body): void {
    if ((this.x <= this.info.minX && body.velocity.x < 0) ||
        (this.x >= this.info.maxX && body.velocity.x > 0)) {
      this.setVelocityX(0)
    }
  }
}
