import { LevelStatsBridge } from './LevelStatsBridge';
import { scaleTargetTimes } from '../stats/difficulty';
import Phaser from 'phaser';
import { buildLevelBackground } from '../assets/EnvironmentFactory';
import { TUTORIALS } from '../data/tutorials';
import { LEVELS } from '../data/levels';
import { spawnFloatingText } from '../effects/GameJuice';
import { CarbonCopy } from '../entities/CarbonCopy';
import type { Minion } from '../entities/Minion';
import { shouldAutoShoot } from '../entities/AutoAim';
import type { Player } from '../entities/Player';
import { resetTouchInput, setAutoShootActive } from '../utils/mobile';
import { TutorialGuide } from '../entities/TutorialGuide';
import { createBoostPads, type BoostPadManager } from '../entities/BoostPad';
import { createConveyors, type ConveyorBeltManager } from '../entities/ConveyorBelt';
import { createStampPresses, type StampPressManager } from '../entities/StampPress';
import { createTrafficLights, type TrafficLightManager } from '../entities/TrafficLight';
import type { BaseBoss } from '../entities/bosses/BaseBoss';
import { CustomsHolderBoss } from '../entities/bosses/CustomsHolderBoss';
import { RegistrySealBoss } from '../entities/bosses/RegistrySealBoss';
import { TaxMonsterBoss } from '../entities/bosses/TaxMonsterBoss';
import { TrafficRadarBoss } from '../entities/bosses/TrafficRadarBoss';
import type { GameStatus, LevelDefinition, LevelId } from '../types/game';
import type { LevelSceneData } from '../utils/fullRun';
import { buildLevelGeometry } from './LevelBuilders';
import { bindLevelCollisions } from './LevelCollisions';
import { bindLevelHotkeys, resolveBossVictory, sweepExpiredProjectiles } from './LevelFlow';
import { emitLevelTelemetry } from './LevelTelemetry';
import { LevelHazardFX } from './LevelHazardFX';
import { createLevelPlayer, presentLevelBoss, restoreLevelGravity, spawnLevelMinions } from './LevelActors';

export class LevelScene extends Phaser.Scene {
  private levelDef!: LevelDefinition;
  private stats!: LevelStatsBridge;
  private priorTokens = 0;
  private status: GameStatus = 'playing';
  private elapsedMs = 0;
  private tokensCollected = 0;
  private goldenTokensCollected = 0;
  private tutorialGuide: TutorialGuide | null = null;
  private frontShieldBlocks = 0;
  private stampPresses?: StampPressManager;
  private boostPads?: BoostPadManager;
  private trafficLights?: TrafficLightManager;
  private conveyors?: ConveyorBeltManager;
  private fullRun = false;
  private accumulatedMs = 0;
  private fullRunCompleted = false;
  private advanceTimer?: Phaser.Time.TimerEvent;
  private hazardFx?: LevelHazardFX;

  private copy!: CarbonCopy;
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

  constructor(key = 'LevelScene') {
    super({ key });
  }

  public init(data?: LevelSceneData): void {
    const levelId: LevelId = data?.levelId && LEVELS[data.levelId] ? data.levelId : 'impuestos';
    this.priorTokens = data?.priorTokens ?? 0;
    this.levelDef = LEVELS[levelId];
    this.status = 'playing';
    this.elapsedMs = 0;
    this.tokensCollected = 0;
    this.goldenTokensCollected = 0;
    this.frontShieldBlocks = 0;
    this.stampPresses = undefined;
    this.boostPads = undefined;
    this.trafficLights = undefined;
    this.conveyors = undefined;
    this.fullRun = Boolean(data?.fullRun);
    this.accumulatedMs = this.fullRun ? Math.max(0, data?.accumulatedMs ?? 0) : 0;
    this.fullRunCompleted = false;
    this.advanceTimer = undefined;
    this.minions = [];
    this.hazardFx = undefined;
  }

  protected buildWorld(level: LevelDefinition): void {
    this.levelDef = level;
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
    this.hazardFx = new LevelHazardFX(
      this,
      this.levelDef.hazards,
      this.levelDef.platforms.filter((platform) => platform.temporary)
    );

    this.playerShots = this.physics.add.group();
    this.enemyShots = this.physics.add.group();
    this.minionsGroup = this.physics.add.group();

    this.player = createLevelPlayer(this, this.levelDef, this.playerShots);
    this.stampPresses = createStampPresses(this, this.levelDef.stampPresses, this.player);
    this.boostPads = createBoostPads(this, this.levelDef.boostPads, this.player);
    this.trafficLights = createTrafficLights(this, this.levelDef.trafficLights, this.player);
    this.conveyors = createConveyors(this, this.levelDef.conveyors, this.player);

    this.minions = spawnLevelMinions(this, this.levelDef, this.enemyShots, this.minionsGroup);
    this.boss = presentLevelBoss(this, this.levelDef, this.createBoss());
    this.hazardFx?.update(0);
    this.trafficLights?.update(0);
  }

