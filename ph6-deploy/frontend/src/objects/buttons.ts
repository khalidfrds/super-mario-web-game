// src/objects/buttons.ts
// Shared menu buttons

import Phaser from 'phaser'
import {
  UI_BG_COLOR,
  UI_TEXT_COLOR,
  UI_ACCENT_COLOR,
  MENU_BUTTON_FONT_SIZE,
  MENU_BUTTON_PADDING_X,
  MENU_BUTTON_PADDING_Y,
  MENU_BUTTON_RADIUS,
  MENU_BUTTON_DEPTH,
  SCENE_INFO_FONT_SIZE,
  CENTER_ORIGIN,
  FULL_ALPHA
} from '../data/gameConfig'

// Gold button for the main action
export function addPrimaryButton(
  scene: Phaser.Scene, x: number, y: number, label: string, onPress: () => void
): void {
  const text = scene.add.text(x, y, label, {
    fontSize: MENU_BUTTON_FONT_SIZE + 'px', color: UI_BG_COLOR, fontStyle: 'bold'
  }).setOrigin(CENTER_ORIGIN).setDepth(MENU_BUTTON_DEPTH)
  const width = text.width + MENU_BUTTON_PADDING_X * 2
  const height = text.height + MENU_BUTTON_PADDING_Y * 2

  scene.add.graphics()
    .fillStyle(Phaser.Display.Color.HexStringToColor(UI_ACCENT_COLOR).color, FULL_ALPHA)
    .fillRoundedRect(x - width / 2, y - height / 2, width, height, MENU_BUTTON_RADIUS)
  scene.add.zone(x, y, width, height)
    .setInteractive({ useHandCursor: true })
    .on('pointerdown', onPress)
}

// Plain text button
export function addTextButton(
  scene: Phaser.Scene, x: number, y: number, label: string, onPress: () => void
): Phaser.GameObjects.Text {
  const text = scene.add.text(x, y, label, {
    fontSize: SCENE_INFO_FONT_SIZE + 'px', color: UI_TEXT_COLOR, fontStyle: 'bold'
  }).setOrigin(CENTER_ORIGIN).setPadding(12, 8).setInteractive({ useHandCursor: true })
  text.on('pointerover', () => { text.setColor(UI_ACCENT_COLOR) })
  text.on('pointerout', () => { text.setColor(UI_TEXT_COLOR) })
  text.on('pointerdown', onPress)
  return text
}
