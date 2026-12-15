import Phaser from 'phaser';
import { LEVEL_ORDER, LEVELS } from '../data/levels';
import { Minion } from '../entities/Minion';
import { Player } from '../entities/Player';
import type { BaseBoss } from '../entities/bosses/BaseBoss';
import { RegistrySealBoss } from '../entities/bosses/RegistrySealBoss';
import { TaxMonsterBoss } from '../entities/bosses/TaxMonsterBoss';
import type { GameStatus, HudSnapshot, LevelDefinition, LevelId } from '../types/game';
import { getBestTimeMs, saveBestTimeMs } from '../utils/storage';

interface LevelSceneData {
  levelId?: LevelId;
}

export class LevelScene extends Phaser.Scene {
  private levelDef!: LevelDefinition;
  private status: GameStatus = 'playing';
  private elapsedMs = 0;

  private player!: Player;
  private boss!: BaseBoss;
  private minions: Minion[] = [];

  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private slowZones!: Phaser.Physics.Arcade.StaticGroup;
  private spikeZones!: Phaser.Physics.Arcade.StaticGroup;
  private playerShots!: Phaser.Physics.Arcade.Group;
  private enemyShots!: Phaser.Physics.Arcade.Group;
  private arenaGate: Phaser.Physics.Arcade.Image | null = null;

  constructor() {
    super({ key: 'LevelScene' });
  }

  public init(data?: LevelSceneData): void {
    const levelId: LevelId = data?.levelId && LEVELS[data.levelId] ? data.levelId : 'impuestos';
    this.levelDef = LEVELS[levelId];
    this.status = 'playing';
    this.elapsedMs = 0;
    this.minions = [];
    this.arenaGate = null;
  }

  public create(): void {
    this.cameras.main.setBackgroundColor(this.levelDef.backgroundColor);
    this.physics.world.setBounds(0, 0, this.levelDef.worldWidth, this.levelDef.worldHeight);
    this.cameras.main.setBounds(0, 0, this.levelDef.worldWidth, this.levelDef.worldHeight);

    this.buildPlatforms();
    this.buildHazards();

    this.playerShots = this.physics.add.group();
    this.enemyShots = this.physics.add.group();

    this.player = new Player(this, this.levelDef.spawnX, this.levelDef.spawnY, this.playerShots);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);

    this.spawnMinions();
    this.boss = this.createBoss();

    this.setupCollisions();
    this.setupHotkeys();

