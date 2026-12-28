import Phaser from 'phaser';
import { SoundFX } from '../../audio/SoundFX';
import { spawnBurst, spawnFloatingText, spawnShockwaveRing } from '../../effects/GameJuice';
import type { BossDef } from '../../types/game';
import type { Player } from '../Player';
import { BaseBoss } from './BaseBoss';

type RadarState =
  | 'idle'
  | 'flash_telegraph'
  | 'flashing'
  | 'cone_burst'
  | 'sweep_telegraph'
  | 'sweeping';

const DEFAULTS = {
  flashTelegraphMs: 620,
  flashMs: 240,
  flashRange: 280,
  coneCount: 3,
  sweepTelegraphMs: 720,
  sweepMs: 1200,
  sweepDamage: 1
};

/**
 * Boss 3: Radar Blindado (fotomultas + conos + barrido de radar en Fase 2).
 * Ataques con aviso claro y máquina de estados guiada por delta, sin timers
 * persistentes, para poder medirla en E2E y limpiar todo en SHUTDOWN.
 */
export class TrafficRadarBoss extends BaseBoss {
  private radarState: RadarState = 'idle';
  private stateTimerMs = 900;
  private attackIndex = 0;
  private phaseTwo = false;
  private flashImpacted = false;
  private facing: 1 | -1 = -1;

  private readonly flashTelegraphMs: number;
  private readonly flashMs: number;
  private readonly flashRange: number;
  private readonly coneCount: number;
  private readonly sweepTelegraphMs: number;
  private readonly sweepMs: number;
  private readonly sweepDamage: number;

  private readonly sweepBeam: Phaser.GameObjects.Rectangle;
  private readonly flashCone: Phaser.GameObjects.Image;
  private readonly flashCore: Phaser.GameObjects.Image;
  private readonly onSceneShutdown: () => void;
  private cleanedUp = false;

