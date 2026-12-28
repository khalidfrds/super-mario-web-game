// src/objects/VirtualDpad.ts
// Virtual D-pad for mobile controls — multitouch fix

import Phaser from 'phaser'
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  RENDER_SCALE,
  VIRTUAL_BTN_SIZE,
  VIRTUAL_BTN_MARGIN,
  UI_INSET_X,
  VIRTUAL_BTN_MARGIN_BOTTOM,
  VIRTUAL_BTN_ALPHA,
  VIRTUAL_BTN_DEPTH,
  VIRTUAL_BTN_GAP,
  VIRTUAL_BTN_HALF,
  DPAD_ARROW_COLOR,
  DPAD_JUMP_COLOR,
  DPAD_FIRE_COLOR,
  DPAD_LABEL_FONT_SIZE,
  CENTER_ORIGIN,
  DPAD_LABEL_DEPTH
} from '../data/gameConfig'

export class VirtualDpad {
  public leftPressed: boolean = false
  public rightPressed: boolean = false
  public jumpPressed: boolean = false

  public firePressed: boolean = false

  private isShown: boolean = false
  private isFireShown: boolean = false
  private fireBtn!: Phaser.GameObjects.Rectangle
  private fireLabel!: Phaser.GameObjects.Text
  private fireBounds!: Phaser.Geom.Rectangle

  private leftBtn!: Phaser.GameObjects.Rectangle
  private rightBtn!: Phaser.GameObjects.Rectangle
  private jumpBtn!: Phaser.GameObjects.Rectangle
  private leftLabel!: Phaser.GameObjects.Text
  private rightLabel!: Phaser.GameObjects.Text
  private jumpLabel!: Phaser.GameObjects.Text

  private leftBounds!: Phaser.Geom.Rectangle
  private rightBounds!: Phaser.Geom.Rectangle
  private jumpBounds!: Phaser.Geom.Rectangle

  private scene: Phaser.Scene

  // Hidden on desktop until the first real touch (covers touch laptops and iPads)
  constructor(scene: Phaser.Scene, visible: boolean) {
    this.scene = scene

    // Enable up to 4 simultaneous touch points
    scene.input.addPointer(3)

    const bottom = GAME_HEIGHT - VIRTUAL_BTN_MARGIN_BOTTOM

    // LEFT button
    const leftX = UI_INSET_X + VIRTUAL_BTN_MARGIN + VIRTUAL_BTN_HALF
    const leftY = bottom - VIRTUAL_BTN_HALF
    this.leftBtn = scene.add
      .rectangle(leftX, leftY, VIRTUAL_BTN_SIZE, VIRTUAL_BTN_SIZE, DPAD_ARROW_COLOR, VIRTUAL_BTN_ALPHA)
      .setScrollFactor(0)
      .setDepth(VIRTUAL_BTN_DEPTH)

    this.leftLabel = scene.add
      .text(leftX, leftY, '\u25C0', { fontSize: DPAD_LABEL_FONT_SIZE + 'px', color: '#000000', resolution: RENDER_SCALE })
      .setOrigin(CENTER_ORIGIN)
      .setScrollFactor(0)
      .setDepth(DPAD_LABEL_DEPTH)

    this.leftBounds = new Phaser.Geom.Rectangle(
      leftX - VIRTUAL_BTN_HALF, leftY - VIRTUAL_BTN_HALF,
      VIRTUAL_BTN_SIZE, VIRTUAL_BTN_SIZE
    )

    // RIGHT button
    const rightX = UI_INSET_X + VIRTUAL_BTN_MARGIN + VIRTUAL_BTN_SIZE + VIRTUAL_BTN_GAP + VIRTUAL_BTN_HALF
    const rightY = bottom - VIRTUAL_BTN_HALF
    this.rightBtn = scene.add
      .rectangle(rightX, rightY, VIRTUAL_BTN_SIZE, VIRTUAL_BTN_SIZE, DPAD_ARROW_COLOR, VIRTUAL_BTN_ALPHA)
      .setScrollFactor(0)
      .setDepth(VIRTUAL_BTN_DEPTH)

    this.rightLabel = scene.add
      .text(rightX, rightY, '\u25B6', { fontSize: DPAD_LABEL_FONT_SIZE + 'px', color: '#000000', resolution: RENDER_SCALE })
      .setOrigin(CENTER_ORIGIN)
      .setScrollFactor(0)
      .setDepth(DPAD_LABEL_DEPTH)

    this.rightBounds = new Phaser.Geom.Rectangle(
      rightX - VIRTUAL_BTN_HALF, rightY - VIRTUAL_BTN_HALF,
      VIRTUAL_BTN_SIZE, VIRTUAL_BTN_SIZE
    )

    // JUMP button
    const jumpX = GAME_WIDTH - UI_INSET_X - VIRTUAL_BTN_MARGIN - VIRTUAL_BTN_HALF
    const jumpY = bottom - VIRTUAL_BTN_HALF
    this.jumpBtn = scene.add
      .rectangle(jumpX, jumpY, VIRTUAL_BTN_SIZE, VIRTUAL_BTN_SIZE, DPAD_JUMP_COLOR, VIRTUAL_BTN_ALPHA)
      .setScrollFactor(0)
      .setDepth(VIRTUAL_BTN_DEPTH)

    this.jumpLabel = scene.add
      .text(jumpX, jumpY, '\u25B2', { fontSize: DPAD_LABEL_FONT_SIZE + 'px', color: '#000000', resolution: RENDER_SCALE })
      .setOrigin(CENTER_ORIGIN)
      .setScrollFactor(0)
      .setDepth(DPAD_LABEL_DEPTH)

    this.jumpBounds = new Phaser.Geom.Rectangle(
      jumpX - VIRTUAL_BTN_HALF, jumpY - VIRTUAL_BTN_HALF,
      VIRTUAL_BTN_SIZE, VIRTUAL_BTN_SIZE
    )

    // FIRE button — left of jump, shown only while the player has fire power
    const fireX = jumpX - VIRTUAL_BTN_SIZE - VIRTUAL_BTN_GAP
    this.fireBtn = scene.add
      .rectangle(fireX, jumpY, VIRTUAL_BTN_SIZE, VIRTUAL_BTN_SIZE, DPAD_FIRE_COLOR, VIRTUAL_BTN_ALPHA)
      .setScrollFactor(0)
      .setDepth(VIRTUAL_BTN_DEPTH)
    this.fireLabel = scene.add
      .text(fireX, jumpY, '\u25CF', { fontSize: DPAD_LABEL_FONT_SIZE + 'px', color: '#000000', resolution: RENDER_SCALE })
      .setOrigin(CENTER_ORIGIN)
      .setScrollFactor(0)
      .setDepth(DPAD_LABEL_DEPTH)
    this.fireBounds = new Phaser.Geom.Rectangle(
      fireX - VIRTUAL_BTN_HALF, jumpY - VIRTUAL_BTN_HALF,
      VIRTUAL_BTN_SIZE, VIRTUAL_BTN_SIZE
    )

    this.setVisible(visible)

    // Listen at scene level — handles all touches simultaneously
    scene.input.on('pointerdown', this.updateState, this)
    scene.input.on('pointermove', this.updateState, this)
    scene.input.on('pointerup', this.updateState, this)
  }

