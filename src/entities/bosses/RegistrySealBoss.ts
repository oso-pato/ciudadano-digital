import Phaser from 'phaser';
import { SoundFX } from '../../audio/SoundFX';
import { spawnBurst, spawnFloatingText, spawnShockwaveRing } from '../../effects/GameJuice';
import type { BossDef } from '../../types/game';
import type { Player } from '../Player';
import { BaseBoss } from './BaseBoss';
import { GreenFolioShield } from './GreenFolioShield';
import { REGISTRY_DISPLAY_SCALE, REGISTRY_FRAME_H, REGISTRY_FRAME_W } from '../../assets/RegistrySealSheet';
import { SealArenaDestruction } from './SealArenaDestruction';
import { SealAttackCycle, type SealState } from './SealAttackCycle';
import { SealBossMotion, type SealMotionDebug } from './SealBossMotion';
import { SealBossReveal } from './SealBossReveal';
import { SealOctopusMove, type OctopusSurface } from './SealOctopusMove';
import { SealSlamFX } from './SealSlamFX';
import { SealTentacleFX } from './SealTentacleFX';

export class RegistrySealBoss extends BaseBoss {
  private phaseTwoTriggered = false;
  private reshieldTimerMs = 0;
  private rampageTimerMs = 2600;
  private cleanedUp = false;

  private readonly reshieldMs: number;

  private readonly tentacleFx: SealTentacleFX;
  private readonly slamFx: SealSlamFX;
  private readonly folioShield: GreenFolioShield;
  private readonly arenaDestruction: SealArenaDestruction;
  private readonly motion: SealBossMotion;
  private readonly reveal: SealBossReveal;
  private readonly octopus: SealOctopusMove;
  private readonly attacks: SealAttackCycle;
  private readonly onRevealEvent: (stage: number) => void;
  private readonly onSlamEvent: (x: number) => void;
  private readonly onSceneShutdown: () => void;

