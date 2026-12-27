import Phaser from 'phaser';
import { SoundFX } from '../../audio/SoundFX';
import { spawnBurst, spawnFloatingText, spawnShockwaveRing } from '../../effects/GameJuice';
import type { BossDef } from '../../types/game';
import type { Player } from '../Player';
import { BaseBoss } from './BaseBoss';
import { GreenFolioShield } from './GreenFolioShield';
import { SealBossMotion, type SealMotionDebug } from './SealBossMotion';
import { SealSlamFX } from './SealSlamFX';
import { SealTentacleFX } from './SealTentacleFX';

type SealState = 'idle' | 'telegraph_slam' | 'slamming' | 'sweep_floor' | 'retracting';

export class RegistrySealBoss extends BaseBoss {
  private sealState: SealState = 'idle';
  private stateTimerMs = 1100;
  private nextAttackIsSweep = false;
  private slamImpacted = false;
  private phaseTwoTriggered = false;
  private reshieldTimerMs = 0;
  private cleanedUp = false;

  private targetX = 0;
  private readonly floorY = 474;
  private readonly floorSurfaceY = 492;
  private readonly telegraphMs: number;
  private readonly reshieldMs: number;

  private readonly tentacleFx: SealTentacleFX;
  private readonly slamFx: SealSlamFX;
  private readonly folioShield: GreenFolioShield;
  private readonly motion: SealBossMotion;
  private readonly onSceneShutdown: () => void;

  constructor(
    scene: Phaser.Scene,
    def: BossDef,
    enemyShots: Phaser.Physics.Arcade.Group,
    onDefeated: () => void
  ) {
    super(scene, def, 'boss_registry', enemyShots, onDefeated);
    this.setDepth(19);

    this.telegraphMs = def.registrySeal?.telegraphMs ?? 700;
    this.reshieldMs = def.registrySeal?.folioReshieldMs ?? 11000;
    const puddleWidth = def.registrySeal?.inkPuddleWidth ?? 104;
    const puddleDurationMs = def.registrySeal?.inkPuddleDurationMs ?? 3000;
    const folioMaxHp = def.registrySeal?.folioMaxHp ?? 3;
    const folioSpawns = def.registrySeal?.folioSpawns ?? [
      { x: 2080, y: 352 },
      { x: 2420, y: 352 }
    ];

    const body = this.arcadeBody;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.setSize(60, 76);
    body.setOffset(Math.round((this.width - 60) / 2), Math.round((this.height - 76) / 2));

    this.motion = new SealBossMotion(this);
    this.tentacleFx = new SealTentacleFX(scene, this.x, this.y);

    this.slamFx = new SealSlamFX(scene, this.x, this.floorSurfaceY, puddleWidth, puddleDurationMs);
    this.folioShield = new GreenFolioShield(scene, this.x, this.y, folioMaxHp, folioSpawns);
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
    return this.sealState;
  }

  public isTelegraphingSlam(): boolean {
    return this.sealState === 'telegraph_slam';
  }

  public getActiveInkPuddleCount(): number {
    return this.slamFx.getActiveInkPuddleCount();
  }

  public isShieldActive(): boolean {
    return this.folioShield.isShieldActive();
  }