  private setVisible(visible: boolean): void {
    const parts = [
      this.leftBtn, this.rightBtn, this.jumpBtn,
      this.leftLabel, this.rightLabel, this.jumpLabel
    ]
    parts.forEach((part) => { part.setVisible(visible) })
    this.isShown = visible
    this.setFireAvailable(this.isFireShown)
  }

  setFireAvailable(available: boolean): void {
    this.isFireShown = available
    this.fireBtn.setVisible(this.isShown && available)
    this.fireLabel.setVisible(this.isShown && available)
  }

  // Release all buttons — pointerup is not delivered while the scene is paused
  release(): void {
    this.firePressed = false
    this.leftPressed = false
    this.rightPressed = false
    this.jumpPressed = false
  }

  private updateState(pointer: Phaser.Input.Pointer): void {
    if (pointer.wasTouch && !this.isShown) {
      this.setVisible(true)
    }

    this.release()

    const manager = this.scene.input
    const pointers = [
      manager.pointer1,
      manager.pointer2,
      manager.pointer3,
      manager.pointer4
    ]

    for (const ptr of pointers) {
      if (!ptr.isDown) continue
      const x = ptr.x / RENDER_SCALE
      const y = ptr.y / RENDER_SCALE
      if (Phaser.Geom.Rectangle.Contains(this.leftBounds, x, y))  this.leftPressed  = true
      if (Phaser.Geom.Rectangle.Contains(this.rightBounds, x, y)) this.rightPressed = true
      if (Phaser.Geom.Rectangle.Contains(this.jumpBounds, x, y))  this.jumpPressed  = true
      if (Phaser.Geom.Rectangle.Contains(this.fireBounds, x, y))  this.firePressed  = true
    }
  }

  destroy(): void {
    this.scene.input.off('pointerdown', this.updateState, this)
    this.scene.input.off('pointermove', this.updateState, this)
    this.scene.input.off('pointerup', this.updateState, this)
    this.fireBtn.destroy()
    this.fireLabel.destroy()
    this.leftBtn.destroy()
    this.rightBtn.destroy()
    this.jumpBtn.destroy()
    this.leftLabel.destroy()
    this.rightLabel.destroy()
    this.jumpLabel.destroy()
  }
}