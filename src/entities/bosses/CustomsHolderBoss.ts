import Phaser from 'phaser';
import { SoundFX } from '../../audio/SoundFX';
import { spawnBurst, spawnFloatingText, spawnShockwaveRing } from '../../effects/GameJuice';
import type { BossDef } from '../../types/game';
import type { Player } from '../Player';
import { BaseBoss } from './BaseBoss';

type CustomsState = 'idle' | 'slam_telegraph' | 'slamming' | 'burst';

const DEFAULTS = {
  slamTelegraphMs: 650,
  slamDamage: 1,
  slamWidth: 116,
  burstCount: 3,
  phaseTwoBurstCount: 5
};

const SLAM_DROP_MS = 300;
const SLAM_START_Y = 90;
const SLAM_IMPACT_Y = 452;
const FLOOR_SURFACE_Y = 492;

/**
 * Boss 4: Retenedor de Carga (Aduana e Importaciones).
 * Alterna descargas de contenedor telegrafiadas en el suelo y ráfagas de
 * paquetes físicos. En Fase 2 (<50% HP) acelera y lanza más carga.
 * Máquina de estados guiada por delta, sin timers persistentes.
 */
export class CustomsHolderBoss extends BaseBoss {
  private customsState: CustomsState = 'idle';
  private stateTimerMs = 900;
  private attackIndex = 0;
  private phaseTwo = false;
  private slamImpacted = false;
  private targetX = 0;
  private facing: 1 | -1 = -1;

  private readonly slamTelegraphMs: number;
  private readonly slamDamage: number;
  private readonly slamWidth: number;
  private readonly burstCount: number;
  private readonly phaseTwoBurstCount: number;

  private readonly slamZone: Phaser.GameObjects.Image;
  private readonly fallingCrate: Phaser.GameObjects.Image;
  private readonly onSceneShutdown: () => void;
  private cleanedUp = false;

