import Phaser from 'phaser'
import { ENEMY } from './config'
import type { Thing } from './run'

const ROBOT = { scale: 0.335, walk: [0, 1], run: 2, swing: 3, off: 4 }
const DRONE = { scale: 0.27, calm: 0, angry: 1, broken: 2 }
const RIVAL = { scale: 0.4, run: [0, 1], jump: 2, aim: 3 }

/** The picture of one obstacle or enemy. The rules decide what it does, this class only shows it. */
export class ThingView {
  private readonly box: Phaser.GameObjects.Container
  private readonly body: Phaser.GameObjects.Image
  private readonly halo: Phaser.GameObjects.Image | null = null
  private readonly mark: Phaser.GameObjects.Text | null = null
  private readonly ray: { beam: Phaser.GameObjects.Rectangle; glow: Phaser.GameObjects.Rectangle; spot: Phaser.GameObjects.Ellipse } | null = null

  constructor(scene: Phaser.Scene, thing: Thing, mark: Phaser.GameObjects.Text) {
    this.box = scene.add.container(thing.x, thing.y).setDepth(5)
    if (thing.kind === 'vent') {
      mark.destroy()
      this.body = scene.add.image(0, 2, 'vent').setOrigin(0.5, 1).setDisplaySize(68, 48)
      this.box.add(this.body)
      return
    }
    this.halo = scene.add.image(0, -50, 'glow').setDisplaySize(190, 190)
    this.mark = mark.setScrollFactor(1).setVisible(false)
    if (thing.kind === 'drone') {
      const height = ENEMY.droneFlight - 20
      const beam = scene.add.rectangle(0, -height, 7, height, 0xff3b5c).setOrigin(0.5, 0)
      const glow = scene.add.rectangle(0, -height, 26, height, 0xff2040, 0.25).setOrigin(0.5, 0)
      const spot = scene.add.ellipse(0, 2, 48, 11, 0xff3b5c, 0.55)
      this.ray = { beam, glow, spot }
      this.body = scene.add.image(0, 0, 'drone', DRONE.angry).setScale(DRONE.scale)
      this.box.add([glow, beam, spot])
    } else if (thing.kind === 'robot') {
      // The frames are mirrored, so the middle of the body is counted from the right
      this.body = scene.add.image(0, 2, 'robot', 0).setOrigin(0.5, 386 / 392).setScale(ROBOT.scale)
    } else {
      this.body = scene.add.image(0, 2, 'rival', 0).setOrigin(105 / 310, 280 / 292).setScale(RIVAL.scale)
    }
    this.box.add([this.halo, this.body, this.mark])
  }

  update(thing: Thing, distance: number, now: number): void {
    this.box.setPosition(thing.x, thing.y)
    if (thing.kind === 'robot') { this.robot(thing, distance, now) }
    if (thing.kind === 'drone') { this.drone(thing, now) }
    if (thing.kind === 'rival') { this.rival(thing, now) }
  }

  destroy(): void { this.box.destroy() }

  private robot(robot: Thing, distance: number, now: number): void {
    const { body } = this
    const off = robot.mood === 'off'
    const angry = robot.mood === 'alert' || robot.mood === 'attack'
    const pace = robot.mood === 'attack' ? 95 : 260
    const step = Math.abs(Math.sin(now / pace * Math.PI / 2))
    body.setY(off ? 4 : 2 - step * (angry ? 5 : 3)).setFlipX(robot.way > 0 && !off)
    if (off) {
      body.setFrame(ROBOT.off).setAngle(0)
      this.box.setAlpha(0.9)
    } else if (angry) {
      body.setFrame(robot.mood === 'alert' || (distance < ENEMY.swingAt && distance > -60) ? ROBOT.swing : ROBOT.run).setAngle(robot.mood === 'attack' ? -4 : 0)
    } else {
      // Both walking poses are nearly the same: the sway makes the step
      body.setFrame(ROBOT.walk[Math.floor(now / pace) % 2]).setAngle(Math.sin(now / pace * Math.PI / 2) * 2.5)
    }
    this.halo?.setTint(angry ? 0xff3020 : 0x5aa8ff).setAlpha(off ? 0 : angry ? 0.42 : 0.22)
    this.mark?.setPosition(0, -140).setVisible(robot.mood === 'alert')
  }

  private drone(drone: Thing, now: number): void {
    const { body, ray } = this
    const off = drone.mood === 'off'
    const on = drone.beam === 'on'
    const warn = drone.beam === 'warn' && Math.floor(now / 60) % 2 === 0
    const bob = off ? 0 : Math.sin(now / 330) * 5
    body.setPosition(0, bob - drone.lift).setFrame(off ? DRONE.broken : on || warn ? DRONE.angry : DRONE.calm)
      .setAngle(off ? Math.min(16, drone.since * 60) : Math.sin(now / 420) * 4)
    ray?.beam.setVisible(on)
    ray?.glow.setVisible(on || warn).setAlpha(on ? 0.6 + Math.sin(now / 50) * 0.4 : 0.5)
    ray?.spot.setVisible(on || warn)
    this.halo?.setPosition(0, bob - drone.lift).setTint(on || warn ? 0xff3020 : 0x5ac8ff).setAlpha(off ? 0 : 0.3)
  }

  private rival(rival: Thing, now: number): void {
    const { body } = this
    const off = rival.mood === 'off'
    const gone = rival.mood === 'gone' && rival.since > 0.25
    body.setY(2 - rival.lift).setAngle(0)
    if (off) {
      // Vanishes in a puff
      body.setFrame(RIVAL.jump).setAlpha(Math.max(0, 1 - rival.since * 3.5)).setY(2 - rival.since * 90)
    } else if (gone) {
      body.setFrame(RIVAL.jump).setFlipX(true).setOrigin(205 / 310, 280 / 292).setAlpha(Phaser.Math.Clamp(2.2 - rival.since * 1.6, 0, 1))
    } else if (rival.mood === 'attack' || rival.mood === 'gone') {
      body.setFrame(RIVAL.aim).setX(rival.mood === 'attack' ? Math.sin(now / 25) * 1.5 : -5)
    } else {
      body.setFrame(RIVAL.run[0]).setY(2 - Math.abs(Math.sin(now / 240)) * 5)
    }
    this.halo?.setTint(0xa050ff).setAlpha(off || gone ? 0 : 0.35)
    this.mark?.setPosition(0, -122).setVisible(rival.mood === 'attack')
  }
}
