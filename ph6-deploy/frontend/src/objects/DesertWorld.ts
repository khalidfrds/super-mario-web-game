// src/objects/DesertWorld.ts
// Everything special about the desert level: quicksand, the pyramid, crumbling slabs,
// the secret room, the diamond and the boulder chase

import Phaser from 'phaser'
import { DesertData } from '../types'
import { Player } from './Player'
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  TILE_SIZE,
  CENTER_ORIGIN,
  SAND_SURFACE_Y,
  QUICKSAND_DEATH_DEPTH,
  QUICKSAND_FLOW_SPEED,
  PYRAMID_WALL_DEPTH,
  PYRAMID_WALL_MARGIN,
  PYRAMID_PIT_COLOR,
  PYRAMID_TILE_TINT,
  FOREGROUND_DEPTH,
  SECRET_FADE_PER_MS,
  SLAB_HEIGHT,
  SLAB_SHAKE_MS,
  SLAB_GONE_MS,
  SLAB_FALL_SPEED,
  DIAMOND_BOB_PX,
  DIAMOND_BOB_MS,
  DOOR_TILES,
  DOOR_OPEN_MS,
  BOULDER_RADIUS,
  BOULDER_HIT_RADIUS,
  BOULDER_DELAY_MS,
  BOULDER_SPEED,
  BOULDER_CATCH_UP_SPEED,
  BOULDER_CATCH_UP_DISTANCE,
  CHASE_RUMBLE_MS,
  SAND_GRAIN_TEXTURE,
  ART_SCALE
} from '../data/gameConfig'

type ChaseState = 'waiting' | 'starting' | 'rolling' | 'stuck'
type Tile = Phaser.Physics.Arcade.Sprite

export interface DesertEvents {
  onTreasure: () => void
  onChase: () => void
  onRumble: () => void
  onEscape: () => void
}

class Slab extends Phaser.Physics.Arcade.Sprite {
  private phase: 'solid' | 'shaking' | 'gone' = 'solid'
  private timer: number = 0
  private readonly homeX: number
  private readonly homeY: number = SAND_SURFACE_Y + SLAB_HEIGHT * CENTER_ORIGIN

  constructor(scene: Phaser.Scene, x: number) {
    super(scene, x, SAND_SURFACE_Y + SLAB_HEIGHT * CENTER_ORIGIN, 'slab')
    this.setScale(ART_SCALE)
    this.homeX = x
    scene.add.existing(this)
  }

  step(): void {
    if (this.phase !== 'solid') { return }
    this.phase = 'shaking'
    this.timer = SLAB_SHAKE_MS
  }

  // Static body stays in place while only the picture shakes or falls
  updateSlab(delta: number): void {
    if (this.phase === 'solid') { return }
    this.timer -= delta
    if (this.phase === 'shaking') {
      this.x = this.homeX + (Math.floor(this.timer / 40) % 2 === 0 ? 2 : -2)
      if (this.timer <= 0) {
        this.phase = 'gone'
        this.timer = SLAB_GONE_MS
        ;(this.body as Phaser.Physics.Arcade.StaticBody).enable = false
      }
    } else {
      this.y += SLAB_FALL_SPEED * delta / 1000
      if (this.timer <= 0) { this.restore() }
    }
  }

  // Broken by the boulder: gone until the next attempt
  smash(): void {
    this.phase = 'gone'
    this.timer = Infinity
    ;(this.body as Phaser.Physics.Arcade.StaticBody).enable = false
  }

  isSolid(): boolean {
    return this.phase !== 'gone'
  }

  restore(): void {
    this.phase = 'solid'
    this.setPosition(this.homeX, this.homeY)
    ;(this.body as Phaser.Physics.Arcade.StaticBody).enable = true
  }
}

export class DesertWorld {
  private readonly scene: Phaser.Scene
  private readonly data: DesertData
  private readonly player: Player
  private readonly platforms: Phaser.Physics.Arcade.StaticGroup
  private readonly events: DesertEvents

