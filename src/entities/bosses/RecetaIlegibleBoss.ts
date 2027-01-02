import Phaser from 'phaser';
import { SoundFX } from '../../audio/SoundFX';
import { spawnBurst, spawnFloatingText, spawnShockwaveRing } from '../../effects/GameJuice';
import type { BossDef } from '../../types/game';
import type { Player } from '../Player';
import { BaseBoss } from './BaseBoss';

type RecetaState = 'idle' | 'telegraph' | 'spiral';

const DEFAULTS = {
  teleportTelegraphMs: 620,
  spiralCount: 8,
  phaseTwoSpiralCount: 12,
  camillaXs: [2140, 2360, 2580]
};

/** Boss 6: La Receta Ilegible. Teletransporte entre camillas y ondas en espiral. */
export class RecetaIlegibleBoss extends BaseBoss {
  private recetaState: RecetaState = 'idle';
  private stateTimerMs = 800;
  private phaseTwo = false;
  private teleports = 0;
  private spiralAngle = 0;
  private targetX: number;
  private readonly telegraphMs: number;
  private readonly spiralCount: number;
  private readonly phaseTwoSpiralCount: number;
  private readonly camillaXs: number[];
  private readonly camillas: Phaser.GameObjects.Image[] = [];
  private readonly mark: Phaser.GameObjects.Image;
  private readonly onSceneShutdown: () => void;
  private cleanedUp = false;

  constructor(
    scene: Phaser.Scene,
    def: BossDef,
    enemyShots: Phaser.Physics.Arcade.Group,
    onDefeated: () => void
  ) {
    super(scene, def, 'boss_receta_ilegible', enemyShots, onDefeated);
    this.setDepth(19);
    const cfg = def.recetaIlegible;
    this.telegraphMs = cfg?.teleportTelegraphMs ?? DEFAULTS.teleportTelegraphMs;
    this.spiralCount = cfg?.spiralCount ?? DEFAULTS.spiralCount;
    this.phaseTwoSpiralCount = cfg?.phaseTwoSpiralCount ?? DEFAULTS.phaseTwoSpiralCount;
    this.camillaXs = cfg?.camillaXs ?? DEFAULTS.camillaXs;
    this.targetX = def.spawnX;

    const body = this.arcadeBody;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.setSize(72, 78);
    body.setOffset(12, 10);

    for (const x of this.camillaXs) {
      this.camillas.push(scene.add.image(x, 478, 'health_camilla').setDepth(12));
    }
    this.mark = scene.add.image(def.spawnX, 468, 'health_camilla').setDepth(14).setTint(0xf43f5e).setVisible(false);
    this.onSceneShutdown = (): void => this.cleanupExtras();
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onSceneShutdown);
  }

  public getTeleportCount(): number {
    return this.teleports;
  }

  public override takeDamage(amount = 1): boolean {
    if (!this.isBossActive || this.isDefeated) return false;
    const { scene, x, y } = this;
    const defeated = super.takeDamage(amount);
    if (!scene) return defeated;
    spawnBurst(scene, x, y, 0x5eead4, 7, 110, 5);
    SoundFX.getInstance().playImpact();
    if (!defeated && !this.phaseTwo && this.hp <= (this.bossDef.phaseTwoHp ?? Math.ceil(this.maxHp / 2))) {
      this.phaseTwo = true;
      spawnShockwaveRing(scene, x, y, 0xf43f5e, 84);
      spawnFloatingText(scene, x, y - 52, '¡RECETA ILEGIBLE: FASE 2!', '#fda4af', '14px');
    }
    if (defeated) {
      spawnBurst(scene, x, y, 0xffd33d, 24, 220, 7);
      spawnFloatingText(scene, x, y - 46, '¡RECETA DESCIFRADA!', '#00f5d4', '16px');
    }
    return defeated;
  }

  protected override cleanupExtras(): void {
    if (this.cleanedUp) return;
    this.cleanedUp = true;
    this.scene?.events.off(Phaser.Scenes.Events.SHUTDOWN, this.onSceneShutdown);
    for (const camilla of this.camillas) {
      if (camilla.active) camilla.destroy();
    }
    if (this.mark.active) this.mark.destroy();
  }

  public updateBoss(deltaMs: number, player: Player): void {
    if (!this.isBossActive || this.isDefeated) return;
    this.stateTimerMs -= deltaMs;
    this.pose(this.recetaState === 'idle' ? 'idle' : this.recetaState === 'telegraph' ? 'ready' : 'attack');

    if (this.recetaState === 'idle' && this.stateTimerMs <= 0) this.beginTeleport(player);
    else if (this.recetaState === 'telegraph') this.tickTelegraph();
    else if (this.recetaState === 'spiral') this.tickSpiral(deltaMs);
  }

  private beginTeleport(player: Player): void {
    const options = this.camillaXs.filter((x) => Math.abs(x - this.x) > 40);
    this.targetX = options[Math.floor(Math.abs(player.x + this.teleports * 37) % options.length)] ?? this.camillaXs[0];
    this.recetaState = 'telegraph';
    this.stateTimerMs = this.telegraphMs;
    this.mark.setPosition(this.targetX, 468).setVisible(true);
    spawnFloatingText(this.scene, this.targetX, 430, '¡CAMILLA!', '#fda4af', '12px');
  }

  private tickTelegraph(): void {
    const pulse = 0.5 + 0.5 * Math.sin(this.stateTimerMs / 50);
    this.mark.setAlpha(0.35 + 0.55 * pulse);
    if (this.stateTimerMs > 0) return;
    this.setPosition(this.targetX, this.y);
    this.arcadeBody.reset(this.targetX, this.y);
    this.teleports += 1;
    this.mark.setVisible(false);
    this.recetaState = 'spiral';
    this.stateTimerMs = this.phaseTwo ? 900 : 720;
    this.fireSpiral();
  }

  private tickSpiral(deltaMs: number): void {
    this.spiralAngle += deltaMs * 0.008;
    if (this.stateTimerMs > 0) return;
    this.recetaState = 'idle';
    this.stateTimerMs = this.phaseTwo ? 520 : 760;
  }

  private fireSpiral(): void {
    const count = this.phaseTwo ? this.phaseTwoSpiralCount : this.spiralCount;
    for (let i = 0; i < count; i += 1) {
      const angle = this.spiralAngle + (Math.PI * 2 * i) / count;
      const shot = this.enemyShots.create(this.x, this.y - 8, 'health_wave') as Phaser.Physics.Arcade.Sprite | undefined;
      if (!shot) continue;
      const body = shot.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(false);
      body.setVelocity(Math.cos(angle) * 210, Math.sin(angle) * 210);
      shot.setDepth(24);
      shot.setData('bornAt', this.scene.time.now);
    }
    spawnShockwaveRing(this.scene, this.x, this.y, 0x5eead4, 56);
    spawnFloatingText(this.scene, this.x, this.y - 58, '¡ONDAS EN ESPIRAL!', '#99f6e4', '12px');
  }
}