  public create(): void {
    this.stats = new LevelStatsBridge(this, this.levelDef.id);
    this.buildWorld({ ...this.levelDef, targetTimes: scaleTargetTimes(this.levelDef.targetTimes, this.stats.difficulty) });
    const tutorialDef = TUTORIALS[this.levelDef.templateId ?? this.levelDef.id];
    this.tutorialGuide = tutorialDef ? new TutorialGuide(this, tutorialDef) : null;
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.copy = new CarbonCopy(this, this.levelDef, this.player, this.boss, this.enemyShots);
    this.setupCollisions();
    bindLevelHotkeys(this.getFlowContext());

    if (!this.scene.isActive('HudScene')) {
      this.scene.launch('HudScene');
    } else {
      this.scene.bringToTop('HudScene');
    }
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.advanceTimer?.remove(false);
      this.tutorialGuide?.destroy();
      resetTouchInput();
      restoreLevelGravity(this);
    });

    this.emitHudAndDebug();
  }

  public override update(_time: number, delta: number): void {
    if (this.boss instanceof TaxMonsterBoss) {
      this.boss.tickArena(delta);
    }
    if (this.status === 'playing' || this.status === 'boss') {
      this.elapsedMs += delta;
      setAutoShootActive(shouldAutoShoot(this.player, this.minions, this.boss));
      this.player.updatePlayer(delta);
      this.elapsedMs = Math.max(0, this.elapsedMs - this.copy.update(delta));
      this.conveyors?.update(delta);
      this.stampPresses?.update(delta);
      this.boostPads?.update(delta);
      this.trafficLights?.update(delta);
      this.tutorialGuide?.update({
        playerX: this.player.x,
        stoppedInRedLight: this.trafficLights?.isStoppedInRedLight() ?? false
      });
      this.hazardFx?.update(delta);

      for (const minion of this.minions) {
        if (minion.active) minion.updateMinion(delta, this.player);
      }

      if (this.player.hp > 0 && !this.boss.isBossActive && !this.boss.isDefeated && this.player.x >= this.levelDef.boss.triggerX) {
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
        if (this.boss instanceof TaxMonsterBoss) this.boss.stopAudio();
      }
    }

    sweepExpiredProjectiles(this.time.now, this.levelDef.worldWidth, [
      { group: this.playerShots, ttlMs: 1400 },
      { group: this.enemyShots, ttlMs: 4000 }
    ]);
    this.emitHudAndDebug();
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
    if (this.levelDef.boss.kind === 'traffic_radar') {
      return new TrafficRadarBoss(this, this.levelDef.boss, this.enemyShots, onDefeated);
    }
    if (this.levelDef.boss.kind === 'customs_holder') {
      return new CustomsHolderBoss(this, this.levelDef.boss, this.enemyShots, onDefeated);
    }
    return new TaxMonsterBoss(this, this.levelDef.boss, this.enemyShots, onDefeated);
  }

  private activateBossArena(): void {
    this.status = 'boss';
    this.boss.activate();

    const gate = this.platforms.create(this.levelDef.boss.arenaLeftX - 16, 270, 'tile_floor') as Phaser.Physics.Arcade.Image;
    const customGate = this.boss instanceof TaxMonsterBoss;
    gate.setDisplaySize(32, 540).setTint(0xf85149).setAlpha(customGate ? 0 : 0.65).refreshBody();

    this.cameras.main.stopFollow();
    this.cameras.main.pan(this.levelDef.boss.arenaLeftX + 440, 270, 400, 'Power2');
    spawnFloatingText(this, this.player.x + 120, 140, `¡${this.levelDef.boss.name}!`, '#ff7b72', '18px');
  }

  private setupCollisions(): void {
    bindLevelCollisions({
      scene: this,
      player: this.player,
      boss: this.boss,
      minionsGroup: this.minionsGroup,
      platforms: this.platforms,
      tempPlatforms: this.tempPlatforms,
      slowZones: this.slowZones,
      spikeZones: this.spikeZones,
      playerShots: this.playerShots,
      enemyShots: this.enemyShots,
      collectibles: this.collectibles,
      onFrontShieldBlocked: () => {
        this.frontShieldBlocks += 1;
      },
      onTokenPicked: (pickup) => {
        this.tokensCollected += 1;
        if (pickup.golden) this.goldenTokensCollected += 1;
        this.elapsedMs = Math.max(0, this.elapsedMs - pickup.bonusMs);
        this.player.dashCooldownTotalMs = Math.max(450, this.player.dashCooldownTotalMs - pickup.dashCutMs);
      }
    });
  }

  private getFlowContext() {
    return {
      scene: this, stats: this.stats, getTotalTokens: () => this.priorTokens + this.tokensCollected,
      getLevelId: (): LevelId => this.levelDef.id,
      getStatus: (): GameStatus => this.status,
      isFullRun: (): boolean => this.fullRun,
      getElapsedMs: (): number => this.elapsedMs,
      getAccumulatedMs: (): number => this.accumulatedMs
    };
  }

  private emitHudAndDebug(): void {
    const pct = 100 * (this.player.x - this.levelDef.spawnX) / Math.max(1, this.levelDef.worldWidth - this.levelDef.spawnX);
    this.stats.update(this.status, pct, this.player.x, this.player.y, this.elapsedMs, this.tokensCollected);
    const guide = this.tutorialGuide;
    emitLevelTelemetry({
      game: this.game, stats: this.stats,
      levelDef: this.levelDef,
      copy: this.copy,
      status: this.status,
      elapsedMs: this.elapsedMs,
      tokensCollected: this.tokensCollected,
      goldenTokensCollected: this.goldenTokensCollected,
      tutorialJumpUsed: guide?.isStepDone('jump') ?? false,
      tutorialDashUsed: guide?.isStepDone('dash') ?? false,
      tutorialGuideVisible: guide?.visible ?? false,
      tutorialSteps: guide?.steps.map(({ id, label }) => ({ id, label, done: guide.isStepDone(id) })) ?? [],
      frontShieldBlocks: this.frontShieldBlocks,
      player: this.player,
      boss: this.boss,
      minions: this.minions,
      stampPresses: this.stampPresses,
      boostPads: this.boostPads,
      trafficLights: this.trafficLights,
      conveyors: this.conveyors,
      enemyShots: this.enemyShots,
      fullRun: this.fullRun,
      accumulatedMs: this.accumulatedMs,
      fullRunCompleted: this.fullRunCompleted
    });
  }
}