  public isFolioActive(): boolean {
    return this.folioShield.isFolioActive();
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
    if (!defeated) this.motion.noteHit();
    spawnBurst(scene, x, y, 0xa371f7, 7, 110, 5);
    SoundFX.getInstance().playImpact();

    if (!defeated && !this.phaseTwoTriggered && this.hp < this.maxHp / 2) {
      this.phaseTwoTriggered = true;
      this.folioShield.activate(x, y);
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

    this.slamFx.destroy();
    this.folioShield.destroy();
    this.tentacleFx.destroy();
    this.motion.destroy();
  }

  public updateBoss(deltaMs: number, player: Player): void {
    if (!this.isBossActive || this.isDefeated) return;

    this.motion.update(deltaMs, this.sealState, this.phaseTwoTriggered);
    this.slamFx.updatePuddles(deltaMs);
    this.folioShield.update(deltaMs, this.x, this.y);
    if (this.phaseTwoTriggered && !this.folioShield.isShieldActive()) {
      this.reshieldTimerMs -= deltaMs;
      if (this.reshieldTimerMs <= 0) {
        this.folioShield.activate(this.x, this.y);
      }
    }
    this.stateTimerMs -= deltaMs;
    const sealBody = this.tentacleFx.head.body as Phaser.Physics.Arcade.Body;

    this.pose(this.sealState === 'telegraph_slam' ? 'ready' :
      this.sealState === 'slamming' || this.sealState === 'sweep_floor' ? 'attack' : 'idle');
    switch (this.sealState) {
      case 'idle': {
        this.tentacleFx.hide();
        if (this.stateTimerMs <= 0) {
          if (this.nextAttackIsSweep) {
            this.sealState = 'sweep_floor';
            this.stateTimerMs = 1500;
            this.tentacleFx.show(this.x - 40, this.floorY, this.x, this.y);
          } else {
            this.beginSlamTelegraph(player.x);
          }
          this.nextAttackIsSweep = !this.nextAttackIsSweep;
        }
        break;
      }

      case 'telegraph_slam': {
        const progress = Phaser.Math.Clamp(1 - this.stateTimerMs / this.telegraphMs, 0, 1);
        const pulse = this.slamFx.updateTelegraph(progress);
        const jitterX = (pulse - 0.5) * 6 * progress;
        this.tentacleFx.head.setPosition(this.targetX + jitterX, 168 - progress * 10);
        this.tentacleFx.sync(this.x, this.y);

        if (this.stateTimerMs <= 0) {
          this.slamFx.hideTelegraph();
          this.sealState = 'slamming';
          this.slamImpacted = false;
          this.stateTimerMs = 520;
          this.tentacleFx.head.setX(this.targetX);
          sealBody.enable = true;
          sealBody.setVelocity(0, 980);
        }
        break;
      }

      case 'slamming': {
        if (this.tentacleFx.head.y >= this.floorY) {
          this.tentacleFx.head.y = this.floorY;
          sealBody.setVelocity(0, 0);
          if (!this.slamImpacted) {
            this.slamImpacted = true;
            this.motion.noteImpact();
            this.slamFx.triggerImpact(this.tentacleFx.head.x, this.floorY - 34);
          }
        }
        this.tentacleFx.sync(this.x, this.y);
        if (this.stateTimerMs <= 0) {
          this.sealState = 'retracting';
          this.stateTimerMs = 450;
        }
        break;
      }

      case 'sweep_floor': {
        sealBody.enable = true;
        const progress = 1 - Math.max(0, this.stateTimerMs) / 1500;
        const sweepStart = this.x - 40;
        const sweepEnd = this.bossDef.arenaLeftX + 60;
        const pingPong = progress < 0.5 ? progress * 2 : (1 - progress) * 2;
        this.tentacleFx.head.setPosition(Phaser.Math.Linear(sweepStart, sweepEnd, pingPong), this.floorY);
        this.tentacleFx.sync(this.x, this.y);

        if (this.stateTimerMs <= 0) {
          this.sealState = 'retracting';
          this.stateTimerMs = 350;
        }
        break;
      }

      case 'retracting': {
        sealBody.enable = false;
        this.tentacleFx.head.x = Phaser.Math.Linear(this.tentacleFx.head.x, this.x, 0.2);
        this.tentacleFx.head.y = Phaser.Math.Linear(this.tentacleFx.head.y, this.y, 0.2);
        this.tentacleFx.sync(this.x, this.y);

        if (this.stateTimerMs <= 0) {
          this.sealState = 'idle';
          this.stateTimerMs = 900;
        }
        break;
      }
    }
    if (this.sealState !== 'idle') this.tentacleFx.sync(this.x, this.y);
  }

  private beginSlamTelegraph(playerX: number): void {
    this.targetX = Phaser.Math.Clamp(
      playerX,
      this.bossDef.arenaLeftX + 70,
      this.bossDef.arenaRightX - 150
    );
    this.sealState = 'telegraph_slam';
    this.stateTimerMs = this.telegraphMs;
    this.slamFx.showTelegraph(this.targetX);
    this.tentacleFx.show(this.targetX, 168, this.x, this.y);
  }

  public getWarningText(): string {
    if (this.folioShield.isShieldActive()) return '⚠ DESTRUYE EL FOLIO VERDE';
    if (this.isTelegraphingSlam()) return '⚠ ¡SELLO INMINENTE!';
    return '';
  }
}
