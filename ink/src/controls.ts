import type Phaser from 'phaser'
import { REST, type Action, type Input } from './fight'
import { buzz, save, store } from './save'
import { INK, YELLOW, type ViewScene } from './view'

type Key = 'hit' | 'lift' | 'jump' | 'dodge' | 'super'
type Pad = Exclude<Key, 'lift'>
const KEYS: Record<string, Key> = {
  KeyJ: 'hit', KeyX: 'hit', Enter: 'hit', Space: 'jump', ArrowUp: 'jump', KeyW: 'jump',
  KeyK: 'dodge', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyC: 'dodge', KeyL: 'super', KeyV: 'super', KeyI: 'lift', KeyU: 'lift'
}
const NAMES: Record<Action, string> = { hit: 'УДАР', take: 'ВЗЯТЬ', throw: 'КИДАЙ', draw: 'РИСУЙ' }
const LOOK: Record<Pad, { color: number; name: string; r: number }> = {
  hit: { color: 0xff4b3a, name: 'УДАР', r: 47 }, jump: { color: 0x37b7ff, name: 'ПРЫЖОК', r: 37 },
  dodge: { color: 0x3ddc84, name: 'РЫВОК', r: 37 }, super: { color: YELLOW, name: 'СУПЕР', r: 36 }
}
export const isTouch = (): boolean => window.matchMedia('(pointer: coarse)').matches

