// src/objects/Player.ts
// Mario player with state machine and feel parameters

import Phaser from 'phaser'
import { PlayerState, PlayerPower } from '../types'
import {
  PLAYER_MOVE_SPEED,
  PLAYER_RUN_SPEED,
  PLAYER_ACCEL,
  PLAYER_DECEL,
  PLAYER_TURN_DECEL,
  PLAYER_AIR_CONTROL,
  PLAYER_MAX_ACCEL_STEP_MS,
  QUICKSAND_MOVE_SPEED,
  QUICKSAND_SINK_SPEED,
  ICE_ACCEL_FACTOR,
  ICE_DECEL_FACTOR,
  ICE_TURN_FACTOR,
  TOUCH_RUN_DELAY_MS,
  PLAYER_JUMP_VELOCITY,
  PLAYER_MIN_JUMP_VELOCITY,
  PLAYER_MAX_FALL_SPEED,
  COYOTE_TIME_MS,
  JUMP_BUFFER_MS,
  STOMP_BOUNCE_VELOCITY,
  MARIO_SMALL_W,
  MARIO_SMALL_H,
  MARIO_BIG_W,
  MARIO_BIG_H,
  MARIO_DISPLAY_SMALL_W,
  MARIO_DISPLAY_SMALL_H,
  MARIO_DISPLAY_BIG_W,
  MARIO_DISPLAY_BIG_H,
  GAME_HEIGHT,
  DEATH_BOUNDARY_OFFSET,
  INVINCIBILITY_MS,
  INVINCIBILITY_BLINK_CYCLE,
  INVINCIBILITY_ALPHA_DIM,
  FULL_ALPHA,
  CENTER_ORIGIN,
  PLAYER_FRAME_W,
  PLAYER_FRAME_H,
  DIRECTION_LEFT,
  DIRECTION_RIGHT,
  STAR_DURATION_MS,
  STAR_ENDING_MS,
  STAR_TINTS,
  STAR_TINT_CYCLE_MS,
  FIRE_TINT,
  BLINK_PHASE_MODULO
} from '../data/gameConfig'

export class Player extends Phaser.Physics.Arcade.Sprite {
  // State machine
  private currentState: PlayerState = 'idle'

  // Feel parameters — timers as numbers (not boolean flags)
  private coyoteTimer: number = 0
  private jumpBuffered: boolean = false
  private jumpBufferTimer: number = 0
  private isJumping: boolean = false
  private jumpKeyHeld: boolean = false
  private wasOnGround: boolean = false

  // Input references
  private keyLeft!: Phaser.Input.Keyboard.Key
  private keyRight!: Phaser.Input.Keyboard.Key
  private keyUp!: Phaser.Input.Keyboard.Key
  private keyA!: Phaser.Input.Keyboard.Key
  private keyD!: Phaser.Input.Keyboard.Key
  private keyW!: Phaser.Input.Keyboard.Key
  private keySpace!: Phaser.Input.Keyboard.Key
  private keyShift!: Phaser.Input.Keyboard.Key

  // Virtual d-pad reference
  private dpadLeftPressed: boolean = false
  private dpadRightPressed: boolean = false
  private dpadJumpPressed: boolean = false
  private dpadJumpJustPressed: boolean = false
  private dpadJumpPrevPressed: boolean = false
  private touchHoldTimer: number = 0
  private touchHoldDirection: number = 0

  // Icy level: slower to speed up, stop and turn on the ground
  private onIce: boolean = false
  // Quicksand: sinks slowly, but can always jump out
  private inQuicksand: boolean = false

  // Dying flag to prevent multiple death triggers
  private isDying: boolean = false

  // PH3: Invincibility after taking damage
  private isInvincible: boolean = false
  private invincibilityTimer: number = 0

