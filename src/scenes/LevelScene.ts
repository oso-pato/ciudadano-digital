import Phaser from 'phaser';
import { buildLevelBackground } from '../assets/EnvironmentFactory';
import { SoundFX } from '../audio/SoundFX';
import { LEVELS } from '../data/levels';
import { spawnBurst, spawnFloatingText, spawnShockwaveRing } from '../effects/GameJuice';
import { Minion } from '../entities/Minion';
import { Player } from '../entities/Player';
import { createBoostPads, type BoostPadManager } from '../entities/BoostPad';
import { createStampPresses, type StampPressManager } from '../entities/StampPress';
import type { BaseBoss } from '../entities/bosses/BaseBoss';
import { RegistrySealBoss } from '../entities/bosses/RegistrySealBoss';
import { TaxMonsterBoss } from '../entities/bosses/TaxMonsterBoss';
import type { GameStatus, LevelDefinition, LevelId } from '../types/game';
import type { LevelSceneData } from '../utils/fullRun';
import { buildLevelGeometry, triggerTemporaryPlatform } from './LevelBuilders';
import { bindLevelHotkeys, resolveBossVictory, sweepExpiredProjectiles } from './LevelFlow';
import { emitLevelTelemetry } from './LevelTelemetry';

export class LevelScene extends Phaser.Scene {
  private levelDef!: LevelDefinition;
  private status: GameStatus = 'playing';
  private elapsedMs = 0;
  private tokensCollected = 0;
  private frontShieldBlocks = 0;
  private stampPresses?: StampPressManager;
  private boostPads?: BoostPadManager;
  private fullRun = false;
  private accumulatedMs = 0;
  private fullRunCompleted = false;
  private advanceTimer?: Phaser.Time.TimerEvent;

  private player!: Player;
  private boss!: BaseBoss;
  private minions: Minion[] = [];
  private minionsGroup!: Phaser.Physics.Arcade.Group;

  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private tempPlatforms!: Phaser.Physics.Arcade.StaticGroup;
  private slowZones!: Phaser.Physics.Arcade.StaticGroup;
  private spikeZones!: Phaser.Physics.Arcade.StaticGroup;
  private playerShots!: Phaser.Physics.Arcade.Group;
  private enemyShots!: Phaser.Physics.Arcade.Group;
  private collectibles!: Phaser.Physics.Arcade.Group;

  constructor() {
    super({ key: 'LevelScene' });
  }

  public init(data?: LevelSceneData): void {
    const levelId: LevelId = data?.levelId && LEVELS[data.levelId] ? data.levelId : 'impuestos';
    this.levelDef = LEVELS[levelId];
    this.status = 'playing';
    this.elapsedMs = 0;
    this.tokensCollected = 0;
    this.frontShieldBlocks = 0;
    this.stampPresses = undefined;
    this.fullRun = Boolean(data?.fullRun);
    this.accumulatedMs = this.fullRun ? Math.max(0, data?.accumulatedMs ?? 0) : 0;
    this.fullRunCompleted = false;
    this.advanceTimer = undefined;
    this.minions = [];
  }