  constructor(
    scene: Phaser.Scene,
    def: BossDef,
    enemyShots: Phaser.Physics.Arcade.Group,
    onDefeated: () => void
  ) {
    super(scene, def, 'boss_customs_holder', enemyShots, onDefeated);
    this.setDepth(19);

    const cfg = def.customsHolder;
    this.slamTelegraphMs = cfg?.slamTelegraphMs ?? DEFAULTS.slamTelegraphMs;
    this.slamDamage = cfg?.slamDamage ?? DEFAULTS.slamDamage;
    this.slamWidth = cfg?.slamWidth ?? DEFAULTS.slamWidth;
    this.burstCount = cfg?.burstCount ?? DEFAULTS.burstCount;
    this.phaseTwoBurstCount = cfg?.phaseTwoBurstCount ?? DEFAULTS.phaseTwoBurstCount;

    const body = this.arcadeBody;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.setSize(84, 86);
    body.setOffset(10, 10);

    this.slamZone = scene.add
      .image(this.x, FLOOR_SURFACE_Y - 16, 'customs_slam_zone')
      .setDisplaySize(this.slamWidth, 26)
      .setDepth(15)
      .setVisible(false);
    this.fallingCrate = scene.add
      .image(this.x, SLAM_START_Y, 'customs_container')
      .setDisplaySize(62, 46)
      .setDepth(22)
      .setVisible(false);

    this.onSceneShutdown = (): void => this.cleanupExtras();
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onSceneShutdown);
  }

  public getCustomsState(): CustomsState {
    return this.customsState;
  }

  public isPhaseTwo(): boolean {
    return this.phaseTwo;
  }

  public override takeDamage(amount = 1): boolean {
    if (!this.isBossActive || this.isDefeated) return false;

    // Captura referencias antes de super.takeDamage: el golpe final destruye el sprite.
    const { scene, x, y } = this;
    const defeated = super.takeDamage(amount);
    if (!scene) return defeated;

    spawnBurst(scene, x, y, 0x2dd4bf, 7, 110, 5);
    SoundFX.getInstance().playImpact();

    if (!defeated && !this.phaseTwo && this.hp <= (this.bossDef.phaseTwoHp ?? Math.ceil(this.maxHp / 2) - 1)) {
      this.phaseTwo = true;
      SoundFX.getInstance().playShieldUp();
      spawnShockwaveRing(scene, x, y, 0x2dd4bf, 84);
      spawnFloatingText(scene, x, y - 52, '¡CARGA PESADA: FASE 2!', '#2dd4bf', '14px');
    }
    if (defeated) {
      spawnBurst(scene, x, y, 0xffd33d, 24, 220, 7);
      spawnShockwaveRing(scene, x, y, 0x00f5d4, 100);
      spawnFloatingText(scene, x, y - 46, '¡CARGA LIBERADA!', '#00f5d4', '16px');
      scene.cameras.main.shake(240, 0.015);
    }
    return defeated;
  }

  protected override cleanupExtras(): void {
    if (this.cleanedUp) return;
    this.cleanedUp = true;
    this.scene?.events.off(Phaser.Scenes.Events.SHUTDOWN, this.onSceneShutdown);
    if (this.slamZone.active) this.slamZone.destroy();
    if (this.fallingCrate.active) this.fallingCrate.destroy();
  }

  public updateBoss(deltaMs: number, player: Player): void {
    if (!this.isBossActive || this.isDefeated) return;
    this.stateTimerMs -= deltaMs;

    this.pose(this.customsState === 'idle' ? 'idle' : this.customsState === 'slam_telegraph' ? 'ready' : 'attack');
    switch (this.customsState) {
      case 'idle': {
        this.slamZone.setVisible(false);
        this.fallingCrate.setVisible(false);
        if (this.stateTimerMs <= 0) this.beginNextAttack(player);
        break;
      }
      case 'slam_telegraph': {
        const progress = Phaser.Math.Clamp(1 - this.stateTimerMs / this.slamTelegraphMs, 0, 1);
        const pulse = 0.5 + 0.5 * Math.sin(this.stateTimerMs / 45);
        this.slamZone.setAlpha(0.35 + 0.55 * progress * pulse);
        this.fallingCrate.setY(SLAM_START_Y - progress * 10);
        this.setTint(0xffd33d);

        if (this.stateTimerMs <= 0) {
          this.customsState = 'slamming';
          this.stateTimerMs = SLAM_DROP_MS;
          this.slamImpacted = false;
          this.fallingCrate.setY(SLAM_START_Y);
          this.clearTint();
        }
        break;
      }
      case 'slamming': {
        const progress = Phaser.Math.Clamp(1 - this.stateTimerMs / SLAM_DROP_MS, 0, 1);
        this.fallingCrate.setY(Phaser.Math.Linear(SLAM_START_Y, SLAM_IMPACT_Y, progress));
        this.slamZone.setTint(0xf85149).setAlpha(0.85);

        if (!this.slamImpacted && progress >= 0.86) {
          this.slamImpacted = true;
          SoundFX.getInstance().playCustomsSlam();
          spawnBurst(this.scene, this.targetX, FLOOR_SURFACE_Y - 14, 0xffd33d, 14, 170, 6);
          spawnShockwaveRing(this.scene, this.targetX, FLOOR_SURFACE_Y - 10, 0xf85149, 76);
          this.scene.cameras.main.shake(140, 0.011);
          const dx = Math.abs(player.x - this.targetX);
          if (dx <= this.slamWidth / 2 + 8 && player.y > 330) {
            player.takeDamage(this.slamDamage, player.x < this.targetX ? -240 : 240);
            spawnFloatingText(this.scene, player.x, player.y - 40, '¡CARGA RETENIDA!', '#f85149', '14px');
          }
        }
        if (this.stateTimerMs <= 0) {
          this.customsState = 'idle';
          this.stateTimerMs = this.phaseTwo ? 620 : 850;
          this.slamZone.setVisible(false);
          this.fallingCrate.setVisible(false);
        }
        break;
      }
      case 'burst': {
        if (this.stateTimerMs <= 0) {
          this.customsState = 'idle';
          this.stateTimerMs = this.phaseTwo ? 620 : 850;
        }
        break;
      }
    }
  }

  private beginNextAttack(player: Player): void {
    this.facing = player.x < this.x ? -1 : 1;
    if (this.attackIndex % 2 === 1) this.beginBurst();
    else this.beginSlam(player);
    this.attackIndex += 1;
  }

  private beginSlam(player: Player): void {
    this.targetX = Phaser.Math.Clamp(
      player.x,
      this.bossDef.arenaLeftX + 90,
      this.bossDef.arenaRightX - 90
    );
    this.customsState = 'slam_telegraph';
    this.stateTimerMs = this.slamTelegraphMs;
    this.slamZone
      .setPosition(this.targetX, FLOOR_SURFACE_Y - 16)
      .setVisible(true)
      .clearTint()
      .setAlpha(0.5);
    this.fallingCrate.setPosition(this.targetX, SLAM_START_Y).setVisible(true);
    SoundFX.getInstance().playCustomsTelegraph();
    spawnFloatingText(this.scene, this.targetX, FLOOR_SURFACE_Y - 48, '¡CARGA EN CAÍDA!', '#ffd33d', '11px');
  }

  private beginBurst(): void {
    this.customsState = 'burst';
    this.stateTimerMs = 340;
    const count = this.phaseTwo ? this.phaseTwoBurstCount : this.burstCount;
    SoundFX.getInstance().playCustomsThrow();

    for (let i = 0; i < count; i += 1) {
      const heavy = this.phaseTwo && i === count - 1;
      const crate = this.enemyShots.create(
        this.x + this.facing * 40,
        this.y - 10,
        heavy ? 'customs_container' : 'customs_crate'
      ) as Phaser.Physics.Arcade.Sprite | undefined;
      if (!crate) continue;
      const body = crate.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(true);
      body.setVelocity(this.facing * (210 + i * 42), -320 - i * 42);
      crate.setDepth(24);
      crate.setData('kind', 'customs_crate');
      crate.setData('bornAt', this.scene.time.now);
    }

    spawnBurst(this.scene, this.x + this.facing * 42, this.y, 0x2dd4bf, 10, 130, 5);
    spawnFloatingText(
      this.scene,
      this.x,
      this.y - 58,
      this.phaseTwo ? '¡CONTENEDORES PESADOS!' : '¡LLUVIA DE PAQUETES!',
      '#2dd4bf',
      '12px'
    );
  }
}
