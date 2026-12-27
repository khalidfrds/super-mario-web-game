import Phaser from 'phaser'
import { BootScene } from './boot'
import { ChaptersScene } from './chapters'
import { GameScene } from './game'
import { MenuScene } from './menu'
import { ShopScene } from './shop'
import { measure } from './view'

const { w, h, ratio } = measure()

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#0d0a2c',
  width: Math.round(w * ratio),
  height: Math.round(h * ratio),
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  audio: { noAudio: true },
  scene: [BootScene, MenuScene, ChaptersScene, ShopScene, GameScene]
})

// Only for tests: npm run dev, or a build with VITE_TEST=1
if (import.meta.env.DEV || import.meta.env.VITE_TEST) { Object.assign(window, { game }) }