  public create(): void {
    this.cameras.main.setBackgroundColor(this.levelDef.backgroundColor);
    this.physics.world.setBounds(0, 0, this.levelDef.worldWidth, this.levelDef.worldHeight);
    this.cameras.main.setBounds(0, 0, this.levelDef.worldWidth, this.levelDef.worldHeight);

    buildLevelBackground(this, this.levelDef);
    const geom = buildLevelGeometry(this, this.levelDef);
    this.platforms = geom.platforms;
    this.tempPlatforms = geom.tempPlatforms;
    this.slowZones = geom.slowZones;
    this.spikeZones = geom.spikeZones;
    this.collectibles = geom.collectibles;

    this.playerShots = this.physics.add.group();
    this.enemyShots = this.physics.add.group();
    this.minionsGroup = this.physics.add.group();

    this.player = new Player(this, this.levelDef.spawnX, this.levelDef.spawnY, this.playerShots);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.stampPresses = createStampPresses(this, this.levelDef.stampPresses, this.player);
    this.boostPads = createBoostPads(this, this.levelDef.boostPads, this.player);

    this.spawnMinions();
    this.boss = this.createBoss();
    this.setupCollisions();
    bindLevelHotkeys(this.getFlowContext());

    if (!this.scene.isActive('HudScene')) {
      this.scene.launch('HudScene');
    }
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.advanceTimer?.remove(false);
      this.scene.stop('HudScene');
    });

    this.emitHudAndDebug();
  }

  public override update(_time: number, delta: number): void {
    if (this.status === 'playing' || this.status === 'boss') {
      this.elapsedMs += delta;
      this.player.updatePlayer(delta);
      this.stampPresses?.update(delta);
      this.boostPads?.update(delta);

      for (const minion of this.minions) {
        if (minion.active) minion.updateMinion(delta, this.player);
      }

      if (!this.boss.isBossActive && !this.boss.isDefeated && this.player.x >= this.levelDef.boss.triggerX) {
        this.activateBossArena();
      }
      if (this.boss.isBossActive) {
        this.boss.updateBoss(delta, this.player);
      }
      if (this.player.y > this.levelDef.worldHeight - 10) {
        this.player.hp = 0;
      }
      if (this.player.hp <= 0) {
        this.status = 'defeat';
      }
    }

    sweepExpiredProjectiles(this.time.now, this.levelDef.worldWidth, [
      { group: this.playerShots, ttlMs: 1400 },
      { group: this.enemyShots, ttlMs: 4000 }
    ]);
    this.emitHudAndDebug();
  }

  private spawnMinions(): void {
    for (const m of this.levelDef.minions) {
      const minion = new Minion(this, m.x, m.y, m.kind, m.patrolMinX, m.patrolMaxX, this.enemyShots);
      this.minions.push(minion);
      this.minionsGroup.add(minion);
    }
  }

  private createBoss(): BaseBoss {
    const onDefeated = (): void => {
      this.status = 'victory';
      const outcome = resolveBossVictory(this.getFlowContext());
      this.fullRunCompleted = outcome.fullRunCompleted;
      this.advanceTimer = outcome.advanceTimer;
    };
    if (this.levelDef.boss.kind === 'registry_seal') {
      return new RegistrySealBoss(this, this.levelDef.boss, this.enemyShots, onDefeated);
    }
    return new TaxMonsterBoss(this, this.levelDef.boss, this.enemyShots, onDefeated);
  }

  private activateBossArena(): void {
    this.status = 'boss';
    this.boss.activate();

    const gate = this.platforms.create(this.levelDef.boss.arenaLeftX - 16, 270, 'tile_floor') as Phaser.Physics.Arcade.Image;
    gate.setDisplaySize(32, 540).setTint(0xf85149).setAlpha(0.65).refreshBody();

    this.cameras.main.stopFollow();
    this.cameras.main.pan(this.levelDef.boss.arenaLeftX + 440, 270, 400, 'Power2');
    spawnFloatingText(this, this.player.x + 120, 140, `¡${this.levelDef.boss.name}!`, '#ff7b72', '18px');
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.collider(this.player, this.tempPlatforms, (_p, platObj) => {
      if (this.player.arcadeBody.touching.down) {
        triggerTemporaryPlatform(this, platObj as Phaser.Physics.Arcade.Image);
      }
    });
    this.physics.add.collider(this.minionsGroup, this.platforms);
    this.physics.add.collider(this.minionsGroup, this.tempPlatforms);

    const onEnemyShotGround = (shotObj: unknown): void => {
      const shot = shotObj as Phaser.Physics.Arcade.Sprite;
      if (shot.getData('kind') === 'debt') spawnBurst(this, shot.x, shot.y + 8, 0xffd33d, 3, 45, 3);
      else shot.destroy();
    };
    this.physics.add.collider(this.enemyShots, this.platforms, onEnemyShotGround);
    this.physics.add.collider(this.enemyShots, this.tempPlatforms, onEnemyShotGround);

    this.physics.add.overlap(this.player, this.slowZones, () => this.player.applySlow(150));
    this.physics.add.overlap(this.player, this.spikeZones, () => {
      this.player.takeDamage(1, this.player.facing * -220);
    });

    // Group vs Group mantiene orden (shot, minion) y limpia minions destruidos automáticamente
    this.physics.add.overlap(this.playerShots, this.minionsGroup, (shotObj, minionObj) => {
      const shot = shotObj as Phaser.Physics.Arcade.Sprite;
      const minion = minionObj as Minion;
      if (!shot.active || !minion.active) return;
      const shotVx = (shot.body as Phaser.Physics.Arcade.Body).velocity.x;
      shot.destroy();
      const result = minion.takeDamage(1, shotVx);
      if (result.blocked) this.frontShieldBlocks += 1;
    });

    // Sprite vs Group siempre pasa (boss, shot) en Phaser
    this.physics.add.overlap(this.boss, this.playerShots, (_bossObj, shotObj) => {
      const shot = shotObj as Phaser.Physics.Arcade.Sprite;
      if (!this.boss.isBossActive || !shot.active) return;
      shot.destroy();
      this.boss.takeDamage(1);
    });

    this.physics.add.overlap(this.player, this.minionsGroup, (_p, minionObj) => {
      const minion = minionObj as Minion;
      if (!minion.active) return;
      if (this.player.isDashing && minion.kind === 'tramoyista_escudo') {
        minion.exposeFromDash(2200);
        return;
      }
      this.player.takeDamage(1, this.player.x < minion.x ? -220 : 220);
    });

    this.physics.add.overlap(this.player, this.boss, () => {
      if (this.boss.isBossActive) this.player.takeDamage(1, -260);
    });

    if (this.boss instanceof RegistrySealBoss) {
      const sealBoss = this.boss;
      this.physics.add.overlap(this.player, sealBoss.getSealHitbox(), () => {
        if (sealBoss.isBossActive) this.player.takeDamage(1, -240);
      });
      this.physics.add.overlap(this.player, sealBoss.getInkPuddles(), () => {
        this.player.applySlow(180);
      });
      this.physics.add.overlap(this.playerShots, sealBoss.getFolioGroup(), (shotObj, folioObj) => {
        const shot = shotObj as Phaser.Physics.Arcade.Sprite;
        const folio = folioObj as Phaser.Physics.Arcade.Sprite;
        if (!shot.active || !folio.active) return;
        shot.destroy();
        sealBoss.damageFolio(1);
      });
    }

    this.physics.add.overlap(this.player, this.enemyShots, (_p, shotObj) => {
      const shot = shotObj as Phaser.Physics.Arcade.Sprite;
      const kind = shot.getData('kind') as string | undefined;
      if (kind === 'freeze') {
        this.player.applyFreeze(1200);
      } else if (kind === 'push_wave') {
        const dir = (shot.getData('pushDir') as number | undefined) ?? -1;
        this.player.applyKnockback(dir * 340, -180);
        spawnShockwaveRing(this, shot.x, shot.y, 0xffa657, 36);
        spawnFloatingText(this, this.player.x, this.player.y - 30, '¡EMPUJADO!', '#ffa657', '12px');
      } else {
        this.player.takeDamage(1, shot.x > this.player.x ? -200 : 200);
      }
      shot.destroy();
    });

    this.physics.add.overlap(this.player, this.collectibles, (_p, tokenObj) => {
      const token = tokenObj as Phaser.Physics.Arcade.Sprite;
      const bonusMs = (token.getData('bonusMs') as number | undefined) ?? 500;
      const { x, y } = token;
      token.destroy();
      this.tokensCollected += 1;
      this.elapsedMs = Math.max(0, this.elapsedMs - bonusMs);
      this.player.dashCooldownTotalMs = Math.max(450, this.player.dashCooldownTotalMs - 90);
      SoundFX.getInstance().playPickup();
      spawnBurst(this, x, y, 0x00f5d4, 10, 120, 5);
      spawnFloatingText(this, x, y - 16, `-${(bonusMs / 1000).toFixed(1)}s ⚡ QR`, '#00f5d4');
    });
  }

  private getFlowContext() {
    return {
      scene: this,
      getLevelId: (): LevelId => this.levelDef.id,
      getStatus: (): GameStatus => this.status,
      isFullRun: (): boolean => this.fullRun,
      getElapsedMs: (): number => this.elapsedMs,
      getAccumulatedMs: (): number => this.accumulatedMs
    };
  }

  private emitHudAndDebug(): void {
    emitLevelTelemetry({
      game: this.game,
      levelDef: this.levelDef,
      status: this.status,
      elapsedMs: this.elapsedMs,
      tokensCollected: this.tokensCollected,
      frontShieldBlocks: this.frontShieldBlocks,
      player: this.player,
      boss: this.boss,
      minions: this.minions,
      stampPresses: this.stampPresses,
      boostPads: this.boostPads,
      fullRun: this.fullRun,
      accumulatedMs: this.accumulatedMs,
      fullRunCompleted: this.fullRunCompleted
    });
  }
}