  private readonly scenery: Phaser.GameObjects.GameObject[] = []
  private readonly pools: Phaser.GameObjects.TileSprite[] = []
  private readonly slabs: Phaser.Physics.Arcade.StaticGroup
  // Stones are only a picture: a player could climb the seams between separate bodies
  private readonly door: Phaser.GameObjects.Image[] = []
  private readonly doorBlock: Phaser.GameObjects.Zone
  private readonly secretCover: Phaser.GameObjects.Container
  private readonly diamond: Phaser.GameObjects.Image
  private readonly boulder: Phaser.GameObjects.Image
  private readonly fallingSand: Phaser.GameObjects.Particles.ParticleEmitter
  private readonly debris: Phaser.GameObjects.Particles.ParticleEmitter

  private chase: ChaseState = 'waiting'
  private timer: number = 0
  private rumbleTimer: number = 0
  private clock: number = 0
  private smashed: Tile[] = []
  private enemies: Phaser.Physics.Arcade.Group | null = null

  constructor(
    scene: Phaser.Scene,
    data: DesertData,
    player: Player,
    platforms: Phaser.Physics.Arcade.StaticGroup,
    events: DesertEvents
  ) {
    this.scene = scene
    this.data = data
    this.player = player
    this.platforms = platforms
    this.events = events

    this.createPyramid()
    data.quicksand.forEach((pit) => {
      this.pools.push(scene.add.tileSprite(pit.fromX, SAND_SURFACE_Y, pit.toX - pit.fromX, TILE_SIZE, 'quicksand')
        .setOrigin(0).setTileScale(ART_SCALE).setDepth(FOREGROUND_DEPTH))
    })

    this.slabs = scene.physics.add.staticGroup()
    data.slabs.forEach((x) => { this.slabs.add(new Slab(scene, x)) })

    for (let row = 0; row < DOOR_TILES; row++) {
      this.door.push(scene.add.image(
        data.doorX, SAND_SURFACE_Y - TILE_SIZE * (row + CENTER_ORIGIN), 'gate'
      ).setScale(ART_SCALE).setTint(PYRAMID_TILE_TINT))
    }
    // Reaches far above the screen, so it cannot be jumped over from a block either
    this.doorBlock = scene.add.zone(data.doorX, SAND_SURFACE_Y - GAME_HEIGHT, TILE_SIZE, GAME_HEIGHT * 2)
    scene.physics.add.existing(this.doorBlock, true)

    this.secretCover = this.createSecretCover()
    this.diamond = scene.add.image(data.treasureX, data.treasureY, 'diamond').setScale(ART_SCALE)
    this.boulder = scene.add.image(data.boulderFromX, SAND_SURFACE_Y - BOULDER_RADIUS, 'boulder')
      .setScale(ART_SCALE).setDepth(FOREGROUND_DEPTH).setVisible(false)

    this.fallingSand = scene.add.particles(0, 0, SAND_GRAIN_TEXTURE, {
      x: { min: 0, max: GAME_WIDTH }, y: 0, speedY: { min: 160, max: 320 }, lifespan: 2000,
      frequency: 25, scale: { min: 0.5, max: 1.4 }, emitting: false
    }).setScrollFactor(0).setDepth(FOREGROUND_DEPTH)
    this.debris = scene.add.particles(0, 0, 'dust', {
      speed: { min: 80, max: 260 }, angle: { min: 200, max: 340 }, gravityY: 700, lifespan: 700,
      scale: { min: 0.08, max: 0.3 }, emitting: false
    }).setDepth(FOREGROUND_DEPTH)
  }

  registerPhysics(enemies: Phaser.Physics.Arcade.Group, fireballs: Phaser.Physics.Arcade.Group): void {
    this.enemies = enemies
    const physics = this.scene.physics.add
    physics.collider(this.player, this.slabs, (_player, slab) => {
      if ((this.player.body as Phaser.Physics.Arcade.Body).blocked.down) { (slab as Slab).step() }
    })
    physics.collider(enemies, this.slabs)
    physics.collider(this.player, this.doorBlock)
    physics.collider(fireballs, this.doorBlock)
  }

  // Feet below the surface of a pit
  isInQuicksand(): boolean {
    const body = this.player.body as Phaser.Physics.Arcade.Body
    return body.bottom > SAND_SURFACE_Y + 2 &&
      this.data.quicksand.some((pit) => body.right > pit.fromX && body.left < pit.toX)
  }