  // Power-up state — affects only display size, not hitbox
  private power: PlayerPower = 'small'
  private starTimer: number = 0
  private keyX!: Phaser.Input.Keyboard.Key
  private keyF!: Phaser.Input.Keyboard.Key
  private dpadFireJustPressed: boolean = false
  private dpadFirePrevPressed: boolean = false

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'alienGreen_stand')

    scene.add.existing(this)
    scene.physics.add.existing(this)

    this.applySize()
    const body = this.body as Phaser.Physics.Arcade.Body
    body.setCollideWorldBounds(false)
    body.setMaxVelocity(PLAYER_RUN_SPEED, PLAYER_MAX_FALL_SPEED)

    // Animation frames differ in size, which would shift the hitbox off the ground
    this.on(Phaser.Animations.Events.ANIMATION_START, this.alignBody, this)
    this.on(Phaser.Animations.Events.ANIMATION_UPDATE, this.alignBody, this)

    // Setup keyboard input
    if (scene.input.keyboard) {
      this.keyLeft = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT)
      this.keyRight = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT)
      this.keyUp = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP)
      this.keyA = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A)
      this.keyD = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D)
      this.keyW = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W)
      this.keySpace = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE)
      this.keyShift = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT)
      this.keyX = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.X)
      this.keyF = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F)
    }

    // Start in idle state
    this.play('mario_idle')
  }

  // Scale the sprite for the current power. The hitbox keeps the small size in every state.
  private applySize(): void {
    const big = this.power !== 'small'
    this.setScale(
      (big ? MARIO_DISPLAY_BIG_W : MARIO_DISPLAY_SMALL_W) / PLAYER_FRAME_W,
      (big ? MARIO_DISPLAY_BIG_H : MARIO_DISPLAY_SMALL_H) / PLAYER_FRAME_H
    )
    const body = this.body as Phaser.Physics.Arcade.Body
    body.setSize(MARIO_DISPLAY_SMALL_W / this.scaleX, MARIO_DISPLAY_SMALL_H / this.scaleY, false)
    this.alignBody()
  }

  // Keep the hitbox at the sprite's feet whatever the current frame size is
  private alignBody(): void {
    const body = this.body as Phaser.Physics.Arcade.Body
    body.setOffset(
      this.displayOriginX - body.sourceWidth * CENTER_ORIGIN,
      this.displayOriginY + PLAYER_FRAME_H * CENTER_ORIGIN - body.sourceHeight
    )
  }

  // Called by VirtualDpad to update touch state
  setDpadState(left: boolean, right: boolean, jump: boolean, fire: boolean): void {
    this.dpadFireJustPressed = fire && !this.dpadFirePrevPressed
    this.dpadFirePrevPressed = fire
    this.dpadLeftPressed = left
    this.dpadRightPressed = right
    this.dpadJumpJustPressed = jump && !this.dpadJumpPrevPressed
    this.dpadJumpPressed = jump
    this.dpadJumpPrevPressed = jump
  }

  setInQuicksand(inQuicksand: boolean): void {
    this.inQuicksand = inQuicksand
  }

  setOnIce(onIce: boolean): void {
    this.onIce = onIce
  }

  getState(): PlayerState {
    return this.currentState
  }

  update(_time: number, delta: number): void {
    // Don't update if dying
    if (this.isDying) {
      return
    }

    const body = this.body as Phaser.Physics.Arcade.Body
    // touching.down covers moving platforms, which are not static bodies
    const onGround = body.blocked.down || body.touching.down || this.inQuicksand

    // Check if fell below the world boundary
    if (this.y > this.scene.physics.world.bounds.height + DEATH_BOUNDARY_OFFSET) {
      this.die()
      return
    }

    // Left edge of the level is a wall, not a pit
    if (this.x < MARIO_DISPLAY_SMALL_W) {
      this.x = MARIO_DISPLAY_SMALL_W
    }

    // Read input
    const leftHeld = this.keyLeft?.isDown || this.keyA?.isDown || this.dpadLeftPressed
    const rightHeld = this.keyRight?.isDown || this.keyD?.isDown || this.dpadRightPressed
    const jumpJustPressed = Phaser.Input.Keyboard.JustDown(this.keyUp) ||
      Phaser.Input.Keyboard.JustDown(this.keyW) ||
      Phaser.Input.Keyboard.JustDown(this.keySpace) ||
      this.dpadJumpJustPressed
    const jumpHeld = this.keyUp?.isDown || this.keyW?.isDown ||
      this.keySpace?.isDown || this.dpadJumpPressed

    // COYOTE TIME: start timer when leaving ground
    if (this.wasOnGround && !onGround && !this.isJumping) {
      this.coyoteTimer = COYOTE_TIME_MS
    }
    if (this.coyoteTimer > 0) {
      this.coyoteTimer -= delta
    }

    // JUMP BUFFER: start on jump press
    if (jumpJustPressed) {
      this.jumpBuffered = true
      this.jumpBufferTimer = JUMP_BUFFER_MS
    }
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer -= delta
    } else {
      this.jumpBuffered = false
    }

    // Horizontal movement
    const direction = (rightHeld ? 1 : 0) - (leftHeld ? 1 : 0)
    if (direction !== 0) {
      this.setFlipX(direction < 0)
    }
    const runHeld = this.keyShift?.isDown || this.isTouchRunActive(delta)
    this.updateHorizontalVelocity(direction, runHeld, onGround, delta)

    if (this.inQuicksand) {
      this.setVelocity(
        Phaser.Math.Clamp(body.velocity.x, -QUICKSAND_MOVE_SPEED, QUICKSAND_MOVE_SPEED),
        Math.min(body.velocity.y, QUICKSAND_SINK_SPEED)
      )
    }

    // JUMP EXECUTION: jump if on ground OR coyote active, AND buffer active or just pressed
    const canJump = onGround || this.coyoteTimer > 0
    const wantsJump = jumpJustPressed || this.jumpBuffered

    if (wantsJump && canJump) {
      this.setVelocityY(PLAYER_JUMP_VELOCITY)
      this.isJumping = true
      this.coyoteTimer = 0
      this.jumpBuffered = false
      this.jumpBufferTimer = 0

      // PH6: Emit jump event for SoundManager — tech contract 4.9
      this.scene.events.emit('playerJumped')
    }

    // VARIABLE JUMP: cut jump height on early release
    this.jumpKeyHeld = jumpHeld
    if (this.isJumping && !this.jumpKeyHeld) {
      const vy = body.velocity.y
      if (vy < PLAYER_MIN_JUMP_VELOCITY) {
        this.setVelocityY(PLAYER_MIN_JUMP_VELOCITY)
      }
    }

    // Reset jumping flag on landing
    if (onGround) {
      this.isJumping = false
    }

    // FIRE
    const firePressed = [this.keyX, this.keyF]
      .map((key) => key !== undefined && Phaser.Input.Keyboard.JustDown(key))
      .includes(true) || this.dpadFireJustPressed
    if (firePressed && this.power === 'fire') {
      const facing = this.flipX ? DIRECTION_LEFT : DIRECTION_RIGHT
      this.scene.events.emit('playerFired', body.center.x + facing * body.halfWidth, body.center.y, facing)
    }

    // Update state machine
    this.updateState(onGround, leftHeld || rightHeld)

    // Update animation
    this.updateAnimation()

    // PH3: Invincibility blink countdown
    if (this.isInvincible) {
      this.invincibilityTimer -= delta
      const blinkPhase = Math.floor(this.invincibilityTimer / INVINCIBILITY_BLINK_CYCLE) % BLINK_PHASE_MODULO
      this.setAlpha(blinkPhase === 0 ? FULL_ALPHA : INVINCIBILITY_ALPHA_DIM)
      if (this.invincibilityTimer <= 0) {
        this.isInvincible = false
        this.invincibilityTimer = 0
        this.setAlpha(FULL_ALPHA)
      }
    }

    if (this.starTimer > 0) {
      this.starTimer -= delta
    }
    this.updateTint()

    // Store ground state for next frame
    this.wasOnGround = onGround
  }

  // Touch run: same d-pad direction held for TOUCH_RUN_DELAY_MS
  private isTouchRunActive(delta: number): boolean {
    const direction = (this.dpadRightPressed ? 1 : 0) - (this.dpadLeftPressed ? 1 : 0)
    if (direction === 0 || direction !== this.touchHoldDirection) {
      this.touchHoldDirection = direction
      this.touchHoldTimer = 0
      return false
    }
    this.touchHoldTimer += delta
    return this.touchHoldTimer >= TOUCH_RUN_DELAY_MS
  }

  // Move the current speed towards the target speed instead of snapping to it
  private updateHorizontalVelocity(
    direction: number,
    runHeld: boolean,
    onGround: boolean,
    delta: number
  ): void {
    const vx = (this.body as Phaser.Physics.Arcade.Body).velocity.x
    // A run can only start on the ground, but is kept through a jump
    const canRun = runHeld && (onGround || Math.abs(vx) > PLAYER_MOVE_SPEED)
    const target = direction * (canRun ? PLAYER_RUN_SPEED : PLAYER_MOVE_SPEED)

    let rate = PLAYER_ACCEL
    let iceFactor = ICE_ACCEL_FACTOR
    if (direction === 0) {
      rate = PLAYER_DECEL
      iceFactor = ICE_DECEL_FACTOR
    } else if (vx * direction < 0) {
      rate = PLAYER_TURN_DECEL
      iceFactor = ICE_TURN_FACTOR
    }
    if (!onGround) {
      rate *= PLAYER_AIR_CONTROL
    } else if (this.onIce) {
      rate *= iceFactor
    }

    const step = rate * Math.min(delta, PLAYER_MAX_ACCEL_STEP_MS) / 1000
    const diff = target - vx
    this.setVelocityX(Math.abs(diff) <= step ? target : vx + Math.sign(diff) * step)
  }

  private updateState(onGround: boolean, isMoving: boolean): void {
    const body = this.body as Phaser.Physics.Arcade.Body

    if (this.currentState === 'dying') {
      return
    }

    if (onGround) {
      if (isMoving) {
        this.currentState = 'walking'
      } else {
        this.currentState = 'idle'
      }
    } else {
      if (body.velocity.y < 0) {
        this.currentState = 'jumping'
      } else {
        this.currentState = 'falling'
      }
    }
  }

  private updateAnimation(): void {
    // Legs move faster when running
    const speed = Math.abs((this.body as Phaser.Physics.Arcade.Body).velocity.x)
    this.anims.timeScale = this.currentState === 'walking'
      ? Math.max(1, speed / PLAYER_MOVE_SPEED)
      : 1

    switch (this.currentState) {
      case 'idle':
        this.play('mario_idle', true)
        break
      case 'walking':
        this.play('mario_walk', true)
        break
      case 'jumping':
      case 'falling':
        this.play('mario_jump', true)
        break
      case 'dying':
        this.play('mario_die', true)
        break
    }
  }

  die(): void {
    if (this.isDying) {
      return
    }
    this.isDying = true
    this.currentState = 'dying'
    this.play('mario_die', true)
    this.setVelocityX(0)
    this.setVelocityY(PLAYER_JUMP_VELOCITY)

    const body = this.body as Phaser.Physics.Arcade.Body
    body.setCollideWorldBounds(false)
    body.checkCollision.none = true

    // Emit death event for GameScene to handle
    this.scene.events.emit('playerDied')
  }

  // STOMP BOUNCE: called from GameScene on enemy stomp
  applyStompBounce(velocity: number = STOMP_BOUNCE_VELOCITY): void {
    this.setVelocityY(velocity)
    this.isJumping = true
  }

  // PH3/PH4: Take damage from enemy — returns true if life should be lost
  takeDamage(): boolean {
    // Tech contract 4.9 guard order:
    // 1. if invincible → return false
    if (this.isInvincible) {
      return false
    }

    if (this.isStarActive()) {
      return false
    }

    // 2. if dying → return false
    if (this.isDying) {
      return false
    }

    // 3. fire → big → small, no life loss
    if (this.power !== 'small') {
      this.setPower(this.power === 'fire' ? 'big' : 'small')
      this.activateSpawnProtection()
      return false
    }

    // 4. else → existing PH3 death flow
    this.scene.events.emit('playerDamaged')
    return true
  }

  getIsInvincible(): boolean {
    return this.isInvincible
  }

  getPower(): PlayerPower {
    return this.power
  }

  // Change power, keeping the feet where they are
  setPower(power: PlayerPower): void {
    const heightBefore = this.scaleY * PLAYER_FRAME_H
    this.power = power
    this.applySize()
    this.y -= (this.scaleY * PLAYER_FRAME_H - heightBefore) * CENTER_ORIGIN
    this.updateTint()
  }

  // Mushroom: only small players grow; fire power is not downgraded
  growBig(): void {
    if (this.power !== 'small') {
      return
    }
    this.setPower('big')
    this.activateSpawnProtection()
  }

  startStar(): void {
    this.starTimer = STAR_DURATION_MS
  }

  isStarActive(): boolean {
    return this.starTimer > 0
  }

  private updateTint(): void {
    if (this.isStarActive()) {
      // Colours change slower when the star is about to end
      const cycle = this.starTimer < STAR_ENDING_MS ? STAR_TINT_CYCLE_MS * 3 : STAR_TINT_CYCLE_MS
      this.setTint(STAR_TINTS[Math.floor(this.starTimer / cycle) % STAR_TINTS.length])
    } else if (this.power === 'fire') {
      this.setTint(FIRE_TINT)
    } else {
      this.clearTint()
    }
  }

  // Architecture Decision 11 / tech contract 5.3:
  // Activate invincibility frames after spawn or power change
  activateSpawnProtection(): void {
    this.isInvincible = true
    this.invincibilityTimer = INVINCIBILITY_MS
  }

  // Reset player for level restart — tech contract 4.12
  resetPlayer(x: number, y: number): void {
    this.setPosition(x, y)
    this.setVelocity(0, 0)
    this.isDying = false
    this.currentState = 'idle'
    this.isJumping = false
    this.coyoteTimer = 0
    this.jumpBuffered = false
    this.jumpBufferTimer = 0
    this.wasOnGround = false
    this.jumpKeyHeld = false
    this.touchHoldTimer = 0
    this.touchHoldDirection = 0
    this.setFlipX(false)
    // Tech contract 4.12: explicit invincibility state reset
    this.isInvincible = false
    this.invincibilityTimer = 0
    this.setAlpha(FULL_ALPHA)
    this.play('mario_idle', true)

    // Force small state on respawn
    this.power = 'small'
    this.starTimer = 0
    this.applySize()
    this.updateTint()

    const body = this.body as Phaser.Physics.Arcade.Body
    body.checkCollision.none = false
    body.setCollideWorldBounds(false)
  }
}
