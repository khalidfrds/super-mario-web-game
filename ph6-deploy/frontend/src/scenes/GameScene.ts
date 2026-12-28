// src/scenes/GameScene.ts
// Main game scene — PH5: loadLevel() pattern for 3 levels
// ARCHITECTURE: GameScene stays alive during respawn AND level transitions

import Phaser from 'phaser'
import { Player } from '../objects/Player'
import { addText, setupCamera } from '../objects/ui'
import { puff } from '../objects/sprites'
import { Coin } from '../objects/Coin'
import { Goomba } from '../objects/Goomba'
import { Snake } from '../objects/Snake'
import { Mummy } from '../objects/Mummy'
import { DesertWorld } from '../objects/DesertWorld'
import { Koopa } from '../objects/Koopa'
import { QuestionBlock } from '../objects/QuestionBlock'
import { PowerUp } from '../objects/PowerUp'
import { Fireball } from '../objects/Fireball'
import { MovingPlatform } from '../objects/MovingPlatform'
import { Backdrop } from '../objects/Backdrop'
import { Boss } from '../objects/Boss'
import { BossBar } from '../objects/BossBar'
import { VirtualDpad } from '../objects/VirtualDpad'
import { SoundManager } from '../audio/SoundManager'
import { LEVELS } from '../data/levels'
import { loadGame, saveLevelStart, saveLifeLost, clearGame, getBestScore, recordScore } from '../data/storage'
import { BossData, PlayerPower } from '../types'
import { GameState, resetGameState } from '../data/GameState'
import {
  GAME_HEIGHT,
  PLAYER_START_X,
  PLAYER_START_Y,
  DEATH_BOUNDARY_OFFSET,
  CAMERA_DEADZONE_WIDTH,
  DEATH_RESTART_DELAY_MS,
  COIN_SCORE,
  GOOMBA_STOMP_SCORE,
  KOOPA_STOMP_SCORE,
  KOOPA_SHELL_KILL_SCORE,
  STOMP_THRESHOLD,
  HUD_INIT_DELAY_MS,
  LEVEL_COMPLETE_SCORE,
  ALL_COINS_BONUS,
  LIFE_BONUS_SCORE,
  LAST_LEVEL_INDEX,
  LEVEL_TRANSITION_DELAY_MS,
  CHECKPOINT_LINE_WIDTH,
  CHECKPOINT_LINE_HEIGHT,
  FLAGPOLE_HITBOX_W,
  FLAGPOLE_HITBOX_H,
  BLINK_PHASE_MODULO,
  CHECKPOINT_ZONE_WIDTH_MULTIPLIER,
  NEXT_LEVEL_OFFSET,
  LIVES_MAX,
  COINS_PER_LIFE,
  BONUS_KILL_SCORE,
  FIREBALL_MAX,
  TILE_SIZE,
  BOSS_ORB_RADIUS,
  BOSS_DIZZY_MS,
  ART_SCALE,
  BOSS_ORB_SPEED,
  BOSS_ORB_HEIGHT,
  BOSS_ORB_LIFETIME_MS,
  BOSS_STOMP_DAMAGE,
  BOSS_FIRE_DAMAGE,
  BOSS_STOMP_THRESHOLD,
  BOSS_STOMP_BOUNCE_VELOCITY,
  BOSS_SCORE,
  BOSS_GATE_TILES,
  BOSS_GATE_OPEN_MS,
  BOSS_DEATH_MS,
  BOSS_SHAKE_MS,
  BOSS_SHAKE_INTENSITY,
  POPUP_RISE,
  POPUP_DURATION_MS,
  POPUP_FONT_SIZE,
  HINT_X,
  HINT_Y,
  HINT_FONT_SIZE,
  HINT_TEXT_DESKTOP,
  HINT_TEXT_MOBILE,
  DIAMOND_SCORE,
  GAME_WIDTH,
  UI_ACCENT_COLOR,
  FOREGROUND_DEPTH,
  RUN_TEXT_DESKTOP,
  RUN_TEXT_MOBILE,
  RUN_WARNING_Y,
  RUN_WARNING_FONT_SIZE,
  RUN_WARNING_MS,
  CHASE_SHAKE_MS,
  CHASE_SHAKE_INTENSITY,
  CENTER_ORIGIN,
  SOUND_MANAGER_KEY,
  MUSIC_BOSS
} from '../data/gameConfig'

type Enemy = Goomba | Koopa | Snake

export class GameScene extends Phaser.Scene {
  // Player — created once in create(), persists across levels
  private player!: Player
  private dpad!: VirtualDpad
  private isMobile: boolean = false

  // Personal best when this run began, to tell whether the run beat it
  private bestBeforeRun: number = 0

  // Level runtime groups — destroyed and recreated per loadLevel()
  private platforms!: Phaser.Physics.Arcade.StaticGroup
  private movingPlatforms: MovingPlatform[] = []
  private backdrop: Backdrop | null = null
  private hint: Phaser.GameObjects.Text | null = null
  private coins!: Phaser.Physics.Arcade.StaticGroup
  private coinObjects: Coin[] = []
  private enemies!: Phaser.Physics.Arcade.Group
  private enemyObjects: (Enemy)[] = []
  private questionBlocks!: Phaser.Physics.Arcade.StaticGroup
  private questionBlockObjects: QuestionBlock[] = []
  private powerUps!: Phaser.Physics.Arcade.Group
  private fireballs!: Phaser.Physics.Arcade.Group

  // Castle boss — present only on levels that define one
  private boss: Boss | null = null
  private desert: DesertWorld | null = null
  private diamondScored: boolean = false
  private bossBar: BossBar | null = null
  private bossGate: Phaser.GameObjects.Image[] = []
  private bossGateBlock: Phaser.GameObjects.Zone | null = null
  private bossOrbs: Phaser.Physics.Arcade.Group | null = null