/** A floating stick for the left thumb, buttons for the right one, and the keyboard */
export class Controls {
  private readonly pressed: Record<Key, boolean> = { hit: false, lift: false, jump: false, dodge: false, super: false }
  private readonly held = new Set<string>()
  private readonly pads: { key: Pad; box: Phaser.GameObjects.Container; text: Phaser.GameObjects.Text; x: number; y: number }[] = []
  private readonly stick: Phaser.GameObjects.Container
  private readonly knob: Phaser.GameObjects.Arc
  private thumb: { id: number; x: number; y: number; at: number; fromX: number; used: boolean } | null = null
  /** The finger that holds the strike button */
  private fist = -1
  private up = false
  private action: Action = 'hit'
  /** The buttons are being moved about */
  private editing = false
  private grip: { id: number; pad: number; dx: number; dy: number } | null = null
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
      const box = scene.add.container(0, 0, [scene.add.circle(3, 4, r, INK, 0.35), scene.add.circle(0, 0, r, color).setStrokeStyle(4, INK), text])
      layer.add(box)
      this.pads.push({ key, box, text, x: 0, y: 0 })
    }
    const down = (event: KeyboardEvent): void => {
      if (event.repeat) { return }
      this.held.add(event.code)
      const key = KEYS[event.code]
      if (key && this.on) { this.pressed[key] = true }
      if (['Space', 'ArrowUp', 'ArrowDown'].includes(event.code)) { event.preventDefault() }
    }
    const up = (event: KeyboardEvent): void => { this.held.delete(event.code) }
    const blur = (): void => { this.held.clear(); this.fist = -1; this.release() }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    scene.events.once('shutdown', () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    })
    scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => { this.tap(p) })
    scene.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (this.thumb?.id === p.id) { this.drag(p) } else if (this.grip?.id === p.id) { this.shift(p) } })
    scene.input.on('pointerup', (p: Phaser.Input.Pointer) => { this.lifted(p) })
    scene.input.on('pointerupoutside', (p: Phaser.Input.Pointer) => { this.lifted(p) })
  }

  layout(): void {
    const { w, h, portrait } = this.scene.view
    const s = portrait ? 1.5 : 1
    const low = portrait ? h * 0.88 : h
    const spots: Record<Pad, [number, number]> = { hit: [68, 66], jump: [160, 48], dodge: [54, 160], super: [148, 138] }
    for (const pad of this.pads) {
      const [dx, dy] = save.pads[portrait ? 'tall' : 'wide'][pad.key] ?? [0, 0]
      const edge = LOOK[pad.key].r * s * save.pads.size + 4
      pad.x = Math.max(edge, Math.min(w - edge, w - spots[pad.key][0] * s + dx))
      pad.y = Math.max(edge, Math.min(h - edge, low - spots[pad.key][1] * s + dy))
      pad.box.setPosition(pad.x, pad.y).setScale(s * save.pads.size).setAlpha(save.pads.alpha)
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

  private show(): void { this.layer.setVisible((this.on && this.touch) || this.editing) }

  /** Every button can be dragged to where the thumb is */
  edit(on: boolean): void {
    this.editing = on
    this.grip = null
    this.stick.setVisible(!on)
    if (on) { for (const pad of this.pads) { pad.box.setVisible(true).setAngle(0) } } else { store() }
    this.show()
  }

  private shift(p: Phaser.Input.Pointer): void {
    if (!this.grip) { return }
    const { x, y } = this.point(p)
    const pad = this.pads[this.grip.pad]
    const kind = save.pads[this.scene.view.portrait ? 'tall' : 'wide']
    const [dx, dy] = kind[pad.key] ?? [0, 0]
    // The buttons keep out of the row with the settings
    const goal = { x: x - this.grip.dx, y: Math.max(this.scene.view.h * 0.3, y - this.grip.dy) }
    kind[pad.key] = [Math.round(dx + goal.x - pad.x), Math.round(dy + goal.y - pad.y)]
    this.layout()
  }

  private lifted(p: Phaser.Input.Pointer): void {
    if (this.fist === p.id) { this.fist = -1 }
    if (this.grip?.id === p.id) { this.grip = null }
    if (this.thumb?.id === p.id) { this.release() }
  }

  private point(p: Phaser.Input.Pointer): { x: number; y: number } {
    const { ratio } = this.scene.view
    return { x: p.x / ratio, y: p.y / ratio }
  }

  private tap(p: Phaser.Input.Pointer): void {
    if (this.editing) {
      const { x, y } = this.point(p)
      const pad = this.pads.findIndex((one) => Math.hypot(one.x - x, one.y - y) < LOOK[one.key].r * one.box.scale + 8)
      if (pad >= 0) { this.grip = { id: p.id, pad, dx: x - this.pads[pad].x, dy: y - this.pads[pad].y } }
      return
    }
    if (!this.on) { return }
    if (p.wasTouch && !this.touch) { this.touch = true; this.show() }
    if (!p.wasTouch && !this.touch) { this.pressed.hit = true; this.fist = p.id; return }
    const { x, y } = this.point(p)
    const { w, portrait } = this.scene.view
    // The nearest button counts, so a thumb need not aim
    const near = this.pads.filter((pad) => pad.box.visible).map((pad) => ({ pad, far: Math.hypot(pad.x - x, pad.y - y) / pad.box.scale })).sort((a, b) => a.far - b.far)[0]
    if (x < w * 0.45 && !this.thumb && (!near || near.far > LOOK[near.pad.key].r + 6)) {
      this.thumb = { id: p.id, x, y, at: p.downTime, fromX: x, used: false }
      this.stick.setPosition(x, y)
      return
    }
    if (near && near.far < 90) {
      const { key } = near.pad
      if (key === 'hit') { this.fist = p.id }
      this.pressed[key === 'hit' && this.up && this.action === 'hit' ? 'lift' : key] = true
      buzz(8)
      const s = (portrait ? 1.5 : 1) * save.pads.size
      this.scene.tweens.add({ targets: near.pad.box, scale: { from: s * 0.86, to: s }, duration: 110 })
    }
  }

  private drag(p: Phaser.Input.Pointer): void {
    if (!this.thumb) { return }
    const far = 38 * (this.scene.view.portrait ? 1.5 : 1)
    const { x, y } = this.point(p)
    // A quick swipe right after the touch is a dodge
    if (!this.thumb.used && p.moveTime - this.thumb.at < 200 && Math.abs(x - this.thumb.fromX) > far * 1.5) { this.thumb.used = true; this.pressed.dodge = true }
    this.up = this.thumb.y - y > far * 0.6 && this.thumb.y - y > Math.abs(x - this.thumb.x) * 0.8
    if (y > this.thumb.y) { this.thumb.y = y } else if (this.thumb.y - y > far * 1.3) { this.thumb.y = y + far * 1.3 }
    // The base follows a thumb that slides away, so turning back is instant
    if (Math.abs(x - this.thumb.x) > far * 1.3) { this.thumb.x = x - Math.sign(x - this.thumb.x) * far * 1.3 }
    const pull = Math.max(-1, Math.min(1, (x - this.thumb.x) / far))
    this.pull = Math.abs(pull) < 0.25 ? 0 : pull
    this.stick.setPosition(this.thumb.x, this.thumb.y)
    this.knob.setPosition(pull * 30, this.up ? -30 : 0)
  }

  private release(): void {
    this.thumb = null
    this.pull = 0
    this.up = false
    this.knob.setPosition(0, 0)
    this.stick.setPosition(this.home.x, this.home.y)
  }

  /** The super button is there only when there is enough ink */
  setSuper(ready: boolean, time: number): void {
    const pad = this.pads[3]
    pad.box.setVisible(ready)
    pad.box.angle = Math.sin(time * 12) * 5
  }

  /** The strike button says what it is going to do */
  setAction(action: Action): void {
    if (this.action === action) { return }
    this.action = action
    this.pads[0].text.setText(NAMES[action]).setFontSize(action === 'hit' ? 17 : 14)
    if (action !== 'hit') { this.scene.tweens.add({ targets: this.pads[0].text, scale: { from: 1.5, to: 1 }, duration: 180 }) }
  }

  /** The state for one frame; presses are given out once */
  take(): Input {
    if (!this.on) { return REST }
    const left = this.held.has('ArrowLeft') || this.held.has('KeyA')
    const right = this.held.has('ArrowRight') || this.held.has('KeyD')
    const move = left === right ? (this.pull === 0 ? 0 : Math.sign(this.pull) * Math.min(1, Math.abs(this.pull) * 1.35)) : left ? -1 : 1
    const hold = this.fist >= 0 || ['KeyJ', 'KeyX', 'Enter'].some((code) => this.held.has(code))
    const input = { move, hold, ...this.pressed }
    for (const key of Object.keys(this.pressed) as Key[]) { this.pressed[key] = false }
    return input
  }
}
