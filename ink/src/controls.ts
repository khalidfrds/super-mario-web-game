import type Phaser from 'phaser'
import { REST, type Input } from './fight'
import { INK, YELLOW, type ViewScene } from './view'

type Key = 'hit' | 'jump' | 'dodge' | 'super'
const KEYS: Record<string, Key> = {
  KeyJ: 'hit', KeyX: 'hit', Enter: 'hit', Space: 'jump', ArrowUp: 'jump', KeyW: 'jump',
  KeyK: 'dodge', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyC: 'dodge', KeyL: 'super', KeyV: 'super'
}
const LOOK: Record<Key, { color: number; name: string; r: number }> = {
  hit: { color: 0xff4b3a, name: 'УДАР', r: 47 }, jump: { color: 0x37b7ff, name: 'ПРЫЖОК', r: 37 },
  dodge: { color: 0x3ddc84, name: 'РЫВОК', r: 37 }, super: { color: YELLOW, name: 'СУПЕР', r: 36 }
}
export const isTouch = (): boolean => window.matchMedia('(pointer: coarse)').matches

/** A floating stick for the left thumb, buttons for the right one, and the keyboard */
export class Controls {
  private readonly pressed: Record<Key, boolean> = { hit: false, jump: false, dodge: false, super: false }
  private readonly held = new Set<string>()
  private readonly pads: { key: Key; box: Phaser.GameObjects.Container; x: number; y: number }[] = []
  private readonly stick: Phaser.GameObjects.Container
  private readonly knob: Phaser.GameObjects.Arc
  private thumb: { id: number; x: number; y: number } | null = null
  private home = { x: 0, y: 0 }
  private pull = 0
  private touch = isTouch()
  private on = false

  constructor(private readonly scene: ViewScene, private readonly layer: Phaser.GameObjects.Container) {
    this.knob = scene.add.circle(0, 0, 25, 0xffffff, 0.85).setStrokeStyle(4, INK)
    const arrows = scene.add.graphics().fillStyle(INK, 0.55).fillTriangle(-44, 0, -32, -9, -32, 9).fillTriangle(44, 0, 32, -9, 32, 9)
    this.stick = scene.add.container(0, 0, [scene.add.circle(0, 0, 54, 0xffffff, 0.3).setStrokeStyle(4, INK, 0.6), arrows, this.knob])
    layer.add(this.stick)
    for (const key of ['hit', 'jump', 'dodge', 'super'] as const) {
      const { color, name, r } = LOOK[key]
      const text = scene.label(name, key === 'hit' ? 17 : 10.5)
      const box = scene.add.container(0, 0, [scene.add.circle(3, 4, r, INK, 0.35), scene.add.circle(0, 0, r, color, 0.74).setStrokeStyle(4, INK, 0.85), text])
      layer.add(box)
      this.pads.push({ key, box, x: 0, y: 0 })
    }
    const down = (event: KeyboardEvent): void => {
      if (event.repeat) { return }
      this.held.add(event.code)
      const key = KEYS[event.code]
      if (key && this.on) { this.pressed[key] = true }
      if (['Space', 'ArrowUp', 'ArrowDown'].includes(event.code)) { event.preventDefault() }
    }
    const up = (event: KeyboardEvent): void => { this.held.delete(event.code) }
    const blur = (): void => { this.held.clear(); this.release() }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    scene.events.once('shutdown', () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    })
    scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => { this.tap(p) })
    scene.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (this.thumb?.id === p.id) { this.drag(p) } })
    scene.input.on('pointerup', (p: Phaser.Input.Pointer) => { if (this.thumb?.id === p.id) { this.release() } })
    scene.input.on('pointerupoutside', (p: Phaser.Input.Pointer) => { if (this.thumb?.id === p.id) { this.release() } })
  }

  layout(): void {
    const { w, h, portrait } = this.scene.view
    const s = portrait ? 1.5 : 1
    const low = portrait ? h * 0.88 : h
    const spots: Record<Key, [number, number]> = { hit: [68, 66], jump: [160, 48], dodge: [54, 160], super: [148, 138] }
    for (const pad of this.pads) {
      pad.x = w - spots[pad.key][0] * s
      pad.y = low - spots[pad.key][1] * s
      pad.box.setPosition(pad.x, pad.y).setScale(s)
    }
    this.home = { x: 86 * s, y: low - 80 * s }
    this.stick.setPosition(this.home.x, this.home.y).setScale(s)
    this.show()
  }

  enable(on: boolean): void {
    this.on = on
    if (!on) { this.release(); for (const key of Object.keys(this.pressed) as Key[]) { this.pressed[key] = false } }
    this.show()
  }

  private show(): void { this.layer.setVisible(this.on && this.touch) }

  private point(p: Phaser.Input.Pointer): { x: number; y: number } {
    const { ratio } = this.scene.view
    return { x: p.x / ratio, y: p.y / ratio }
  }

  private tap(p: Phaser.Input.Pointer): void {
    if (!this.on) { return }
    if (p.wasTouch && !this.touch) { this.touch = true; this.show() }
    if (!p.wasTouch && !this.touch) { this.pressed.hit = true; return }
    const { x, y } = this.point(p)
    const { w, portrait } = this.scene.view
    if (x < w * 0.45) {
      this.thumb = { id: p.id, x, y }
      this.stick.setPosition(x, y)
      return
    }
    // The nearest button counts, so a thumb need not aim
    const near = this.pads.filter((pad) => pad.box.visible).map((pad) => ({ pad, far: Math.hypot(pad.x - x, pad.y - y) })).sort((a, b) => a.far - b.far)[0]
    if (near && near.far < (portrait ? 130 : 92)) {
      this.pressed[near.pad.key] = true
      const s = portrait ? 1.5 : 1
      this.scene.tweens.add({ targets: near.pad.box, scale: { from: s * 0.86, to: s }, duration: 110 })
    }
  }

  private drag(p: Phaser.Input.Pointer): void {
    if (!this.thumb) { return }
    const far = 38 * (this.scene.view.portrait ? 1.5 : 1)
    const { x } = this.point(p)
    // The base follows a thumb that slides away, so turning back is instant
    if (Math.abs(x - this.thumb.x) > far * 1.3) { this.thumb.x = x - Math.sign(x - this.thumb.x) * far * 1.3 }
    const pull = Math.max(-1, Math.min(1, (x - this.thumb.x) / far))
    this.pull = Math.abs(pull) < 0.25 ? 0 : pull
    this.stick.x = this.thumb.x
    this.knob.x = pull * 30
  }

  private release(): void {
    this.thumb = null
    this.pull = 0
    this.knob.x = 0
    this.stick.setPosition(this.home.x, this.home.y)
  }

  /** The super button is there only when there is enough ink */
  setSuper(ready: boolean, time: number): void {
    const pad = this.pads[3]
    pad.box.setVisible(ready)
    pad.box.angle = Math.sin(time * 12) * 5
  }

  /** The state for one frame; presses are given out once */
  take(): Input {
    if (!this.on) { return REST }
    const left = this.held.has('ArrowLeft') || this.held.has('KeyA')
    const right = this.held.has('ArrowRight') || this.held.has('KeyD')
    const move = left === right ? (this.pull === 0 ? 0 : Math.sign(this.pull) * Math.min(1, Math.abs(this.pull) * 1.35)) : left ? -1 : 1
    const input = { move, ...this.pressed }
    for (const key of Object.keys(this.pressed) as Key[]) { this.pressed[key] = false }
    return input
  }
}
