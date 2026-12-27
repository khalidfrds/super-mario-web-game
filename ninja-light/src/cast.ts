import Phaser from 'phaser'
import { NINJAS } from './config'
import type { Run } from './run'
import { save } from './save'
import type { Act, Chapter, Who } from './story'

const HEIGHT = { granny: 100, boy: 88, shadow: 190, kitten: 46 }
type Friend = 'granny' | 'boy' | 'shadow'

/** Everyone in the story except the ninja: who stands on the roofs, who runs ahead and who follows. */
export class Cast {
  private readonly people = new Map<string, Phaser.GameObjects.Container>()
  private quarry: Phaser.GameObjects.Container | null = null
  private hunter: Phaser.GameObjects.Container | null = null
  private carried: Phaser.GameObjects.Image | null = null

  constructor(private readonly scene: Phaser.Scene, private readonly chapter: Chapter, private readonly run: Run) {
    this.people.clear()
    const { rules } = chapter
    if (rules.quarry === 'kitten') { this.quarry = this.kitten() }
    if (rules.quarry === 'shadow') { this.quarry = this.person('shadow') }
    if (rules.hunter) { this.hunter = this.person('shadow') }
  }

  /** Puts the friends of the first roof next to the ninja; `talk` is false when the scene is skipped */
  begin(talk: boolean): void {
    if (!talk) { return }
    this.chapter.before.forEach((who, i) => {
      if (who === 'hero' || (who === 'shadow' && this.quarry)) { return }
      this.people.set(who, this.person(who).setPosition(this.run.x + (who === 'shadow' ? 210 : 130) + i * 80, 0))
    })
  }

  /** Friends who wait on the last roof */
  end(goalX: number, y: number): void {
    this.chapter.after.forEach((who, i) => {
      if (who === 'hero') { return }
      this.people.set(`${who}End`, this.person(who).setPosition(goalX + 105 + i * 85, y))
    })
  }

  helper(who: 'granny' | 'boy', x: number, y: number): void {
    const person = this.person(who).setPosition(x, y).setDepth(4)
    const light = this.scene.add.image(0, -50, 'glow').setTint(0xffd66e).setAlpha(0.7).setDisplaySize(330, 330)
    const lamp = this.scene.add.image(-34, -30, 'lanternOn').setScale(0.24)
    person.addAt(light, 0)
    person.add(lamp)
    this.people.set(`helper${x}`, person)
  }

  /** A line of the story may set something in motion */
  act(act: Act, ninja: Phaser.GameObjects.Image): void {
    const { scene } = this
    if (act === 'shadowLeaves') {
      const shadow = this.people.get('shadow')
      if (shadow) { scene.tweens.add({ targets: shadow, x: shadow.x + 900, y: shadow.y - 160, duration: 1100, ease: 'Quad.In', onComplete: () => { shadow.setVisible(false) } }) }
    }
    if (act === 'lantern') {
      const granny = this.people.get('grannyEnd')
      if (!granny) { return }
      const glow = scene.add.image(8, -26, 'glow').setTint(0xffc24a).setDisplaySize(40, 40).setAlpha(0.9)
      const lamp = scene.add.image(8, -24, 'lanternOn').setDisplaySize(29, 34)
      granny.addAt(glow, 0)
      granny.add(lamp)
      scene.tweens.add({ targets: glow, displayWidth: 380, displayHeight: 380, duration: 900, ease: 'Quad.Out' })
      this.flyLights(ninja, granny.x, granny.y - 24)
    }
    if (act === 'kittenHome') { this.carried?.destroy(); this.carried = null }
    if (act === 'share' && this.quarry) {
      this.flyLights(ninja, this.quarry.x, this.quarry.y - 80)
      const glow = scene.add.image(0, -95, 'glow').setTint(0xffd66e).setDisplaySize(60, 60).setAlpha(0.95)
      this.quarry.addAt(glow, 0)
      scene.tweens.add({ targets: glow, displayWidth: 620, displayHeight: 620, duration: 1900, delay: 500, ease: 'Quad.Out' })
    }
    if (act === 'friends') {
      const granny = this.person('granny').setAlpha(0)
      const boy = this.person('boy').setAlpha(0)
      granny.setPosition(ninja.x + 285, this.run.y)
      boy.setPosition(ninja.x + 350, this.run.y)
      granny.add(scene.add.image(8, -24, 'lanternOn').setDisplaySize(29, 34))
      scene.tweens.add({ targets: [granny, boy], alpha: 1, duration: 500 })
    }
  }

