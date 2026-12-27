import Phaser from 'phaser'
import type { NinjaId } from './config'
import { save } from './save'
import { findSkin, type Skin } from './skins'

type Part = 'suit' | 'scarf' | 'rim' | null

/** Which part of the drawing a colour belongs to: hue in degrees, light and strength from 0 to 1 */
function partOf(ninja: NinjaId, hue: number, light: number, strength: number): Part {
  const red = hue > 325 || hue < 8
  if (ninja === 'shadow') { return hue > 190 && hue < 270 && light < 0.46 && strength < 0.62 ? 'suit' : null }
  if (hue > 195 && hue < 235 && light > 0.55 && strength > 0.45) { return 'rim' }
  if (ninja === 'blue') {
    if (red && strength > 0.35) { return 'scarf' }
    return hue > 200 && hue < 268 && light < 0.45 && strength > 0.08 ? 'suit' : null
  }
  if (hue >= 8 && hue < 36 && strength > 0.6 && light < 0.63) { return 'scarf' }
  if (red && light > 0.37 && strength > 0.6) { return 'scarf' }
  return red && light < 0.45 ? 'suit' : null
}

/** The light of the main colour of each part in the drawings */
const MIDDLE = { blue: { suit: 0.21, scarf: 0.46 }, red: { suit: 0.22, scarf: 0.46 }, shadow: { suit: 0.2, scarf: 0.46 } }
/** Behind the faces in the conversations, see tools/build_art.py */
const BACK = [74, 62, 140]

function paint(source: CanvasImageSource & { width: number; height: number }, ninja: NinjaId, skin: Skin): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = source.width
  canvas.height = source.height
  const context = canvas.getContext('2d') as CanvasRenderingContext2D
  context.drawImage(source, 0, 0)
  const picture = context.getImageData(0, 0, canvas.width, canvas.height)
  const { data } = picture
  const split = (color: number): number[] => [color >> 16, (color >> 8) & 255, color & 255]
  const colors = { suit: split(skin.suit), scarf: split(skin.scarf), rim: split(skin.rim) }
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) { continue }
    const r = data[i]; const g = data[i + 1]; const b = data[i + 2]
    if (Math.abs(r - BACK[0]) + Math.abs(g - BACK[1]) + Math.abs(b - BACK[2]) < 20) { continue }
    const most = Math.max(r, g, b); const least = Math.min(r, g, b); const range = most - least
    if (range === 0) { continue }
    const light = (most + least) / 510
    const strength = range / (255 * (1 - Math.abs(2 * light - 1)))
    const hue = 60 * (most === r ? ((g - b) / range + 6) % 6 : most === g ? (b - r) / range + 2 : (r - g) / range + 4)
    const part = partOf(ninja, hue, light, strength)
    if (!part) { continue }
    const shade = part === 'rim' ? 1 : light / MIDDLE[ninja][part]
    for (let c = 0; c < 3; c++) {
      const color = colors[part][c]
      data[i + c] = shade <= 1 ? color * (0.12 + 0.88 * shade) : color + (255 - color) * Math.min(0.55, (shade - 1) * 0.45)
    }
  }
  context.putImageData(picture, 0, 0)
  return canvas
}

/** The poses of a ninja in an outfit. Painted once, when first needed. */
export function dress(scene: Phaser.Scene, ninja: NinjaId, skin: Skin | null): string {
  const plain = `ninja_${ninja}`
  if (!skin) { return plain }
  const key = `${plain}_${skin.id}`
  if (!scene.textures.exists(key)) {
    const canvas = paint(scene.textures.get(plain).getSourceImage() as HTMLImageElement, ninja, skin)
    // The texture manager takes a canvas too, only its types do not say so
    scene.textures.addSpriteSheet(key, canvas as unknown as HTMLImageElement, { frameWidth: 330, frameHeight: 270 })
  }
  return key
}