    if (!this.scene.isActive('HudScene')) {
      this.scene.launch('HudScene');
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scene.stop('HudScene');
    });

    this.emitHudAndDebug();
  }

  public override update(_time: number, delta: number): void {
    if (this.status === 'playing' || this.status === 'boss') {
      this.elapsedMs += delta;
      this.player.updatePlayer(delta);

      for (const minion of this.minions) {
        if (minion.active) {
          minion.updateMinion(delta, this.player);
        }
      }

      if (!this.boss.isBossActive && !this.boss.isDefeated && this.player.x >= this.levelDef.boss.triggerX) {
        this.activateBossArena();
      }

      if (this.boss.isBossActive) {
        this.boss.updateBoss(delta, this.player);
      }

      // Pit fall check
      if (this.player.y > this.levelDef.worldHeight - 10) {
        this.player.hp = 0;
      }

      if (this.player.hp <= 0) {
        this.status = 'defeat';
      }
    }

    this.cleanupProjectiles();
    this.emitHudAndDebug();
  }

  private buildPlatforms(): void {
    this.platforms = this.physics.add.staticGroup();
    for (const p of this.levelDef.platforms) {
      const tile = this.platforms.create(p.x, p.y, 'tile_floor') as Phaser.Physics.Arcade.Image;
      tile.setDisplaySize(p.width, p.height);
      if (p.tint !== undefined) tile.setTint(p.tint);
      tile.refreshBody();
    }
  }

  private buildHazards(): void {
    this.slowZones = this.physics.add.staticGroup();
    this.spikeZones = this.physics.add.staticGroup();

    for (const h of this.levelDef.hazards) {
      if (h.kind === 'fine_spikes') {
        const spikes = this.spikeZones.create(h.x, h.y, 'tile_spikes') as Phaser.Physics.Arcade.Image;
        spikes.setDisplaySize(h.width, h.height);
        spikes.refreshBody();
      } else {
        const tex = h.kind === 'ink_puddle' ? 'tile_ink' : 'tile_slow';
        const zone = this.slowZones.create(h.x, h.y, tex) as Phaser.Physics.Arcade.Image;
        zone.setDisplaySize(h.width, h.height);
        zone.refreshBody();
      }

      if (h.label) {
        this.add
          .text(h.x, h.y - 18, h.label, { fontSize: '10px', color: '#8b949e' })
          .setOrigin(0.5);
      }
    }
  }

  private spawnMinions(): void {
    for (const m of this.levelDef.minions) {
      const minion = new Minion(
        this,
        m.x,
        m.y,
        m.kind,
        m.patrolMinX,
        m.patrolMaxX,
        this.enemyShots
      );
      this.minions.push(minion);
    }
  }

  private createBoss(): BaseBoss {
    const onDefeated = (): void => {
      this.status = 'victory';
      saveBestTimeMs(this.levelDef.id, this.elapsedMs);
    };

    if (this.levelDef.boss.kind === 'registry_seal') {
      return new RegistrySealBoss(this, this.levelDef.boss, this.enemyShots, onDefeated);
    }
    return new TaxMonsterBoss(this, this.levelDef.boss, this.enemyShots, onDefeated);
  }

  private activateBossArena(): void {
    this.status = 'boss';
    this.boss.activate();

    // Lock left side of arena
    const gate = this.platforms.create(
      this.levelDef.boss.arenaLeftX - 16,
      270,
      'tile_floor'
    ) as Phaser.Physics.Arcade.Image;
    gate.setDisplaySize(32, 540).setTint(0xf85149).refreshBody();
    this.arenaGate = gate;
    this.arenaGate.setAlpha(0.65);

    this.cameras.main.stopFollow();
    this.cameras.main.pan(
      this.levelDef.boss.arenaLeftX + 440,
      270,
      400,
      'Power2'
    );
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.collider(this.minions, this.platforms);
    this.physics.add.collider(this.enemyShots, this.platforms, (shotObj) => {
      const shot = shotObj as Phaser.Physics.Arcade.Sprite;
      if (shot.getData('kind') !== 'debt') {
        shot.destroy();
      }
    });

    // Player vs Slow zones
    this.physics.add.overlap(this.player, this.slowZones, () => {
      this.player.applySlow(150);
    });

    // Player vs Spikes
    this.physics.add.overlap(this.player, this.spikeZones, () => {
      const kb = this.player.facing * -220;
      this.player.takeDamage(1, kb);
    });

    // Player shots vs Minions
    this.physics.add.overlap(this.playerShots, this.minions, (shotObj, minionObj) => {
      shotObj.destroy();
      const minion = minionObj as Minion;
      minion.takeDamage(1);
    });

    // Player shots vs Boss
    this.physics.add.overlap(this.playerShots, this.boss, (shotObj) => {
      if (!this.boss.isBossActive) return;
      shotObj.destroy();
      this.boss.takeDamage(1);
    });

    // Player vs Minion body
    this.physics.add.overlap(this.player, this.minions, (_p, minionObj) => {
      const minion = minionObj as Minion;
      const kb = this.player.x < minion.x ? -220 : 220;
      this.player.takeDamage(1, kb);
    });

    // Player vs Boss body
    this.physics.add.overlap(this.player, this.boss, () => {
      if (!this.boss.isBossActive) return;
      this.player.takeDamage(1, -260);
    });

    // Special hitbox for Boss 2 Sello-Tentáculo
    if (this.boss instanceof RegistrySealBoss) {
      this.physics.add.overlap(this.player, this.boss.getSealHitbox(), () => {
        if (!this.boss.isBossActive) return;
        this.player.takeDamage(1, -240);
      });
    }

    // Enemy shots vs Player
    this.physics.add.overlap(this.player, this.enemyShots, (_p, shotObj) => {
      const shot = shotObj as Phaser.Physics.Arcade.Sprite;
      const kind = shot.getData('kind') as string | undefined;
      if (kind === 'freeze') {
        this.player.applyFreeze(1200);
      } else {
        const kb = shot.x > this.player.x ? -200 : 200;
        this.player.takeDamage(1, kb);
      }
      shot.destroy();
    });
  }

  private setupHotkeys(): void {
    this.input.keyboard?.on('keydown-R', () => {
      this.scene.restart({ levelId: this.levelDef.id });
    });

    this.input.keyboard?.on('keydown-ESC', () => {
      this.scene.start('MenuScene');
    });

    this.input.keyboard?.on('keydown-N', () => {
      if (this.status !== 'victory') return;
      const idx = LEVEL_ORDER.indexOf(this.levelDef.id);
      const nextId = LEVEL_ORDER[idx + 1];
      if (nextId) {
        this.scene.start('LevelScene', { levelId: nextId });
      } else {
        this.scene.start('MenuScene');
      }
    });
  }

  private cleanupProjectiles(): void {
    const now = this.time.now;
    for (const child of this.playerShots.getChildren()) {
      const s = child as Phaser.Physics.Arcade.Sprite;
      const bornAt = (s.getData('bornAt') as number | undefined) ?? now;
      if (now - bornAt > 1400 || s.x < 0 || s.x > this.levelDef.worldWidth) {
        s.destroy();
      }
    }

    for (const child of this.enemyShots.getChildren()) {
      const s = child as Phaser.Physics.Arcade.Sprite;
      const bornAt = (s.getData('bornAt') as number | undefined) ?? now;
      if (now - bornAt > 4000 || s.x < 0 || s.x > this.levelDef.worldWidth) {
        s.destroy();
      }
    }
  }

  private emitHudAndDebug(): void {
    const snapshot: HudSnapshot = {
      levelId: this.levelDef.id,
      levelTitle: this.levelDef.title,
      institution: this.levelDef.institution,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      dashReadyRatio: this.player.dashReadyRatio,
      frozen: this.player.isFrozen,
      elapsedMs: this.elapsedMs,
      bossActive: this.boss.isBossActive,
      bossName: this.levelDef.boss.name,
      bossHp: this.boss.hp,
      bossMaxHp: this.boss.maxHp,
      status: this.status,
      bestMs: getBestTimeMs(this.levelDef.id)
    };

    this.game.events.emit('hud:update', snapshot);

    window.__GAME_DEBUG__ = {
      scene: 'LevelScene',
      levelId: this.levelDef.id,
      status: this.status,
      playerHp: this.player.hp,
      playerX: Math.round(this.player.x),
      playerY: Math.round(this.player.y),
      frozen: this.player.isFrozen,
      bossActive: this.boss.isBossActive,
      bossHp: this.boss.hp,
      elapsedMs: Math.round(this.elapsedMs),
      minionCount: this.minions.filter((m) => m.active).length
    };
  }
}
