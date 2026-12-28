// src/objects/ui.ts
// Shared by all scenes: camera, texts and full-screen pictures

import Phaser from 'phaser'
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  RENDER_SCALE,
  CENTER_ORIGIN,
  FONT_FAMILY,
  UI_TEXT_COLOR,
  UI_OUTLINE_COLOR,
  UI_OUTLINE_SHARE
} from '../data/gameConfig'

// The canvas is larger than the game world: every scene works in game units and is drawn enlarged
export function setupCamera(scene: Phaser.Scene): Phaser.Cameras.Scene2D.Camera {
  return scene.cameras.main.setOrigin(0).setZoom(RENDER_SCALE)
}

export function addText(
  scene: Phaser.Scene, x: number, y: number, text: string, size: number, color: string = UI_TEXT_COLOR
): Phaser.GameObjects.Text {
  return scene.add.text(x, y, text, {
    fontFamily: FONT_FAMILY, fontSize: size + 'px', fontStyle: 'bold', color, align: 'center',
    stroke: UI_OUTLINE_COLOR, strokeThickness: Math.max(3, size * UI_OUTLINE_SHARE), resolution: RENDER_SCALE
  }).setOrigin(CENTER_ORIGIN)
}

// Fills the screen. shade: how much darker the picture gets
export function addPicture(scene: Phaser.Scene, key: string, shade: number = 0): void {
  const picture = scene.add.image(GAME_WIDTH * CENTER_ORIGIN, GAME_HEIGHT * CENTER_ORIGIN, key)
  picture.setScale(Math.max(GAME_WIDTH / picture.width, GAME_HEIGHT / picture.height))
  if (shade > 0) {
    scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1a1a2e, shade).setOrigin(0)
  }
}
