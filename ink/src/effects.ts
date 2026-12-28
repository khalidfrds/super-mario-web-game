import Phaser from 'phaser'
import { PANEL } from './config'
import { INK, YELLOW, css, type ViewScene } from './view'

const WORDS = ['БАМ!', 'ХРЯСЬ!', 'БУМ!', 'ТЫЩ!', 'ШМЯК!', 'ПЫЩ!']
type Emitter = Phaser.GameObjects.Particles.ParticleEmitter

/** Splashes, words and flashes inside the panel. Heights are above the floor. */
export class Effects {
  private readonly ink: Emitter; private readonly paper: Emitter; private readonly fire: Emitter; private readonly dust: Emitter
  private word = 0

  constructor(private readonly scene: ViewScene, private readonly layer: Phaser.GameObjects.Container) {
    const make = (key: string, config: object): Emitter => {
      const emitter = scene.add.particles(0, 0, key, { emitting: false, ...config })
      layer.add(emitter)
      return emitter
    }
    this.ink = make('blob', { lifespan: { min: 300, max: 750 }, speed: { min: 120, max: 520 }, angle: { min: 190, max: 350 }, gravityY: 1300, scale: { start: 0.62, end: 0.08 }, rotate: { min: 0, max: 360 }, tint: [INK, INK, 0x2b1a48, 0x5a2fa8] })
    this.paper = make('scrap', { lifespan: { min: 500, max: 1000 }, speed: { min: 150, max: 560 }, gravityY: 800, scale: { min: 0.25, max: 0.75 }, rotate: { start: 0, end: 540 }, alpha: { start: 1, end: 0 }, tint: [0xffffff, 0xf2ebda, YELLOW] })
    this.fire = make('dot', { lifespan: { min: 250, max: 500 }, speedY: { min: -190, max: -60 }, speedX: { min: -45, max: 45 }, scale: { start: 0.55, end: 0 }, tint: [0xff4b1f, 0xff8c1f, 0xffd23f] })
    this.dust = make('dot', { lifespan: { min: 200, max: 420 }, speed: { min: 30, max: 170 }, angle: { min: 185, max: 355 }, scale: { start: 0.5, end: 0 }, alpha: { start: 0.7, end: 0 }, tint: 0xe9e2ff })
  }

  splash(x: number, height: number, count: number): void { this.ink.emitParticleAt(x, PANEL.floor - height, count) }
  scraps(x: number, height: number, count: number): void { this.paper.emitParticleAt(x, PANEL.floor - height, count) }
  flame(x: number, height: number): void { this.fire.emitParticleAt(x + (Math.random() - 0.5) * 50, PANEL.floor - height * Math.random(), 1) }
  puff(x: number, count = 6): void { this.dust.emitParticleAt(x, PANEL.floor, count) }

  star(x: number, height: number, size: number, color: number): void {
    const g = this.scene.add.graphics({ x, y: PANEL.floor - height })
    this.burst(g, size + 6, INK)
    this.burst(g, size, 0xffffff)
    this.burst(g, size * 0.62, color)
    g.setAngle(Math.random() * 90).setScale(0.4)
    this.layer.add(g)
    this.scene.tweens.add({ targets: g, scale: 1.1, duration: 70, onComplete: () => { this.scene.tweens.add({ targets: g, alpha: 0, scale: 1.4, duration: 130, onComplete: () => { g.destroy() } }) } })
  }

  /** «БАМ!» */
  shout(x: number, height: number, text = WORDS[this.word++ % WORDS.length], color = YELLOW, size = 38): void {
    const label = this.scene.label(text, size, css(color)).setStroke('#14101c', 11).setShadow(4, 5, '#14101c', 0, true, false)
    const half = label.width / 2 + 10
    label.setPosition(Phaser.Math.Clamp(x, half, PANEL.w - half), Math.max(34, PANEL.floor - height)).setAngle(-9 + Math.random() * 18).setScale(0.3)
    this.layer.add(label)
    this.scene.tweens.chain({ targets: label, tweens: [{ scale: 1.15, duration: 90, ease: 'Back.Out' }, { scale: 1, duration: 80 }, { alpha: 0, y: '-=26', delay: 300, duration: 200 }], onComplete: () => { label.destroy() } })
  }

  ring(x: number, height: number, color: number, size: number, time = 380): void {
    const ring = this.scene.add.circle(x, PANEL.floor - height, size).setStrokeStyle(12, color).setScale(0.1)
    this.layer.add(ring)
    this.scene.tweens.add({ targets: ring, scale: 1, alpha: 0, duration: time, ease: 'Cubic.Out', onComplete: () => { ring.destroy() } })
  }

  private burst(g: Phaser.GameObjects.Graphics, size: number, color: number): void {
    g.fillStyle(color).fillPoints(Array.from({ length: 18 }, (_, i) => {
      const r = i % 2 ? size * 0.52 : size * (i % 4 ? 0.85 : 1.1)
      return new Phaser.Geom.Point(Math.cos(i * Math.PI / 9) * r, Math.sin(i * Math.PI / 9) * r)
    }), true)
  }
}
