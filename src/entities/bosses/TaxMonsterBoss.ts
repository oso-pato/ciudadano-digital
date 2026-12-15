import Phaser from 'phaser';
import { SoundFX } from '../../audio/SoundFX';
import {
  spawnBurst,
  spawnFloatingText,
  spawnShockwaveRing
} from '../../effects/GameJuice';
import type { BossDef } from '../../types/game';
import type { Player } from '../Player';
import { BaseBoss } from './BaseBoss';

type TaxAttackPattern = 'deudas_infinitas' | 'citacion' | 'congelamiento';

export class TaxMonsterBoss extends BaseBoss {
  private attackCooldownMs = 1200;
  private patternIndex = 0;
  private floatPhase = 0;
  private phaseTwoTriggered = false;

  private readonly patterns: TaxAttackPattern[] = [
    'deudas_infinitas',
    'citacion',
    'congelamiento'
  ];

  constructor(
    scene: Phaser.Scene,
    def: BossDef,
    enemyShots: Phaser.Physics.Arcade.Group,
    onDefeated: () => void
  ) {
    super(scene, def, 'boss_taxes', enemyShots, onDefeated);
    this.setDepth(19);
    const body = this.arcadeBody;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.setSize(66, 76);
    body.setOffset(8, 6);
  }

  public override takeDamage(amount = 1): boolean {
    const defeated = super.takeDamage(amount);
    spawnBurst(this.scene, this.x, this.y, 0xffd33d, 7, 110, 5);
    SoundFX.getInstance().playImpact();

    if (!defeated && !this.phaseTwoTriggered && this.hp <= this.maxHp / 2) {
      this.phaseTwoTriggered = true;
      this.scene.cameras.main.shake(180, 0.012);
      spawnShockwaveRing(this.scene, this.x, this.y, 0xf85149, 76);
      spawnFloatingText(this.scene, this.x, this.y - 54, '¡MORA ACUMULADA! FASE 2', '#ff7b72', '14px');
      SoundFX.getInstance().playBossAttack();
    }

    if (defeated) {
      spawnBurst(this.scene, this.x, this.y, 0xffd33d, 22, 210, 7);
      spawnShockwaveRing(this.scene, this.x, this.y, 0x00f5d4, 96);
      spawnFloatingText(this.scene, this.x, this.y - 40, '¡IMPUESTOS DIGITALIZADOS!', '#00f5d4', '16px');
      this.scene.cameras.main.shake(220, 0.014);
    }

    return defeated;
  }

  public updateBoss(deltaMs: number, player: Player): void {
    if (!this.isBossActive || this.isDefeated) return;

    const enraged = this.hp <= this.maxHp / 2;
    this.floatPhase += deltaMs * (enraged ? 0.0045 : 0.003);
    this.y = this.bossDef.spawnY - 40 + Math.sin(this.floatPhase) * 42;
    this.setFlipX(player.x < this.x);

    this.attackCooldownMs -= deltaMs;
    if (this.attackCooldownMs > 0) return;

    const pattern = this.patterns[this.patternIndex % this.patterns.length];
    this.patternIndex += 1;
    const pace = enraged ? 0.78 : 1;

    switch (pattern) {
      case 'deudas_infinitas':
        this.castInfiniteDebts(enraged);
        this.attackCooldownMs = Math.round(1500 * pace);
        break;
      case 'citacion':
        this.castCitation(player, enraged);
        this.attackCooldownMs = Math.round(1200 * pace);
        break;
      case 'congelamiento':
        this.castAccountFreeze(player);
        this.attackCooldownMs = Math.round(1650 * pace);
        break;
    }
  }

  private castInfiniteDebts(enraged: boolean): void {
    const velocities = enraged
      ? [
          { vx: -200, vy: -280 },
          { vx: -290, vy: -330 },
          { vx: -380, vy: -260 },
          { vx: -460, vy: -290 }
        ]
      : [
          { vx: -220, vy: -265 },
          { vx: -315, vy: -315 },
          { vx: -410, vy: -235 }
        ];

    spawnFloatingText(this.scene, this.x - 10, this.y - 48, 'DEUDAS INFINITAS', '#ffd33d', '11px');
    SoundFX.getInstance().playBossAttack();

    for (const v of velocities) {
      const debt = this.enemyShots.create(
        this.x - 30,
        this.y - 10,
        'proj_debt'
      ) as Phaser.Physics.Arcade.Sprite | undefined;
      if (!debt) continue;

      const body = debt.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(true);
      body.setBounce(0.84, 0.84);
      body.setVelocity(v.vx, v.vy);
      body.setAngularVelocity(-240);
      debt.setDepth(22);
      debt.setData('kind', 'debt');
      debt.setData('bornAt', this.scene.time.now);
    }
  }

  private castCitation(player: Player, enraged: boolean): void {
    const offsets = enraged ? [-0.14, 0, 0.14] : [0];
    const baseAngle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
    const speed = enraged ? 420 : 390;

    spawnFloatingText(this.scene, this.x - 10, this.y - 48, '¡CITACIÓN!', '#ffa657', '11px');

    for (const offset of offsets) {
      const citation = this.enemyShots.create(
        this.x - 24,
        this.y,
        'proj_citation'
      ) as Phaser.Physics.Arcade.Sprite | undefined;
      if (!citation) continue;

      const body = citation.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(false);
      const angle = baseAngle + offset;
      body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
      citation.setRotation(angle);
      citation.setDepth(22);
      citation.setData('kind', 'citation');
      citation.setData('bornAt', this.scene.time.now);
    }
  }

  private castAccountFreeze(player: Player): void {
    spawnShockwaveRing(this.scene, this.x - 26, this.y + 8, 0x38bdf8, 34);
    spawnFloatingText(this.scene, this.x - 10, this.y - 48, 'CONGELAR CUENTA', '#7dd3fc', '11px');
    SoundFX.getInstance().playFreezeAttack();

    const orb = this.enemyShots.create(
      this.x - 26,
      this.y + 8,
      'proj_freeze'
    ) as Phaser.Physics.Arcade.Sprite | undefined;
    if (!orb) return;

    const body = orb.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    const angle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
    const speed = 310;
    body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    orb.setDepth(22);
    orb.setData('kind', 'freeze');
    orb.setData('bornAt', this.scene.time.now);
  }
}
