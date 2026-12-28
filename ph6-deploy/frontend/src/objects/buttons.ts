// src/objects/buttons.ts
// Shared menu buttons

import Phaser from 'phaser'
import { addText } from './ui'
import {
  UI_OUTLINE_COLOR,
  UI_TEXT_COLOR,
  UI_ACCENT_COLOR,
  MENU_BUTTON_FONT_SIZE,
  MENU_BUTTON_PADDING_X,
  MENU_BUTTON_PADDING_Y,
  MENU_BUTTON_RADIUS,
  MENU_BUTTON_DEPTH,
  SCENE_INFO_FONT_SIZE,
  FULL_ALPHA
} from '../data/gameConfig'

const BUTTON_EDGE_COLOR = 0x5a3512

// Gold button for the main action
export function addPrimaryButton(
  scene: Phaser.Scene, x: number, y: number, label: string, onPress: () => void
): void {
  const text = addText(scene, x, y, label, MENU_BUTTON_FONT_SIZE, UI_OUTLINE_COLOR).setStroke(UI_OUTLINE_COLOR, 0).setDepth(MENU_BUTTON_DEPTH)
  const width = text.width + MENU_BUTTON_PADDING_X * 2
  const height = text.height + MENU_BUTTON_PADDING_Y * 2

  scene.add.graphics()
    .fillStyle(BUTTON_EDGE_COLOR, FULL_ALPHA)
    .fillRoundedRect(x - width / 2 - 3, y - height / 2 - 3, width + 6, height + 10, MENU_BUTTON_RADIUS + 3)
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
  const text = addText(scene, x, y, label, SCENE_INFO_FONT_SIZE).setPadding(12, 8).setInteractive({ useHandCursor: true })
  text.on('pointerover', () => { text.setColor(UI_ACCENT_COLOR) })
  text.on('pointerout', () => { text.setColor(UI_TEXT_COLOR) })
  text.on('pointerdown', onPress)
  return text
}