  // PH5: Checkpoint
  private checkpointActivated: boolean = false
  private checkpointX: number = 0
  private checkpointZone: Phaser.GameObjects.Zone | null = null
  private checkpointVisual: Phaser.GameObjects.Image | null = null

  // PH5: Flagpole
  private flagpoleZone: Phaser.GameObjects.Zone | null = null
  private flagpoleSprite: Phaser.GameObjects.Image | null = null
  private flagpoleTriggered: boolean = false

  // PH5: Level transition state
  private isLevelCompleting: boolean = false
  private pendingLevelTransition: boolean = false
  private levelTotalCoins: number = 0
  // Enemies that already gave points — respawned ones do not score again
  private scoredEnemies: Set<Enemy> = new Set()

  // Death / respawn state
  private respawnTimer: Phaser.Time.TimerEvent | null = null
  private isGameOver: boolean = false
  private isDying: boolean = false

  // Pause key
  private pauseKey: Phaser.Input.Keyboard.Key | null = null

  // PH6: SoundManager — resolved from registry
  private soundManager: SoundManager | null = null

  constructor() {
    super({ key: 'GameScene' })
  }

  create(data?: { restart?: boolean; continue?: boolean }): void {
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.shutdown, this)

    if (data?.restart) {
      resetGameState()
    }
    const save = data?.continue ? loadGame() : null
    if (save) {
      resetGameState()
      GameState.currentLevelIndex = save.levelIndex
      GameState.score = save.score
      GameState.coins = save.coins
      GameState.lives = save.lives
    }
    this.bestBeforeRun = getBestScore()