  /** The kitten or the Shadow is reached */
  caught(): void {
    if (this.chapter.rules.quarry !== 'kitten') { return }
    this.quarry?.destroy()
    this.quarry = null
    this.carried = this.scene.add.image(0, 0, 'kittenSit').setDisplaySize(35, 44).setDepth(11)
  }

  update(now: number, ninja: Phaser.GameObjects.Image, talking: boolean, portrait: boolean): void {
    const { run } = this
    const float = Math.sin(now / 420) * 8
    if (this.quarry) {
      const kitten = this.chapter.rules.quarry === 'kitten'
      // On the last roof the Shadow stops and waits
      const x = run.goalX < Infinity ? Math.max(run.x + 60, Math.min(run.goalX + 150, run.x + 420)) : run.x + (talking && run.time === 0 ? (kitten ? 190 : 230) : run.lead * (portrait ? 0.62 : 1))
      const y = run.path(x)
      this.quarry.setPosition(x, kitten ? y - (talking ? 0 : Math.abs(Math.sin(now / 90)) * 7) : y - 34 + float)
      this.quarry.setAngle(kitten && !talking ? Math.sin(now / 90) * 6 : 0)
    }
    if (this.hunter) {
      const done = run.goalX < Infinity
      // Drawn nearer than it is, so that it stays in sight
      const gap = talking && run.time === 0 ? 190 : done ? 900 : run.gap * (portrait ? 0.4 : 0.6)
      const x = run.x - gap
      this.hunter.setPosition(Phaser.Math.Linear(this.hunter.x || x, x, 0.12), Phaser.Math.Linear(this.hunter.y, run.y * 0.5 - 28 + float, 0.12))
      if (Math.abs(this.hunter.x - x) > 700) { this.hunter.x = x }
    }
    for (const [key, person] of this.people) {
      if (key.startsWith('shadow')) { continue }
      person.setScale(1, 1 + Math.sin(now / 500 + person.x) * 0.012)
    }
    this.carried?.setPosition(ninja.x - 14, ninja.y - 74)
  }

  private person(who: Friend): Phaser.GameObjects.Container {
    const { scene } = this
    const image = scene.add.image(0, 2, who).setOrigin(0.5, 1).setFlipX(who !== 'shadow')
    image.setScale(HEIGHT[who] / image.height)
    const halo = scene.add.image(0, -HEIGHT[who] / 2, 'glow')
      .setTint(who === 'shadow' ? 0x6aa8ff : 0xffe2a8).setAlpha(who === 'shadow' ? 0.4 : 0.25).setDisplaySize(HEIGHT[who] * 2, HEIGHT[who] * 2)
    return scene.add.container(0, 0, [halo, image]).setDepth(who === 'shadow' ? 7 : 5)
  }

  private kitten(): Phaser.GameObjects.Container {
    const { scene } = this
    const image = scene.add.image(0, 3, 'kittenRun').setOrigin(0.5, 1)
    image.setScale(HEIGHT.kitten / image.height)
    const halo = scene.add.image(0, -22, 'glow').setTint(0xffb060).setAlpha(0.4).setDisplaySize(130, 130)
    return scene.add.container(0, 0, [halo, image]).setDepth(7)
  }

  private flyLights(from: Phaser.GameObjects.Image, x: number, y: number): void {
    for (let i = 0; i < 14; i++) {
      const light = this.scene.add.image(from.x + 10, from.y - 45, 'light').setScale(0.45).setDepth(15).setAlpha(0)
      this.scene.tweens.add({
        targets: light, x, y, alpha: { from: 1, to: 0.7 }, scale: 0.25, delay: i * 90, duration: 650, ease: 'Sine.InOut',
        onComplete: () => { light.destroy() }
      })
    }
  }
}

/** The ninja of the story. The Shadow cannot chase itself, so the first ninja stands in for it. */
export const storyNinja = (): typeof NINJAS[number] =>
  NINJAS.find((n) => n.id === save.ninja && n.id !== 'shadow') ?? NINJAS[0]
export const FACES: Record<Who, string> = { hero: '', shadow: 'shadowFace', granny: 'grannyFace', boy: 'boyFace' }
export const NAMES: Record<Who, string> = { hero: '', shadow: 'Тень', granny: 'Бабушка', boy: 'Мальчик' }
