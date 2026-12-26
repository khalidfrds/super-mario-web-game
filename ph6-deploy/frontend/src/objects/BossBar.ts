// src/objects/BossBar.ts
// Boss name and health bar, fixed to the top of the screen

import Phaser from 'phaser'
import {
  GAME_WIDTH,
  HUD_DEPTH,
  HUD_FONT_SIZE,
  UI_TEXT_COLOR,
  CENTER_ORIGIN,
  BOSS_NAME,
  BOSS_HP,
  BOSS_BAR_W,
  BOSS_BAR_H,
  BOSS_BAR_Y,
  BOSS_BAR_BG,
  BOSS_BAR_FILL
} from '../data/gameConfig'

export class BossBar {
  private readonly parts: Phaser.GameObjects.Container
  private readonly fill: Phaser.GameObjects.Rectangle

  constructor(scene: Phaser.Scene) {
    const label = scene.add.text(0, -BOSS_BAR_H, BOSS_NAME, {
      fontSize: HUD_FONT_SIZE + 'px', color: UI_TEXT_COLOR, fontStyle: 'bold'
    }).setOrigin(CENTER_ORIGIN, 1)
    const back = scene.add.rectangle(0, 0, BOSS_BAR_W + 4, BOSS_BAR_H + 4, BOSS_BAR_BG)
    this.fill = scene.add.rectangle(-BOSS_BAR_W / 2, 0, BOSS_BAR_W, BOSS_BAR_H, BOSS_BAR_FILL)
      .setOrigin(0, CENTER_ORIGIN)
    this.parts = scene.add.container(GAME_WIDTH / 2, BOSS_BAR_Y, [label, back, this.fill])
      .setScrollFactor(0)
      .setDepth(HUD_DEPTH)
      .setVisible(false)
  }

  update(visible: boolean, hp: number): void {
    this.parts.setVisible(visible)
    this.fill.width = BOSS_BAR_W * hp / BOSS_HP
  }

  destroy(): void {
    this.parts.destroy()
  }
}