    this.isMobile = this.registry.get('isMobile') as boolean
    setupCamera(this)
    // After the physics has moved the player
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.followPlayer, this)

    // Player — created once, persists across loadLevel calls
    this.player = new Player(this, PLAYER_START_X, PLAYER_START_Y)

    // D-pad — created once
    this.dpad = new VirtualDpad(this, this.isMobile)

    // Pause key — ESC
    if (this.input.keyboard) {
      this.pauseKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC)
    }

    // PH6: Resolve SoundManager from registry — tech contract 6.2 step 1
    this.soundManager = this.registry.get(SOUND_MANAGER_KEY) as SoundManager || null

    // Launch HUD
    if (!this.scene.isActive('HUDScene')) {
      this.scene.launch('HUDScene')
    }

    // Load first level (or current level on restart)
    this.loadLevel(GameState.currentLevelIndex, save?.power)
  }

  // ══════════════════════════════════════════════════════════════════════
  // LOAD LEVEL — tech contract 4.7 + scene checklist section 6
  // ══════════════════════════════════════════════════════════════════════
  loadLevel(levelIndex: number, savedPower?: PlayerPower): void {
    // Step 1: validate target level
    if (levelIndex < 0 || levelIndex >= LEVELS.length) {
      return
    }

    // Step 2-4: reset transition flags and checkpoint state
    GameState.currentLevelIndex = levelIndex
    this.isLevelCompleting = false
    this.pendingLevelTransition = false
    this.flagpoleTriggered = false
    this.checkpointActivated = false
    this.checkpointX = 0
    this.isGameOver = false
    this.isDying = false
    this.respawnTimer = null

    // Step 5: reset per-level coin counter
    GameState.levelCoinsCollected = 0
    this.scoredEnemies.clear()

    // Step 6: clear level-specific timers/events
    this.time.removeAllEvents()

    // Step 7: destroy old runtime groups and objects
    this.destroyLevelObjects()

    // Step 8: remove old collider/overlap listeners
    this.physics.world.colliders.destroy()

    const level = LEVELS[levelIndex]
    this.levelTotalCoins = level.coins.length

    // Step 9-10: setup background and world bounds
    this.cameras.main.setBackgroundColor(level.bgColor)
    this.physics.world.setBounds(0, 0, level.width, GAME_HEIGHT + DEATH_BOUNDARY_OFFSET)

    // Step 11: recreate platforms
    this.platforms = this.physics.add.staticGroup()
    level.platforms.forEach((p) => {
      const tile = this.platforms.create(p.x, p.y, p.tileType + 'Tiles', p.frame) as Phaser.Physics.Arcade.Sprite
      // Grass rises above the body. x and y stay in the middle of the body
      tile.setScale(ART_SCALE)
      tile.setOrigin(CENTER_ORIGIN, 1 - TILE_SIZE * CENTER_ORIGIN / tile.displayHeight).refreshBody()
      ;(tile.body as Phaser.Physics.Arcade.StaticBody)
        .setSize(TILE_SIZE, TILE_SIZE, false).setOffset(0, tile.displayHeight - TILE_SIZE)
    })

    this.movingPlatforms = level.movingPlatforms.map((data) => new MovingPlatform(this, data))
    this.backdrop = new Backdrop(this, level.backdrop)

    if (levelIndex === 0 || level.hint) {
      const controls = this.isMobile ? HINT_TEXT_MOBILE : HINT_TEXT_DESKTOP
      const text = level.hint ?? controls
      this.hint = addText(this, HINT_X, HINT_Y, text, HINT_FONT_SIZE)
    }

    // Step 12: recreate coins
    this.coins = this.physics.add.staticGroup()
    this.coinObjects = []
    level.coins.forEach((c) => {
      const coin = new Coin(this, c.x, c.y)
      this.coins.add(coin)
      this.coinObjects.push(coin)
    })

    // Step 13: recreate enemies
    this.enemies = this.physics.add.group()
    this.enemyObjects = []
    level.enemies.forEach((e) => {
      if (e.type === 'goomba') {
        const goomba = new Goomba(this, e.x, e.y)
        this.enemies.add(goomba)
        this.enemyObjects.push(goomba)
      } else if (e.type === 'koopa') {
        const koopa = new Koopa(this, e.x, e.y)
        this.enemies.add(koopa)
        this.enemyObjects.push(koopa)
      } else {
        const enemy = e.type === 'snake' ? new Snake(this, e.x) : new Mummy(this, e.x, e.y)
        this.enemies.add(enemy)
        this.enemyObjects.push(enemy)
      }
    })
    // Re-apply patrol velocities (Architecture Decision 9)
    this.enemyObjects.forEach((enemy) => { enemy.resetEnemy() })

    // Step 14: recreate questionBlocks
    this.questionBlocks = this.physics.add.staticGroup()
    this.questionBlockObjects = []
    this.powerUps = this.physics.add.group()
    this.fireballs = this.physics.add.group()

    level.questionBlocks.forEach((qb) => {
      const block = new QuestionBlock(this, qb.x, qb.y, qb.content)
      this.questionBlocks.add(block)
      this.questionBlockObjects.push(block)
      block.setPowerUpsGroup(this.powerUps)
    })

    // Step 15: recreate checkpoint
    this.createCheckpoint(level.checkpointX)

    // Step 16: recreate flagpole
    this.createFlagpole(level.flagX)

    this.createBoss(level.boss)
    this.diamondScored = false
    if (level.desert) {
      this.desert = new DesertWorld(this, level.desert, this.player, this.platforms, {
        onTreasure: () => { this.handleTreasure() },
        onChase: () => { this.soundManager?.playMusic(MUSIC_BOSS) },
        onRumble: () => {
          this.cameras.main.shake(CHASE_SHAKE_MS, CHASE_SHAKE_INTENSITY)
          this.soundManager?.playRumble()
        },
        onEscape: () => { this.soundManager?.playMusic(level.music) }
      })
    }

    // Step 17-18: register colliders and overlaps in correct order
    this.registerPhysics()

    // Step 19: reset player to level start, keeping the power from the previous level
    const power = savedPower ?? this.player.getPower()
    this.player.resetPlayer(PLAYER_START_X, PLAYER_START_Y)
    this.player.setPower(power)
    this.player.setOnIce(level.slippery === true)
    saveLevelStart(power)
    recordScore(GameState.score)
    this.player.activateSpawnProtection()

    // Step 20: the camera starts from the left edge
    this.cameras.main.setScroll(0, 0)

    // Step 21-22: Score and Lives unchanged (carried over via GameState)

    // Step 24: rebind events via off/on pattern
    this.bindEvents()

    // Emit state to HUD for new level
    this.time.delayedCall(HUD_INIT_DELAY_MS, () => {
      this.events.emit('scoreChanged', GameState.score)
      this.events.emit('coinsChanged', GameState.coins)
      this.events.emit('livesChanged', GameState.lives)
      this.events.emit('timerReset')
    })

    // PH6: Start music after level setup — tech contract 4.12
    // Guard: if music already playing → return (handled inside SoundManager)
    if (this.soundManager) {
      this.soundManager.playMusic(level.music)
    }
  }

  // ══════════════════════════════════════════════════════════════════════
  // HELPERS: create checkpoint & flagpole
  // ══════════════════════════════════════════════════════════════════════

  private createCheckpoint(cpX: number): void {
    if (cpX <= 0) {
      this.checkpointZone = null
      this.checkpointVisual = null
      return
    }

    this.checkpointVisual = this.add.image(cpX, GAME_HEIGHT - TILE_SIZE, 'lantern', 0)
      .setOrigin(CENTER_ORIGIN, 1).setScale(ART_SCALE)

    // Overlap zone for detection
    this.checkpointZone = this.add.zone(cpX, GAME_HEIGHT - CHECKPOINT_LINE_HEIGHT / BLINK_PHASE_MODULO, CHECKPOINT_LINE_WIDTH * CHECKPOINT_ZONE_WIDTH_MULTIPLIER, CHECKPOINT_LINE_HEIGHT)
    this.physics.add.existing(this.checkpointZone, true)
    const cpBody = this.checkpointZone.body as Phaser.Physics.Arcade.StaticBody
    cpBody.setSize(CHECKPOINT_LINE_WIDTH * CHECKPOINT_ZONE_WIDTH_MULTIPLIER, CHECKPOINT_LINE_HEIGHT, true)
    cpBody.updateFromGameObject()
  }

  private createFlagpole(fpX: number): void {
    if (fpX <= 0) {
      this.flagpoleZone = null
      this.flagpoleSprite = null
      return
    }

    // Visual: flagpole sprite
    this.flagpoleSprite = this.add.image(fpX, GAME_HEIGHT - TILE_SIZE, 'flag', 0)
      .setOrigin(CENTER_ORIGIN, 1).setScale(ART_SCALE)

    // Overlap zone
    this.flagpoleZone = this.add.zone(fpX, GAME_HEIGHT - FLAGPOLE_HITBOX_H / BLINK_PHASE_MODULO, FLAGPOLE_HITBOX_W, FLAGPOLE_HITBOX_H)
    this.physics.add.existing(this.flagpoleZone, true)
    const fpBody = this.flagpoleZone.body as Phaser.Physics.Arcade.StaticBody
    fpBody.setSize(FLAGPOLE_HITBOX_W, FLAGPOLE_HITBOX_H, true)
    fpBody.updateFromGameObject()
  }

  // ══════════════════════════════════════════════════════════════════════
  // PHYSICS REGISTRATION — tech contract section 2
  // ══════════════════════════════════════════════════════════════════════

  private registerPhysics(): void {
    // Colliders first — same order as PH4 tech contract
    this.physics.add.collider(this.player, this.platforms)
    this.physics.add.collider(this.player, this.movingPlatforms)
    this.physics.add.collider(this.enemies, this.platforms)
    this.physics.add.collider(this.player, this.questionBlocks, this.handleQuestionBlockHit, undefined, this)
    this.physics.add.collider(this.powerUps, this.platforms)
    this.physics.add.collider(this.powerUps, this.questionBlocks)
    this.physics.add.collider(this.fireballs, this.platforms)
    this.physics.add.collider(this.fireballs, this.questionBlocks)
    this.physics.add.collider(this.fireballs, this.movingPlatforms)
    this.physics.add.overlap(this.fireballs, this.enemies, this.handleFireballHit, undefined, this)

    // Overlaps — mushroom BEFORE enemy so collection + spawn protection fires first
    this.physics.add.overlap(this.player, this.powerUps, this.handlePowerUpCollect, undefined, this)
    this.physics.add.overlap(this.player, this.coins, this.collectCoin, undefined, this)
    this.physics.add.overlap(this.player, this.enemies, this.handlePlayerEnemyOverlap, undefined, this)

    // PH3: Shell-enemy
    this.physics.add.overlap(this.enemies, this.enemies, this.handleEnemyEnemyOverlap, undefined, this)

    this.registerBossPhysics()
    this.desert?.registerPhysics(this.enemies, this.fireballs)

    // PH5 new overlaps — checkpoint and flagpole
    if (this.checkpointZone) {
      this.physics.add.overlap(this.player, this.checkpointZone, this.handleCheckpointActivate, undefined, this)
    }
    if (this.flagpoleZone) {
      this.physics.add.overlap(this.player, this.flagpoleZone, this.handleFlagpoleTrigger, undefined, this)
    }
  }

  // ══════════════════════════════════════════════════════════════════════
  // EVENTS — off/on pattern (Architecture Decision 10)
  // ══════════════════════════════════════════════════════════════════════

  private bindEvents(): void {
    this.events.off('playerDied')
    this.events.off('playerDamaged')
    this.events.off('timerExpired')
    this.events.off('blockCoinCollected')
    this.events.off('playerJumped')
    this.events.off('pauseRequested')
    this.events.off('playerFired')
    this.events.off('bossSpit')
    this.events.off('bossLanded')

    this.events.on('playerDied', this.handlePlayerDeath, this)
    this.events.on('playerDamaged', this.handlePlayerDamaged, this)
    this.events.on('timerExpired', this.handleTimerExpired, this)
    this.events.on('blockCoinCollected', this.handleBlockCoinCollected, this)
    this.events.on('playerJumped', this.handlePlayerJumped, this)
    this.events.on('pauseRequested', this.doPause, this)
    this.events.on('playerFired', this.handlePlayerFired, this)
    this.events.on('bossSpit', this.handleBossSpit, this)
    this.events.on('bossLanded', this.shakeCamera, this)
  }

  // ══════════════════════════════════════════════════════════════════════
  // DESTROY OLD LEVEL OBJECTS — tech contract 4.7 step 7
  // ══════════════════════════════════════════════════════════════════════

  private destroyLevelObjects(): void {
    // Tweens outlive their targets and would crash on a destroyed body
    this.tweens.killTweensOf([...this.coinObjects, ...this.questionBlockObjects])
    this.killPowerUpTweens()
    this.tweens.killTweensOf(this.enemyObjects)
    this.destroyBoss()
    this.desert?.destroy()
    this.desert = null

    this.platforms?.destroy(true)
    this.movingPlatforms.forEach((platform) => { platform.destroy() })
    this.movingPlatforms = []
    this.backdrop?.destroy()
    this.backdrop = null
    this.hint?.destroy()
    this.hint = null
    this.coins?.destroy(true)
    this.enemies?.destroy(true)
    this.questionBlocks?.destroy(true)
    this.powerUps?.destroy(true)
    this.fireballs?.destroy(true)

    this.coinObjects = []
    this.enemyObjects = []
    this.questionBlockObjects = []

    // Destroy checkpoint
    if (this.checkpointVisual) { this.checkpointVisual.destroy(); this.checkpointVisual = null }
    if (this.checkpointZone) { this.checkpointZone.destroy(); this.checkpointZone = null }

    // Destroy flagpole
    if (this.flagpoleSprite) { this.flagpoleSprite.destroy(); this.flagpoleSprite = null }
    if (this.flagpoleZone) { this.flagpoleZone.destroy(); this.flagpoleZone = null }
  }

  // ══════════════════════════════════════════════════════════════════════
  // CASTLE BOSS
  // ══════════════════════════════════════════════════════════════════════

  private createBoss(data: BossData | null): void {
    if (!data) { return }
    this.boss = new Boss(this, data)
    this.bossBar = new BossBar(this)
    this.bossOrbs = this.physics.add.group({ allowGravity: false })
    for (let row = 0; row < BOSS_GATE_TILES; row++) {
      const y = GAME_HEIGHT - TILE_SIZE * (row + 1) - TILE_SIZE * CENTER_ORIGIN
      this.bossGate.push(this.add.image(data.gateX, y, 'gate').setScale(ART_SCALE))
    }
    // One tall body: a player could climb the seams between separate stones and skip the fight
    this.bossGateBlock = this.add.zone(data.gateX, -TILE_SIZE, TILE_SIZE, GAME_HEIGHT * 2)
    this.physics.add.existing(this.bossGateBlock, true)
  }

  // ══════════════════════════════════════════════════════════════════════
  // DESERT
  // ══════════════════════════════════════════════════════════════════════

  private handleTreasure(): void {
    // Silence before the boulder comes
    this.soundManager?.stopMusic()
    this.soundManager?.playCoin()
    this.showRunWarning()
    // Taken again after a respawn, but scores once
    if (this.diamondScored) { return }
    this.diamondScored = true
    GameState.score += DIAMOND_SCORE
    this.events.emit('scoreChanged', GameState.score)
    this.showPopup(this.player.x, this.player.y, '+' + DIAMOND_SCORE)
  }

  private showRunWarning(): void {
    const warning = addText(
      this, GAME_WIDTH * CENTER_ORIGIN, RUN_WARNING_Y, this.isMobile ? RUN_TEXT_MOBILE : RUN_TEXT_DESKTOP,
      RUN_WARNING_FONT_SIZE, UI_ACCENT_COLOR
    ).setScrollFactor(0).setDepth(FOREGROUND_DEPTH + 1)
    this.tweens.add({
      targets: warning, alpha: 0, delay: RUN_WARNING_MS, duration: POPUP_DURATION_MS,
      onComplete: () => { warning.destroy() }
    })
  }

  private updateDesert(delta: number): void {
    if (!this.desert) { return }
    if (this.desert.isPastRoomEntrance()) {
      this.checkpointActivated = true
      this.checkpointX = this.desert.getRoomX()
    }
    this.desert.update(delta)
  }

  private registerBossPhysics(): void {
    if (!this.boss || !this.bossGateBlock || !this.bossOrbs) { return }
    this.physics.add.collider(this.boss, this.platforms)
    this.physics.add.collider(this.player, this.bossGateBlock)
    this.physics.add.collider(this.fireballs, this.bossGateBlock)
    this.physics.add.overlap(this.player, this.boss, this.handlePlayerBossOverlap, undefined, this)
    this.physics.add.overlap(this.player, this.bossOrbs, () => { this.player.takeDamage() })
    // With a single sprite and a group, Phaser passes the sprite first
    this.physics.add.overlap(this.boss, this.fireballs, (_boss, ball) => {
      if (!this.boss?.isFighting()) { return }
      ball.destroy()
      this.hitBoss(BOSS_FIRE_DAMAGE)
    })
  }

  private updateBoss(delta: number): void {
    const data = LEVELS[GameState.currentLevelIndex].boss
    if (!this.boss || !data) { return }

    if (this.boss.getState() === 'idle' && this.player.x >= data.arenaX) {
      this.boss.startFight()
      this.soundManager?.playMusic(MUSIC_BOSS)
      // The arena entrance becomes the respawn point
      this.checkpointActivated = true
      this.checkpointX = data.arenaX
    }
    this.boss.updateBoss(delta, this.player.x)
    this.bossBar?.update(this.boss.isFighting(), this.boss.getHp())
  }

  private handlePlayerBossOverlap(): void {
    if (!this.boss?.isFighting() || this.isDying || this.isLevelCompleting) { return }
    const pBody = this.player.body as Phaser.Physics.Arcade.Body
    const bBody = this.boss.body as Phaser.Physics.Arcade.Body

    if (pBody.velocity.y >= 0 && pBody.bottom <= bBody.top + BOSS_STOMP_THRESHOLD) {
      this.player.applyStompBounce(BOSS_STOMP_BOUNCE_VELOCITY)
      this.hitBoss(BOSS_STOMP_DAMAGE)
    } else if (this.player.isStarActive()) {
      this.hitBoss(BOSS_FIRE_DAMAGE)
    } else if (this.boss.getState() !== 'hurt') {
      this.player.takeDamage()
    }
  }

  private hitBoss(damage: number): void {
    if (!this.boss?.takeHit(damage, this.player.x)) { return }
    this.soundManager?.playStomp()
    this.shakeCamera()
    if (this.boss.getState() === 'dead') { this.handleBossDefeated(this.boss) }
  }

  private handleBossDefeated(boss: Boss): void {
    GameState.score += BOSS_SCORE
    this.events.emit('scoreChanged', GameState.score)
    this.showPopup(boss.x, boss.y, '+' + BOSS_SCORE)
    this.soundManager?.playMusic(LEVELS[GameState.currentLevelIndex].music)
    this.bossOrbs?.clear(true, true)
    this.tweens.add({
      targets: boss, alpha: 0, delay: BOSS_DIZZY_MS, duration: BOSS_DEATH_MS
    })

    // Open the way to the flag
    this.bossGateBlock?.destroy()
    this.bossGateBlock = null
    this.tweens.add({
      targets: this.bossGate, y: '+=' + TILE_SIZE * BOSS_GATE_TILES, alpha: 0, duration: BOSS_GATE_OPEN_MS
    })
  }

  private handleBossSpit(x: number, groundY: number, direction: number): void {
    if (!this.bossOrbs) { return }
    const orb = this.bossOrbs.create(x, groundY - BOSS_ORB_HEIGHT, 'bubble') as Phaser.Physics.Arcade.Sprite
    orb.setScale(ART_SCALE)
    const radius = BOSS_ORB_RADIUS / ART_SCALE
    orb.setCircle(radius, orb.width * CENTER_ORIGIN - radius, orb.height * CENTER_ORIGIN - radius)
    orb.setVelocityX(direction * BOSS_ORB_SPEED)
    this.time.delayedCall(BOSS_ORB_LIFETIME_MS, () => { orb.destroy() })
  }

  private shakeCamera(): void {
    this.cameras.main.shake(BOSS_SHAKE_MS, BOSS_SHAKE_INTENSITY)
  }

  private destroyBoss(): void {
    if (this.boss) { this.tweens.killTweensOf(this.boss) }
    this.tweens.killTweensOf(this.bossGate)
    this.boss?.destroy()
    this.bossBar?.destroy()
    this.bossGate.forEach((stone) => { stone.destroy() })
    this.bossGateBlock?.destroy()
    this.bossOrbs?.destroy(true)
    this.boss = null
    this.bossBar = null
    this.bossGate = []
    this.bossGateBlock = null
    this.bossOrbs = null
  }

  private killPowerUpTweens(): void {
    // The group is already gone when the scene itself is shutting down
    if (this.powerUps?.children) {
      this.tweens.killTweensOf(this.powerUps.getChildren())
    }
  }

  // ══════════════════════════════════════════════════════════════════════
  // UPDATE LOOP
  // ══════════════════════════════════════════════════════════════════════

  update(time: number, delta: number): void {
    // World scenery keeps moving during the death animation
    this.movingPlatforms.forEach((platform) => { platform.update() })

    if (this.isGameOver || this.isDying || this.isLevelCompleting) {
      return
    }

    // PH5: Pause key check
    if (this.pauseKey && Phaser.Input.Keyboard.JustDown(this.pauseKey)) {
      this.doPause()
      return
    }

    this.player.setDpadState(
      this.dpad.leftPressed,
      this.dpad.rightPressed,
      this.dpad.jumpPressed,
      this.dpad.firePressed
    )
    this.player.setInQuicksand(this.desert?.isInQuicksand() ?? false)
    this.player.update(time, delta)
    this.dpad.setFireAvailable(this.player.getPower() === 'fire')

    // Copy the list: a fireball may destroy itself while updating
    this.fireballs.getChildren().slice().forEach((ball) => { ball.update(time, delta) })

    // Update enemies
    this.enemyObjects.forEach((enemy) => {
      if (enemy.active) { enemy.update(time, delta, this.player.x) }
    })

    this.updateBoss(delta)
    this.updateDesert(delta)

    // Update power-ups
    this.powerUps.getChildren().forEach((child) => {
      const item = child as PowerUp
      if (item.active) { item.update(time, delta) }
    })
  }

  // The player moves freely in the middle of the screen, then the camera goes along
  private followPlayer(): void {
    const camera = this.cameras.main
    const freedom = CAMERA_DEADZONE_WIDTH * CENTER_ORIGIN
    const middle = camera.scrollX + GAME_WIDTH * CENTER_ORIGIN
    const target = Phaser.Math.Clamp(middle, this.player.x - freedom, this.player.x + freedom)
    const end = LEVELS[GameState.currentLevelIndex].width - GAME_WIDTH
    camera.setScroll(Phaser.Math.Clamp(target - GAME_WIDTH * CENTER_ORIGIN, 0, end), 0)
    this.backdrop?.update()
  }

  // ══════════════════════════════════════════════════════════════════════
  // PH5: PAUSE — tech contract 4.3 / 4.4
  // ══════════════════════════════════════════════════════════════════════

  private doPause(): void {
    if (this.isLevelCompleting || this.isDying || this.isGameOver) { return }
    if (this.scene.isActive('PauseScene')) { return }

    // Releases are not delivered while paused — clear held input now
    this.dpad.release()
    this.input.keyboard?.resetKeys()

    // PH6: Pause music before launching PauseScene — tech contract 4.13
    if (this.soundManager) {
      this.soundManager.pauseMusic()
    }

    this.scene.launch('PauseScene')
    // HUD owns the level timer, so it must stop too
    this.scene.pause('HUDScene')
    this.scene.pause()
  }

  // ══════════════════════════════════════════════════════════════════════
  // PH5: FLAGPOLE — tech contract 4.1
  // ══════════════════════════════════════════════════════════════════════

  private handleFlagpoleTrigger(): void {
    // Guards per tech contract 4.1
    if (this.flagpoleTriggered) { return }
    if (this.isLevelCompleting) { return }
    if (this.pendingLevelTransition) { return }

    this.isLevelCompleting = true
    this.pendingLevelTransition = true
    this.flagpoleTriggered = true
    this.flagpoleSprite?.setFrame(1)

    // Stop player movement
    this.player.setVelocityX(0)

    // Apply level complete score
    GameState.score += LEVEL_COMPLETE_SCORE

    // Check all-coins bonus
    if (GameState.levelCoinsCollected >= this.levelTotalCoins) {
      GameState.score += ALL_COINS_BONUS
    }

    const isFinalLevel = GameState.currentLevelIndex >= LAST_LEVEL_INDEX

    // If final level, apply life bonus
    if (isFinalLevel) {
      GameState.score += LIFE_BONUS_SCORE * GameState.lives
    }

    this.events.emit('scoreChanged', GameState.score)
    this.events.emit('timerStop')

    // Delay before transition. scene.pause() goes INSIDE the callback —
    // a paused scene's timers don't tick, so the callback would never fire.
    // isLevelCompleting=true already blocks gameplay in update().
    this.time.delayedCall(LEVEL_TRANSITION_DELAY_MS, () => {
      this.scene.pause()

      if (isFinalLevel) {
        // PH6: Stop music before WinScene — tech contract 4.16
        if (this.soundManager) {
          this.soundManager.stopMusic()
        }

        clearGame()
        recordScore(GameState.score)

        // Launch WinScene
        this.scene.launch('WinScene', {
          isRecord: GameState.score > this.bestBeforeRun,
          score: GameState.score,
          lives: GameState.lives
        })
      } else {
        // Launch LevelCompleteScene
        const nextIdx = GameState.currentLevelIndex + NEXT_LEVEL_OFFSET
        this.scene.launch('LevelCompleteScene', {
          score: GameState.score,
          lives: GameState.lives,
          nextLevelIndex: nextIdx,
          nextLevelName: LEVELS[nextIdx].name
        })
      }
    })
  }

  // ══════════════════════════════════════════════════════════════════════
  // PH5: CHECKPOINT — tech contract 4.2
  // ══════════════════════════════════════════════════════════════════════

  private handleCheckpointActivate(): void {
    if (this.checkpointActivated) { return }
    if (this.isLevelCompleting) { return }

    this.checkpointActivated = true
    this.checkpointX = LEVELS[GameState.currentLevelIndex].checkpointX

    // The lantern lights up
    this.checkpointVisual?.setFrame(1)
  }

  // ══════════════════════════════════════════════════════════════════════
  // COIN COLLECTION
  // ══════════════════════════════════════════════════════════════════════

  private collectCoin(
    _playerObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile,
    coinObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile
  ): void {
    const coin = coinObj as Coin
    coin.collect()

    this.addCoin()

    // PH6: Sound — tech contract 4.8
    if (this.soundManager) {
      this.soundManager.playCoin()
    }
  }

  private addCoin(): void {
    GameState.score += COIN_SCORE
    GameState.coins++
    GameState.levelCoinsCollected++

    if (GameState.coins % COINS_PER_LIFE === 0) {
      if (GameState.lives < LIVES_MAX) {
        GameState.lives++
        this.events.emit('livesChanged', GameState.lives)
        this.showPopup(this.player.x, this.player.y, '+1 жизнь')
      } else {
        GameState.score += LIFE_BONUS_SCORE
        this.showPopup(this.player.x, this.player.y, '+' + LIFE_BONUS_SCORE)
      }
    }

    this.events.emit('scoreChanged', GameState.score)
    this.events.emit('coinsChanged', GameState.coins)
  }

  // Short text that floats up from a point in the world
  private showPopup(x: number, y: number, text: string): void {
    const popup = addText(this, x, y - POPUP_RISE, text, POPUP_FONT_SIZE)
    this.tweens.add({
      targets: popup,
      y: popup.y - POPUP_RISE,
      alpha: 0,
      duration: POPUP_DURATION_MS,
      onComplete: () => { popup.destroy() }
    })
  }

  private handlePlayerFired(x: number, y: number, direction: number): void {
    if (this.fireballs.getLength() >= FIREBALL_MAX) { return }
    const ball = new Fireball(this, x, y)
    this.fireballs.add(ball)
    ball.launch(direction)
  }

  private handleFireballHit(
    ballObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile,
    enemyObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile
  ): void {
    const ball = ballObj as Fireball
    const enemy = enemyObj as Enemy
    if (!ball.active || !enemy.active || enemy.getState() === 'dead') { return }
    ball.destroy()
    this.defeatEnemy(enemy)
  }

  // Fireball or star kill
  private defeatEnemy(enemy: Enemy): void {
    enemy.defeat()
    puff(this, enemy.x, enemy.y)
    this.awardEnemyScore(enemy, BONUS_KILL_SCORE)
    this.soundManager?.playStomp()
  }

  private handleBlockCoinCollected(): void {
    this.addCoin()

    // PH6: Sound — tech contract 4.8 (same for block coin)
    if (this.soundManager) {
      this.soundManager.playCoin()
    }
  }

  // ══════════════════════════════════════════════════════════════════════
  // PH4: QUESTION BLOCK HIT — body.blocked.up detection
  // ══════════════════════════════════════════════════════════════════════

  private handleQuestionBlockHit(
    playerObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile,
    blockObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile
  ): void {
    const player = playerObj as Player
    const block = blockObj as QuestionBlock

    if (block.getState() !== 'active') { return }
    const pBody = player.body as Phaser.Physics.Arcade.Body
    if (!pBody.blocked.up) { return }
    if (player.y <= block.y) { return }
    if (block.getIsBumping()) { return }

    block.hit()
  }

  // ══════════════════════════════════════════════════════════════════════
  // POWER-UP COLLECT
  // ══════════════════════════════════════════════════════════════════════

  private handlePowerUpCollect(
    playerObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile,
    itemObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile
  ): void {
    const item = itemObj as PowerUp
    if (item.getState() !== 'moving') { return }
    if (!item.active) { return }

    item.collect()
    const player = playerObj as Player
    const kind = item.getKind()
    if (kind === 'mushroom') {
      player.growBig()
    } else if (kind === 'flower') {
      player.setPower('fire')
    } else {
      player.startStar()
    }
    this.soundManager?.playCoin()
  }

  // ══════════════════════════════════════════════════════════════════════
  // PH3: ENEMY COMBAT (unchanged)
  // ══════════════════════════════════════════════════════════════════════

  private handlePlayerEnemyOverlap(
    playerObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile,
    enemyObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile
  ): void {
    const p = playerObj as Player
    const enemy = enemyObj as Enemy

    if (!enemy.active || this.isDying || this.isLevelCompleting) { return }

    const pBody = p.body as Phaser.Physics.Arcade.Body
    const eBody = enemy.body as Phaser.Physics.Arcade.Body

    if (enemy.getState() === 'dead') { return }
    if (p.isStarActive()) { this.defeatEnemy(enemy); return }
    if (enemy instanceof Koopa && enemy.isShellGraceActive()) { enemy.keepKickGrace(); return }
    if (enemy instanceof Koopa && enemy.getState() === 'in_shell') { enemy.kick(p.x); return }
    if (enemy instanceof Koopa && enemy.getState() === 'shell_sliding') { p.takeDamage(); return }

    const isStomp = pBody.velocity.y >= 0 &&
                    pBody.bottom <= eBody.top + STOMP_THRESHOLD

    if (isStomp) {
      p.applyStompBounce()
      enemy.stomp()
      this.awardEnemyScore(enemy, enemy instanceof Koopa ? KOOPA_STOMP_SCORE : GOOMBA_STOMP_SCORE)

      // PH6: Sound — tech contract 4.10
      if (this.soundManager) {
        this.soundManager.playStomp()
      }
    } else {
      p.takeDamage()
    }
  }

  // Each enemy scores once per level, otherwise dying would farm points
  private awardEnemyScore(enemy: Enemy, points: number): void {
    if (this.scoredEnemies.has(enemy)) { return }
    this.scoredEnemies.add(enemy)
    GameState.score += points
    this.showPopup(enemy.x, enemy.y, '+' + points)
    this.events.emit('scoreChanged', GameState.score)
  }

  private handleEnemyEnemyOverlap(
    enemyA: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile,
    enemyB: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile
  ): void {
    const a = enemyA as Enemy
    const b = enemyB as Enemy
    if (!a.active || !b.active) { return }

    let shell: Koopa | null = null
    let target: Enemy | null = null

    if (a instanceof Koopa && a.getState() === 'shell_sliding') { shell = a; target = b }
    else if (b instanceof Koopa && b.getState() === 'shell_sliding') { shell = b; target = a }

    if (!shell || !target || shell === target) { return }

    if (target instanceof Goomba && target.getState() === 'patrolling') {
      target.stomp()
      this.awardEnemyScore(target, KOOPA_SHELL_KILL_SCORE)
    } else if (target instanceof Koopa && target.getState() === 'patrolling') {
      target.forceIntoShell()
    }
  }

  // ══════════════════════════════════════════════════════════════════════
  // DAMAGE / DEATH / RESPAWN
  // ══════════════════════════════════════════════════════════════════════

  private handlePlayerDamaged(): void {
    if (this.isDying || this.isGameOver || this.isLevelCompleting) { return }
    if (this.respawnTimer) { return }

    this.events.emit('timerStop')
    GameState.lives--
    saveLifeLost()
    recordScore(GameState.score)
    this.events.emit('livesChanged', GameState.lives)

    // PH6: Die sound — tech contract 4.11
    if (this.soundManager) {
      this.soundManager.playDie()
    }

    if (GameState.lives <= 0) {
      this.isGameOver = true
      this.player.die()

      // PH6: Stop music on GameOver — tech contract 4.15
      if (this.soundManager) {
        this.soundManager.stopMusic()
      }

      this.respawnTimer = this.time.delayedCall(DEATH_RESTART_DELAY_MS, () => {
        this.respawnTimer = null
        this.scene.stop('HUDScene')
        this.scene.start('GameOverScene', {
          score: GameState.score,
          isRecord: GameState.score > this.bestBeforeRun
        })
      })
    } else {
      this.doRespawn()
    }
  }

  private handleTimerExpired(): void {
    if (this.isGameOver || this.isDying || this.isLevelCompleting) { return }
    this.player.die()
  }

  // PH6: Jump sound — tech contract 4.9
  private handlePlayerJumped(): void {
    if (this.soundManager) {
      this.soundManager.playJump()
    }
  }

  private handlePlayerDeath(): void {
    if (this.respawnTimer || this.isDying) { return }

    this.isDying = true
    this.events.emit('timerStop')
    GameState.lives--
    saveLifeLost()
    recordScore(GameState.score)
    this.events.emit('livesChanged', GameState.lives)

    // PH6: Die sound — tech contract 4.11
    if (this.soundManager) {
      this.soundManager.playDie()
    }

    if (GameState.lives <= 0) {
      this.isGameOver = true

      // PH6: Stop music on GameOver — tech contract 4.15
      if (this.soundManager) {
        this.soundManager.stopMusic()
      }

      this.respawnTimer = this.time.delayedCall(DEATH_RESTART_DELAY_MS, () => {
        this.respawnTimer = null
        this.scene.stop('HUDScene')
        this.scene.start('GameOverScene', {
          score: GameState.score,
          isRecord: GameState.score > this.bestBeforeRun
        })
      })
    } else {
      this.respawnTimer = this.time.delayedCall(DEATH_RESTART_DELAY_MS, () => {
        this.respawnTimer = null
        this.isDying = false
        this.doRespawn()
      })
    }
  }

  // PH5: respawn uses checkpoint position if activated (tech contract 4.8/4.9)
  private doRespawn(): void {
    const respawnX = this.checkpointActivated ? this.checkpointX : PLAYER_START_X

    this.player.resetPlayer(respawnX, PLAYER_START_Y)
    this.player.activateSpawnProtection()

    // Collected coins stay collected (score is kept, so respawning them would farm points)

    this.boss?.resetBoss()
    if (this.desert) {
      this.desert.reset()
      this.soundManager?.playMusic(LEVELS[GameState.currentLevelIndex].music)
    }
    this.bossOrbs?.clear(true, true)

    // Reset enemies
    this.enemyObjects.forEach((enemy) => { enemy.resetEnemy() })

    // Destroy power-ups and fireballs
    this.killPowerUpTweens()
    this.powerUps.clear(true, true)
    this.fireballs.clear(true, true)

    // Refill power-up blocks; used coin blocks stay empty
    this.questionBlockObjects.forEach((block) => {
      if (block.getContent() !== 'coin') { block.resetBlock() }
    })

    // Reset timer
    this.events.emit('timerReset')
  }

  // ══════════════════════════════════════════════════════════════════════
  // SHUTDOWN — tech contract section 6 shutdown checklist
  // ══════════════════════════════════════════════════════════════════════

  shutdown(): void {
    this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.followPlayer, this)
    this.events.off('playerDied', this.handlePlayerDeath, this)
    this.events.off('playerDamaged', this.handlePlayerDamaged, this)
    this.events.off('timerExpired', this.handleTimerExpired, this)
    this.events.off('blockCoinCollected', this.handleBlockCoinCollected, this)
    this.events.off('playerJumped', this.handlePlayerJumped, this)
    this.events.off('pauseRequested', this.doPause, this)
    this.events.off('playerFired', this.handlePlayerFired, this)
    this.events.off('bossSpit', this.handleBossSpit, this)
    this.events.off('bossLanded', this.shakeCamera, this)

    // PH6: Stop music on scene shutdown — tech contract 6.2 step 8
    if (this.soundManager) {
      this.soundManager.stopMusic()
    }

    this.input.keyboard?.removeAllKeys()
    this.input.removeAllListeners()
    this.time.removeAllEvents()
    this.destroyLevelObjects()
    // Phaser has already torn down the physics world by the time this runs
    this.physics.world?.removeAllListeners()
    if (this.dpad) { this.dpad.destroy() }
  }
}