  constructor(
    scene: Phaser.Scene,
    def: BossDef,
    enemyShots: Phaser.Physics.Arcade.Group,
    onDefeated: () => void
  ) {
    super(scene, def, 'boss_registry', enemyShots, onDefeated);
    this.setDepth(19);

    const telegraphMs = def.registrySeal?.telegraphMs ?? 700;
    const sweepTelegraphMs = def.registrySeal?.sweepTelegraphMs ?? 560;
    this.reshieldMs = def.registrySeal?.folioReshieldMs ?? 11000;
    const puddleWidth = def.registrySeal?.inkPuddleWidth ?? 104;
    const puddleDurationMs = def.registrySeal?.inkPuddleDurationMs ?? 3000;
    const folioMaxHp = def.registrySeal?.folioMaxHp ?? 3;
    const folioSpawns = def.registrySeal?.folioSpawns ?? [
      { x: 2080, y: 352 },
      { x: 2420, y: 352 }
    ];

    this.reveal = new SealBossReveal(this);
    const sheet = this.reveal.isEnabled();
    if (sheet) this.setScale(REGISTRY_DISPLAY_SCALE);

    const body = this.arcadeBody;
    body.setAllowGravity(false);
    body.setImmovable(true);
    if (sheet) {
      const bodyW = 60 / REGISTRY_DISPLAY_SCALE;
      const bodyH = 76 / REGISTRY_DISPLAY_SCALE;
      body.setSize(bodyW, bodyH);
      body.setOffset((REGISTRY_FRAME_W - bodyW) / 2, REGISTRY_FRAME_H - bodyH - 10);
    } else {
      body.setSize(60, 76);
      body.setOffset(Math.round((this.width - 60) / 2), Math.round((this.height - 76) / 2));
    }

    this.motion = new SealBossMotion(this, sheet ? REGISTRY_DISPLAY_SCALE : 1, !sheet);
    this.octopus = new SealOctopusMove(
      this,
      def.registrySeal?.octopusSpeed ?? 86,
      def.registrySeal?.octopusStandoff ?? 168,
      def.registrySeal?.octopusHopMs ?? 1280
    );
    this.tentacleFx = new SealTentacleFX(scene, this.x, this.y);

    this.slamFx = new SealSlamFX(scene, this.x, 492, puddleWidth, puddleDurationMs);
    this.attacks = new SealAttackCycle(this.tentacleFx, this.slamFx, telegraphMs, sweepTelegraphMs);
    this.folioShield = new GreenFolioShield(scene, this.x, this.y, folioMaxHp, folioSpawns);
    this.arenaDestruction = new SealArenaDestruction(scene, def.arenaLeftX, def.arenaRightX, enemyShots);
    this.onRevealEvent = (stage: number) => {
      this.arenaDestruction.triggerArmorBreak(stage, this.x, this.y);
      this.motion.noteImpact();
    };
    this.onSlamEvent = (x: number) => this.arenaDestruction.onSlamNear(x);
    scene.events.on('registry:reveal', this.onRevealEvent);
    scene.events.on('registry:slam', this.onSlamEvent);
    this.onSceneShutdown = () => this.cleanupExtras();
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onSceneShutdown);
  }

  public getSealHitbox(): Phaser.Physics.Arcade.Image {
    return this.tentacleFx.head;
  }

  public getInkPuddles(): Phaser.Physics.Arcade.Group {
    return this.slamFx.getInkPuddlesGroup();
  }

  public getFolioGroup(): Phaser.Physics.Arcade.Group {
    return this.folioShield.getFolioGroup();
  }

  public getSealState(): SealState {
    return this.attacks.state;
  }

  public isTelegraphingSlam(): boolean {
    return this.attacks.isTelegraphingSlam();
  }

  public isTelegraphingSweep(): boolean {
    return this.attacks.isTelegraphingSweep();
  }

  public getActiveInkPuddleCount(): number {
    return this.slamFx.getActiveInkPuddleCount();
  }

  public getInkFxCount(): number {
    return this.slamFx.getLiveFxCount();
  }

  public isShieldActive(): boolean {
    return this.folioShield.isShieldActive();
  }

  public isFolioActive(): boolean {
    return this.folioShield.isFolioActive();
  }

  public isFolioLinkVisible(): boolean {
    return this.folioShield.isLinkVisible();
  }

  public getShieldBounces(): number {
    return this.folioShield.getBounceCount();
  }

  public getReshieldMs(): number {
    if (!this.phaseTwoTriggered || this.folioShield.isShieldActive()) return 0;
    return Math.max(0, Math.round(this.reshieldTimerMs));
  }

  public getFolioHp(): number {
    return this.folioShield.getFolioHp();
  }

  public isPhaseTwo(): boolean {
    return this.phaseTwoTriggered;
  }

  public getMotionDebug(): SealMotionDebug {
    return this.motion.debug();
  }

  public getRevealStage(): number {
    return this.reveal.getStage();
  }

  public getRevealFrame(): number {
    return this.reveal.getFrame();
  }

  public getShownFrame(): string {
    return String(this.frame.name);
  }

  public getArenaDestructionTelemetry(): { total: number; destroyed: number; bursts: number } {
    return {
      total: this.arenaDestruction.getTotalProps(),
      destroyed: this.arenaDestruction.getDestroyedProps(),
      bursts: this.arenaDestruction.getRampageBursts()
    };
  }

  public getOctopusTelemetry(): { surface: OctopusSurface; transitions: number } {
    return { surface: this.octopus.getSurface(), transitions: this.octopus.getTransitions() };
  }

  public damageFolio(amount = 1): boolean {
    const broken = this.folioShield.damageFolio(amount, this.x, this.y);
    if (broken) {
      this.reshieldTimerMs = this.reshieldMs;
    }
    return broken;
  }

  public override takeDamage(amount = 1): boolean {
    if (!this.isBossActive || this.isDefeated) return false;
    if (this.folioShield.isShieldActive()) {
      this.folioShield.onShieldBlocked(this.x, this.y);
      return false;
    }

    const { scene, x, y } = this;
    const defeated = super.takeDamage(amount);
    if (!scene) return defeated;
    if (!defeated) {
      this.motion.noteHit();
      this.reveal.noteHit();
    }
    spawnBurst(scene, x, y, 0xa371f7, 7, 110, 5);
    SoundFX.getInstance().playImpact();

    if (!defeated && !this.phaseTwoTriggered && this.hp <= (this.bossDef.phaseTwoHp ?? Math.ceil(this.maxHp / 2) - 1)) {
      this.phaseTwoTriggered = true;
      this.folioShield.activate(x, y);
      this.arenaDestruction.triggerArmorBreak(3, x, y);
    }

    if (defeated) {
      spawnBurst(scene, x, y, 0xa371f7, 22, 210, 7);
      spawnShockwaveRing(scene, x, y, 0x00f5d4, 96);
      spawnFloatingText(scene, x, y - 40, '¡FOLIO LIBERADO!', '#00f5d4', '16px');
      scene.cameras.main.shake(220, 0.014);
    }
    return defeated;
  }

  protected override cleanupExtras(): void {
    if (this.cleanedUp) return;
    this.cleanedUp = true;
    this.scene?.events.off(Phaser.Scenes.Events.SHUTDOWN, this.onSceneShutdown);
    this.scene?.events.off('registry:reveal', this.onRevealEvent);
    this.scene?.events.off('registry:slam', this.onSlamEvent);

    this.arenaDestruction.destroy();
    this.slamFx.destroy();
    this.folioShield.destroy();
    this.tentacleFx.destroy();
    this.motion.destroy();
  }

  public updateBoss(deltaMs: number, player: Player): void {
    if (!this.isBossActive || this.isDefeated) return;

    const busy = this.attacks.state !== 'idle' && this.attacks.state !== 'retracting';
    const crawl = this.octopus.update(
      deltaMs, player.x, this.bossDef.arenaLeftX, this.bossDef.arenaRightX, this.phaseTwoTriggered, busy
    );
    if (crawl.hopped) this.motion.noteHop();
    this.arenaDestruction.update(deltaMs);
    if (this.reveal.getStage() >= 1 || this.phaseTwoTriggered) {
      this.rampageTimerMs -= deltaMs;
      if (this.rampageTimerMs <= 0) {
        this.rampageTimerMs = this.phaseTwoTriggered ? 2800 : 3800;
        this.arenaDestruction.triggerRampageBurst(this.x, this.y, this.phaseTwoTriggered ? 2 : 1);
      }
    }
    this.motion.update(deltaMs, this.attacks.state, this.phaseTwoTriggered);
    this.reveal.update(deltaMs, this.hp, this.maxHp, this.attacks.state);
    this.slamFx.updatePuddles(deltaMs);
    this.folioShield.update(deltaMs, this.x, this.y);
    if (this.phaseTwoTriggered && !this.folioShield.isShieldActive()) {
      this.reshieldTimerMs -= deltaMs;
      if (this.reshieldTimerMs <= 0) {
        this.folioShield.activate(this.x, this.y);
      }
    }

    const state = this.attacks.state;
    // El atlas `jefes` pide cuadros `boss_registry*`. Si la hoja nueva ya está
    // puesta, ese `setFrame` no existe y Phaser vuelve al primer recorte.
    if (!this.reveal.isEnabled()) {
      this.pose(state === 'telegraph_slam' || state === 'telegraph_sweep' ? 'ready' :
        state === 'slamming' || state === 'sweep_floor' ? 'attack' : 'idle');
    }
    this.attacks.update(deltaMs, player.x, {
      x: this.x,
      y: this.y,
      bossDef: this.bossDef,
      noteImpact: () => this.motion.noteImpact(),
      phaseTwo: this.phaseTwoTriggered
    }, this.scene.time.now);
  }

  public getWarningText(): string {
    if (this.folioShield.isShieldActive()) return '⚠ DESTRUYE EL FOLIO VERDE';
    if (this.isTelegraphingSlam()) return '⚠ ¡SELLO INMINENTE!';
    if (this.isTelegraphingSweep()) return '⚠ ¡BARRIDO EN EL SUELO!';
    return '';
  }
}