  // The entrance to the treasure room is a respawn point
  isPastRoomEntrance(): boolean {
    return this.player.x >= this.data.roomX
  }

  getRoomX(): number {
    return this.data.roomX
  }

  isChasing(): boolean {
    return this.chase === 'starting' || this.chase === 'rolling'
  }

  update(delta: number): void {
    this.clock += delta
    const body = this.player.body as Phaser.Physics.Arcade.Body

    this.pools.forEach((pool) => { pool.tilePositionX += QUICKSAND_FLOW_SPEED / ART_SCALE * delta / 1000 })
    if (this.isInQuicksand() && body.bottom > SAND_SURFACE_Y + QUICKSAND_DEATH_DEPTH) { this.player.die() }

    this.slabs.getChildren().forEach((slab) => { (slab as Slab).updateSlab(delta) })
    this.updateSecretCover(delta)
    this.updateChase(delta)
  }

  reset(): void {
    this.chase = 'waiting'
    this.smashed.forEach((tile) => { tile.enableBody(false, 0, 0, true, true) })
    this.smashed = []
    this.slabs.getChildren().forEach((slab) => { (slab as Slab).restore() })
    this.diamond.setVisible(true)
    this.boulder.setVisible(false).setX(this.data.boulderFromX)
    this.fallingSand.stop()
    this.scene.tweens.killTweensOf(this.door)
    this.door.forEach((stone, row) => {
      stone.setY(SAND_SURFACE_Y - TILE_SIZE * (row + CENTER_ORIGIN)).setAlpha(1)
    })
    this.setDoorClosed(true)
  }

  destroy(): void {
    this.scene.tweens.killTweensOf(this.door)
    // The group is already gone when the scene itself is shutting down
    if (this.slabs.children) { this.slabs.destroy(true) }
    ;[...this.scenery, ...this.door, this.doorBlock, ...this.pools, this.secretCover, this.diamond, this.boulder, this.fallingSand, this.debris]
      .forEach((object) => { object.destroy() })
  }

  // ── Chase ────────────────────────────────────────────────────────────

  private updateChase(delta: number): void {
    if (this.chase === 'waiting') {
      this.diamond.y = this.data.treasureY + Math.sin(this.clock / DIAMOND_BOB_MS) * DIAMOND_BOB_PX
      const body = this.player.body as Phaser.Physics.Arcade.Body
      const hitbox = new Phaser.Geom.Rectangle(body.x, body.y, body.width, body.height)
      if (Phaser.Geom.Rectangle.Overlaps(this.diamond.getBounds(), hitbox)) { this.takeTreasure() }
      return
    }
    if (!this.isChasing()) { return }

    this.rumbleTimer -= delta
    if (this.rumbleTimer <= 0) {
      this.rumbleTimer = CHASE_RUMBLE_MS
      this.events.onRumble()
    }

    if (this.chase === 'starting') {
      this.timer -= delta
      if (this.timer <= 0) {
        this.chase = 'rolling'
        this.boulder.setVisible(true)
        this.events.onChase()
      }
      return
    }

    // Stays close enough to be seen behind a fast player, but is slower than a run
    const gap = this.player.x - this.boulder.x
    const speed = gap > BOULDER_CATCH_UP_DISTANCE ? BOULDER_CATCH_UP_SPEED : BOULDER_SPEED
    const step = speed * delta / 1000
    this.boulder.x += step
    this.boulder.rotation += step / BOULDER_RADIUS
    this.smashAround()

    const distance = Phaser.Math.Distance.Between(this.boulder.x, this.boulder.y, this.player.x, this.player.y)
    if (distance < BOULDER_HIT_RADIUS) {
      this.player.die()
    } else if (this.boulder.x >= this.data.boulderStopX) {
      this.chase = 'stuck'
      this.fallingSand.stop()
      this.debris.emitParticleAt(this.boulder.x + BOULDER_RADIUS, this.boulder.y, 30)
      this.events.onRumble()
      this.events.onEscape()
    }
  }

  private takeTreasure(): void {
    this.chase = 'starting'
    this.timer = BOULDER_DELAY_MS
    this.rumbleTimer = 0
    this.diamond.setVisible(false)
    this.fallingSand.start()
    this.setDoorClosed(false)
    this.scene.tweens.add({ targets: this.door, y: '-=' + TILE_SIZE * DOOR_TILES, alpha: 0, duration: DOOR_OPEN_MS })
    this.events.onTreasure()
  }