export function dressFace(scene: Phaser.Scene, ninja: NinjaId, skin: Skin | null): string {
  const plain = `${ninja}Face`
  if (!skin) { return plain }
  const key = `${plain}_${skin.id}`
  if (!scene.textures.exists(key)) {
    scene.textures.addCanvas(key, paint(scene.textures.get(plain).getSourceImage() as HTMLImageElement, ninja, skin))
  }
  return key
}

export const wornBy = (ninja: NinjaId): Skin | null => findSkin(save.worn[ninja])

export const rainbow = (turn: number, strength: number): number => Phaser.Display.Color.HSVToRGB(((turn % 1) + 1) % 1, strength, 1).color as number

/** Only the rainbow outfit moves: its colours flow over the ninja */
export function shimmer(image: Phaser.GameObjects.Image, skin: Skin | null, now: number): void {
  if (skin?.trail !== 'rainbow') { return }
  const turn = now / 1800
  // Neighbouring hues: opposite ones would mix to grey
  image.setTint(rainbow(turn, 0.85), rainbow(turn + 0.1, 0.85), rainbow(turn + 0.24, 0.85), rainbow(turn + 0.34, 0.85))
}

/** Snow, sparks or a glowing copy left behind a running ninja. */
export class Trail {
  private emitter: Phaser.GameObjects.Particles.ParticleEmitter | null = null
  private next = 0

  constructor(private readonly scene: Phaser.Scene, private readonly skin: Skin | null, private readonly depth: number) {
    const looks = {
      snow: { texture: 'flake', lifespan: 1100, scale: { start: 0.55, end: 0.15 }, speedX: { min: -50, max: 10 }, speedY: { min: 8, max: 55 }, rotate: { min: 0, max: 360 }, tint: 0xffffff, blendMode: 'NORMAL' },
      gold: { texture: 'spark', lifespan: 700, scale: { start: 0.65, end: 0 }, speedX: { min: -70, max: 20 }, speedY: { min: -60, max: 40 }, rotate: { min: 0, max: 90 }, tint: 0xffdf70, blendMode: 'ADD' },
      mist: { texture: 'glow', lifespan: 800, scale: { start: 0.42, end: 0.1 }, speedX: { min: -40, max: 0 }, speedY: { min: -25, max: 10 }, rotate: 0, tint: 0xcfd6ff, blendMode: 'ADD' }
    }
    const kind = skin?.trail
    if (kind === 'snow' || kind === 'gold' || kind === 'mist') {
      const { texture, ...look } = looks[kind]
      this.emitter = scene.add.particles(0, 0, texture, { ...look, alpha: { start: kind === 'mist' ? 0.3 : 0.95, end: 0 }, emitting: false }).setDepth(depth)
    }
  }

  /** Call every frame while the ninja runs. In the shop the ninja stays in place, so the copies `drift` back instead. */
  update(ninja: Phaser.GameObjects.Image, now: number, drift = 0): void {
    if (!this.skin?.trail || now < this.next) { return }
    const height = 230 * ninja.scaleY
    if (this.emitter) {
      this.next = now + (this.skin.trail === 'mist' ? 70 : 42)
      this.emitter.emitParticleAt(ninja.x - height * (0.1 + Math.random() * 0.5), ninja.y - height * (0.1 + Math.random() * 0.8), 1)
      return
    }
    this.next = now + 62
    const color = this.skin.trail === 'rainbow' ? rainbow(now / 900, 0.8) : this.skin.scarf
    const copy = this.scene.add.image(ninja.x, ninja.y, ninja.texture.key, ninja.frame.name).setOrigin(ninja.originX, ninja.originY)
      .setScale(ninja.scaleX, ninja.scaleY).setAngle(ninja.angle).setScrollFactor(ninja.scrollFactorX).setTintFill(color).setAlpha(0.24).setDepth(this.depth)
    this.scene.tweens.add({ targets: copy, alpha: 0, x: ninja.x - drift, duration: 330, onComplete: () => { copy.destroy() } })
  }

  destroy(): void { this.emitter?.destroy() }
}
