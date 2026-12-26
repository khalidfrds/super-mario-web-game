// src/objects/MovingPlatform.ts
// Platform that travels back and forth between two points and carries the player

import Phaser from 'phaser'
import { MovingPlatformData } from '../types'

export class MovingPlatform extends Phaser.GameObjects.TileSprite {
  private readonly from: Phaser.Math.Vector2
  private readonly to: Phaser.Math.Vector2
  private readonly speed: number

  constructor(scene: Phaser.Scene, data: MovingPlatformData) {
    super(scene, data.fromX, data.fromY, data.width, data.height, data.tileType)
    this.from = new Phaser.Math.Vector2(data.fromX, data.fromY)
    this.to = new Phaser.Math.Vector2(data.toX, data.toY)
    this.speed = data.speed

    scene.add.existing(this)
    scene.physics.add.existing(this)

    const body = this.body as Phaser.Physics.Arcade.Body
    body.setAllowGravity(false)
    body.setImmovable(true)
    // One-way: can be jumped through from below and never squashes the player
    body.checkCollision.down = false
    body.checkCollision.left = false
    body.checkCollision.right = false

    this.headTo(this.to)
  }

  update(): void {
    const body = this.body as Phaser.Physics.Arcade.Body
    const goingForward = body.velocity.dot(this.direction()) > 0
    const start = goingForward ? this.from : this.to
    const end = goingForward ? this.to : this.from
    const travelled = Phaser.Math.Distance.Between(start.x, start.y, this.x, this.y)

    if (travelled >= Phaser.Math.Distance.BetweenPoints(start, end)) {
      this.headTo(start)
    }
  }

  private direction(): Phaser.Math.Vector2 {
    return this.to.clone().subtract(this.from).normalize()
  }

  private headTo(target: Phaser.Math.Vector2): void {
    const sign = target === this.to ? 1 : -1
    const velocity = this.direction().scale(this.speed * sign)
    const body = this.body as Phaser.Physics.Arcade.Body
    body.setVelocity(velocity.x, velocity.y)
  }
}