  // Breaks every tile above the ground, every slab and every enemy that the boulder touches
  private smashAround(): void {
    const reach = BOULDER_RADIUS * 0.8
    const near = (tile: Tile): boolean =>
      tile.x > this.data.boulderFromX && tile.x - TILE_SIZE * CENTER_ORIGIN < this.boulder.x + reach
    ;(this.platforms.getChildren() as Tile[]).forEach((tile) => {
      if (!tile.active || tile.y > SAND_SURFACE_Y || !near(tile)) { return }
      tile.disableBody(true, true)
      this.smashed.push(tile)
      this.debris.emitParticleAt(tile.x, tile.y, 14)
    })
    ;(this.slabs.getChildren() as Slab[]).forEach((slab) => {
      if (!slab.isSolid() || !near(slab)) { return }
      slab.smash()
      this.debris.emitParticleAt(slab.x, slab.y, 8)
    })
    ;((this.enemies?.getChildren() ?? []) as (Tile & { defeat: () => void })[]).forEach((enemy) => {
      if (enemy.active && near(enemy)) { enemy.defeat() }
    })
  }

  private setDoorClosed(closed: boolean): void {
    ;(this.doorBlock.body as Phaser.Physics.Arcade.StaticBody).enable = closed
  }

  // ── Scenery ──────────────────────────────────────────────────────────

  private createPyramid(): void {
    const { insideFromX, insideToX } = this.data
    this.scenery.push(this.scene.add.tileSprite(
      insideFromX, -PYRAMID_WALL_MARGIN, insideToX - insideFromX, GAME_HEIGHT + PYRAMID_WALL_MARGIN * 2,
      'pyramidWall'
    ).setOrigin(0).setTileScale(ART_SCALE).setDepth(PYRAMID_WALL_DEPTH))
    // Pits look bottomless
    this.scenery.push(this.scene.add.rectangle(
      insideFromX, SAND_SURFACE_Y, insideToX - insideFromX, TILE_SIZE + PYRAMID_WALL_MARGIN, PYRAMID_PIT_COLOR
    ).setOrigin(0).setDepth(PYRAMID_WALL_DEPTH))

    // Outer slopes on both sides
    this.scenery.push(
      this.scene.add.image(insideFromX, 0, 'pyramidSlope').setOrigin(1, 0).setScale(ART_SCALE).setDepth(PYRAMID_WALL_DEPTH),
      this.scene.add.image(insideToX, 0, 'pyramidSlope').setOrigin(0).setScale(ART_SCALE).setFlipX(true).setDepth(PYRAMID_WALL_DEPTH)
    )

    ;(this.platforms.getChildren() as Tile[]).forEach((tile) => {
      if (tile.x > insideFromX && tile.x < insideToX) { tile.setTint(PYRAMID_TILE_TINT) }
    })
  }

  // Looks like solid stone; a crack marks the way in
  private createSecretCover(): Phaser.GameObjects.Container {
    const { fromX, toX, topY } = this.data.secret
    const height = SAND_SURFACE_Y - topY
    const stone = this.scene.add.tileSprite(0, 0, toX - fromX, height, 'sandFill')
      .setOrigin(0).setTileScale(ART_SCALE).setTint(PYRAMID_TILE_TINT)
    const crack = this.scene.add.graphics()
    crack.lineStyle(3, 0x3a281c)
    crack.lineBetween(30, 40, 42, 66).lineBetween(42, 66, 28, 88).lineBetween(28, 88, 38, 116).lineBetween(42, 66, 56, 74)
    return this.scene.add.container(fromX, topY, [stone, crack]).setDepth(FOREGROUND_DEPTH)
  }

  private updateSecretCover(delta: number): void {
    const { fromX, toX, topY } = this.data.secret
    const inside = this.player.x > fromX && this.player.x < toX && this.player.y > topY
    const change = delta * SECRET_FADE_PER_MS * (inside ? -1 : 1)
    this.secretCover.setAlpha(Phaser.Math.Clamp(this.secretCover.alpha + change, 0, 1))
  }
}