  constructor(
    scene: Phaser.Scene,
    def: BossDef,
    enemyShots: Phaser.Physics.Arcade.Group,
    onDefeated: () => void
  ) {
    super(scene, def, 'boss_traffic_radar', enemyShots, onDefeated);
    this.setDepth(19);

    const cfg = def.trafficRadar;
    this.flashTelegraphMs = cfg?.flashTelegraphMs ?? DEFAULTS.flashTelegraphMs;
    this.flashMs = cfg?.flashMs ?? DEFAULTS.flashMs;
    this.flashRange = cfg?.flashRange ?? DEFAULTS.flashRange;
    this.coneCount = cfg?.coneCount ?? DEFAULTS.coneCount;
    this.sweepTelegraphMs = cfg?.sweepTelegraphMs ?? DEFAULTS.sweepTelegraphMs;
    this.sweepMs = cfg?.sweepMs ?? DEFAULTS.sweepMs;
    this.sweepDamage = cfg?.sweepDamage ?? DEFAULTS.sweepDamage;

    const body = this.arcadeBody;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.setSize(72, 84);
    body.setOffset(10, 10);

    this.flashCone = scene.add
      .image(this.x, this.y + 30, 'radar_flash_cone')
      .setOrigin(0, 0.5)
      .setDepth(18)
      .setVisible(false);
    this.flashCore = scene.add
      .image(this.x, this.y + 30, 'radar_flash_cone')
      .setOrigin(0, 0.5)
      .setDepth(18)
      .setAlpha(0.85)
      .setVisible(false);
    this.sweepBeam = scene.add
      .rectangle(def.arenaLeftX, 470, 26, 92, 0x3fb950, 0)
      .setDepth(18)
      .setVisible(false);

    this.onSceneShutdown = (): void => this.cleanupExtras();
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onSceneShutdown);
  }

  public getRadarState(): RadarState {
    return this.radarState;
  }

  public isPhaseTwo(): boolean {
    return this.phaseTwo;
  }

  public isSweepActive(): boolean {
    return this.radarState === 'sweeping';
  }

  public isFlashConeVisible(): boolean { return this.flashCone.visible || this.flashCore.visible; }

  public getFlashAlpha(): number {
    return this.isFlashConeVisible() ? Math.max(this.flashCone.alpha, this.flashCore.alpha) : 0;
  }

  private positionFlashCone(): void {
    const beamX = this.facing > 0 ? this.x : this.x - this.flashRange;
    this.flashCone.setPosition(beamX, this.y + 30).setFlipX(this.facing < 0);
    this.flashCore.setPosition(beamX, this.y + 30).setFlipX(this.facing < 0);
  }

  public override takeDamage(amount = 1): boolean {
    if (!this.isBossActive || this.isDefeated) return false;

    // Captura las referencias ANTES de super.takeDamage: si este golpe mata al
    // boss, Phaser lo destruye y acceder a this.scene lanzaría un TypeError.
    const { scene, x, y } = this;
    const defeated = super.takeDamage(amount);
    if (!scene) return defeated;

    spawnBurst(scene, x, y, 0x3fb950, 7, 110, 5);
    SoundFX.getInstance().playImpact();

    if (!defeated && !this.phaseTwo && this.hp <= (this.bossDef.phaseTwoHp ?? Math.ceil(this.maxHp / 2) - 1)) {
      this.phaseTwo = true;
      SoundFX.getInstance().playShieldUp();
      spawnShockwaveRing(scene, x, y, 0x3fb950, 84);
      spawnFloatingText(scene, x, y - 52, '¡RADAR BLINDADO: FASE 2!', '#3fb950', '14px');
    }
    if (defeated) {
      spawnBurst(scene, x, y, 0xf0883e, 24, 220, 7);
      spawnShockwaveRing(scene, x, y, 0x00f5d4, 100);
      spawnFloatingText(scene, x, y - 46, '¡RADAR CLAUSURADO!', '#00f5d4', '16px');
      scene.cameras.main.shake(240, 0.015);
    }
    return defeated;
  }

  protected override cleanupExtras(): void {
    if (this.cleanedUp) return;
    this.cleanedUp = true;
    this.scene?.events.off(Phaser.Scenes.Events.SHUTDOWN, this.onSceneShutdown);
    if (this.flashCone.active) this.flashCone.destroy();
    if (this.flashCore.active) this.flashCore.destroy();
    if (this.sweepBeam.active) this.sweepBeam.destroy();
  }

  public updateBoss(deltaMs: number, player: Player): void {
    if (!this.isBossActive || this.isDefeated) return;
    this.stateTimerMs -= deltaMs;
    this.pose(this.radarState === 'idle' ? 'idle' : this.radarState.endsWith('telegraph') ? 'ready' : 'attack');
    if (this.radarState === 'flash_telegraph' || this.radarState === 'flashing') {
      this.positionFlashCone();
    } else {
      this.flashCone.setVisible(false).setAlpha(0);
      this.flashCore.setVisible(false).setAlpha(0);
    }

    switch (this.radarState) {
      case 'idle': {
        this.flashCone.setVisible(false).setAlpha(0);
        this.flashCore.setVisible(false).setAlpha(0);
        this.sweepBeam.setVisible(false);
        if (this.stateTimerMs <= 0) this.beginNextAttack(player);
        break;
      }
      case 'flash_telegraph': {
        this.facing = player.x < this.x ? -1 : 1;
        this.positionFlashCone();
        this.flashCone.setVisible(true);
        this.flashCore.setVisible(true);
        const progress = Phaser.Math.Clamp(1 - this.stateTimerMs / this.flashTelegraphMs, 0, 1);
        const pulse = 0.5 + 0.5 * Math.sin(this.stateTimerMs / 45);
        this.flashCone.setAlpha(0.12 + 0.26 * progress * pulse);
        this.flashCore.setAlpha(0.04 + 0.42 * progress * pulse);
        this.setTint(0xffd33d);

        if (this.stateTimerMs <= 0) {
          this.radarState = 'flashing';
          this.stateTimerMs = this.flashMs;
          this.flashImpacted = false;
          this.clearTint();
          SoundFX.getInstance().playRadarFlash();
        }
        break;
      }
      case 'flashing': {
        this.flashCone.setAlpha(0.78);
        this.flashCore.setAlpha(0.95);
        if (!this.flashImpacted && this.isPlayerInFlash(player)) {
          this.flashImpacted = true;
          player.takeDamage(1, this.facing * 240);
          spawnFloatingText(this.scene, player.x, player.y - 40, '¡FOTOMULTA!', '#ffd33d', '14px');
          this.scene.cameras.main.shake(120, 0.009);
        }
        if (this.stateTimerMs <= 0) {
          this.radarState = 'idle';
          this.stateTimerMs = 850;
          this.flashCone.setVisible(false).setAlpha(0);
          this.flashCore.setVisible(false).setAlpha(0);
        }
        break;
      }
      case 'cone_burst': {
        this.radarState = 'idle';
        this.stateTimerMs = 950;
        break;
      }
      case 'sweep_telegraph': {
        this.sweepBeam.setVisible(true);
        const progress = Phaser.Math.Clamp(1 - this.stateTimerMs / this.sweepTelegraphMs, 0, 1);
        const pulse = 0.5 + 0.5 * Math.sin(this.stateTimerMs / 50);
        this.sweepBeam.setFillStyle(0x3fb950, 0.12 + 0.3 * progress * pulse);
        this.setTint(0x3fb950);

        if (this.stateTimerMs <= 0) {
          this.radarState = 'sweeping';
          this.stateTimerMs = this.sweepMs;
          this.clearTint();
          SoundFX.getInstance().playRadarSweep();
        }
        break;
      }
      case 'sweeping': {
        const progress = Phaser.Math.Clamp(1 - this.stateTimerMs / this.sweepMs, 0, 1);
        const beamX = Phaser.Math.Linear(
          this.bossDef.arenaLeftX + 20,
          this.bossDef.arenaRightX - 20,
          progress
        );
        this.sweepBeam.setX(beamX);
        this.sweepBeam.setFillStyle(0x3fb950, 0.42);
        if (Math.abs(player.x - beamX) < 34 && player.y > 420) {
          player.takeDamage(this.sweepDamage, player.x < beamX ? -260 : 260);
        }
        if (this.stateTimerMs <= 0) {
          this.radarState = 'idle';
          this.stateTimerMs = 900;
        }
        break;
      }
    }
  }

  private beginNextAttack(player: Player): void {
    this.facing = player.x < this.x ? -1 : 1;
    const wantsSweep = this.phaseTwo && this.attackIndex % 3 === 2;
    const wantsCones = this.attackIndex % 2 === 1;

    if (wantsSweep) {
      this.radarState = 'sweep_telegraph';
      this.stateTimerMs = this.sweepTelegraphMs;
      this.sweepBeam.setPosition(this.bossDef.arenaLeftX + 20, 470);
      SoundFX.getInstance().playRadarSweep();
    } else if (wantsCones) {
      this.radarState = 'cone_burst';
      this.fireConeBurst();
    } else {
      this.radarState = 'flash_telegraph';
      this.stateTimerMs = this.flashTelegraphMs;
      SoundFX.getInstance().playTrafficLightWarn();
    }
    this.attackIndex += 1;
  }

  private isPlayerInFlash(player: Player): boolean {
    const dx = player.x - this.x;
    return Math.sign(dx) === this.facing && Math.abs(dx) <= this.flashRange && Math.abs(player.y - this.y) < 130;
  }

  private fireConeBurst(): void {
    SoundFX.getInstance().playTrafficCone();
    for (let i = 0; i < this.coneCount; i += 1) {
      const cone = this.enemyShots.create(
        this.x + this.facing * 34,
        this.y - 8,
        'traffic_cone_shot'
      ) as Phaser.Physics.Arcade.Sprite | undefined;
      if (!cone) continue;
      const body = cone.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(true);
      body.setVelocity(this.facing * (190 + i * 45), -300 + i * 90);
      cone.setDepth(24);
      cone.setFlipX(this.facing < 0);
      cone.setData('kind', 'traffic_cone');
      cone.setData('bornAt', this.scene.time.now);
    }
    spawnBurst(this.scene, this.x + this.facing * 40, this.y, 0xf0883e, 10, 130, 5);
    spawnFloatingText(this.scene, this.x, this.y - 56, '¡RÁFAGA DE INFRACCIONES!', '#f0883e', '12px');
  }
}
