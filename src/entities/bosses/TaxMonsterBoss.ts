import Phaser from 'phaser';
import type { BossDef } from '../../types/game';
import type { Player } from '../Player';
import { BaseBoss } from './BaseBoss';

type TaxAttackPattern = 'deudas_infinitas' | 'citacion' | 'congelamiento';

export class TaxMonsterBoss extends BaseBoss {
  private attackCooldownMs = 1300;
  private patternIndex = 0;
  private floatPhase = 0;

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
    const body = this.arcadeBody;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.setSize(62, 74);
    body.setOffset(7, 6);
  }

  public updateBoss(deltaMs: number, player: Player): void {
    if (!this.isBossActive || this.isDefeated) return;

    // Hovering menacing movement on right side of arena
    this.floatPhase += deltaMs * 0.003;
    this.y = this.bossDef.spawnY - 40 + Math.sin(this.floatPhase) * 38;
    this.setFlipX(player.x < this.x);

    this.attackCooldownMs -= deltaMs;
    if (this.attackCooldownMs > 0) return;

    const pattern = this.patterns[this.patternIndex % this.patterns.length];
    this.patternIndex += 1;

    switch (pattern) {
      case 'deudas_infinitas':
        this.castInfiniteDebts();
        this.attackCooldownMs = 1550;
        break;
      case 'citacion':
        this.castCitation(player);
        this.attackCooldownMs = 1250;
        break;
      case 'congelamiento':
        this.castAccountFreeze(player);
        this.attackCooldownMs = 1700;
        break;
    }
  }

  private castInfiniteDebts(): void {
    const velocities = [
      { vx: -220, vy: -260 },
      { vx: -310, vy: -310 },
      { vx: -400, vy: -230 }
    ];

    for (const v of velocities) {
      const debt = this.enemyShots.create(
        this.x - 28,
        this.y - 10,
        'proj_debt'
      ) as Phaser.Physics.Arcade.Sprite | undefined;
      if (!debt) continue;

      const body = debt.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(true);
      body.setBounce(0.85, 0.85);
      body.setVelocity(v.vx, v.vy);
      debt.setData('kind', 'debt');
      debt.setData('bornAt', this.scene.time.now);
      
      // Add visual indicator for bounce
      this.scene.time.delayedCall(100, () => {
        if (debt.active) {
          const indicator = this.scene.add.rectangle(debt.x, debt.y, 24, 24, 0xff0000);
          indicator.setOrigin(0.5);
          indicator.setAlpha(0.6);
          this.scene.tweens.add({
            targets: indicator,
            alpha: 0,
            duration: 300,
            onComplete: () => indicator.destroy()
          });
        }
      });
    }
  }

  private castCitation(player: Player): void {
    const citation = this.enemyShots.create(
      this.x - 24,
      this.y,
      'proj_citation'
    ) as Phaser.Physics.Arcade.Sprite | undefined;
    if (!citation) return;

    const body = citation.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    const angle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
    const speed = 390;
    body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    citation.setRotation(angle);
    citation.setData('kind', 'citation');
    citation.setData('bornAt', this.scene.time.now);
  }

  private castAccountFreeze(player: Player): void {
    const orb = this.enemyShots.create(
      this.x - 26,
      this.y + 8,
      'proj_freeze'
    ) as Phaser.Physics.Arcade.Sprite | undefined;
    if (!orb) return;

    const body = orb.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    const angle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
    const speed = 300;
    body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    orb.setData('kind', 'freeze');
    orb.setData('bornAt', this.scene.time.now);

    // Add visual indicator for freeze effect
    const indicator = this.scene.add.rectangle(orb.x, orb.y, 40, 40, 0x38bdf8);
    indicator.setOrigin(0.5);
    indicator.setAlpha(0.6);
    indicator.setDepth(1000); // Ensure it's on top
    this.scene.tweens.add({
      targets: indicator,
      alpha: 0,
      duration: 1000,
      onComplete: () => {
        if (indicator.active) {
          indicator.destroy();
        }
      }
    });
    
    // Add ice indicator above player when freeze effect is applied
    const iceIndicator = this.scene.add.rectangle(player.x, player.y - 30, 30, 15, 0x38bdf8);
    iceIndicator.setOrigin(0.5);
    iceIndicator.setAlpha(0.7);
    iceIndicator.setDepth(1001); // Ensure it's on top of player
    
    this.scene.tweens.add({
      targets: iceIndicator,
      alpha: 0,
      duration: 800,
      onComplete: () => {
        if (iceIndicator.active) {
          iceIndicator.destroy();
        }
      }
    });
    
    // Add visual effect when player is freed from freeze
    const freeIndicator = this.scene.add.rectangle(player.x, player.y - 40, 25, 25, 0x38bdf8);
    freeIndicator.setOrigin(0.5);
    freeIndicator.setAlpha(0.7);
    freeIndicator.setDepth(1002); // Ensure it's on top
    
    this.scene.tweens.add({
      targets: freeIndicator,
      alpha: 0,
      scale: 1.5,
      duration: 600,
      onComplete: () => {
        if (unfreezeIndicator.active) {
          unfreezeIndicator.destroy();
        }
      }
    });
    
    // Add visual effect when player is freed from freeze
    const unfreezeIndicator = this.scene.add.rectangle(player.x, player.y - 40, 25, 25, 0x38bdf8);
    unfreezeIndicator.setOrigin(0.5);
    unfreezeIndicator.setAlpha(0.7);
    unfreezeIndicator.setDepth(1002); // Ensure it's on top
    
    this.scene.tweens.add({
      targets: unfreezeIndicator,
      alpha: 0,
      scale: 1.5,
      duration: 600,
      onComplete: () => {
        if (unfreezeIndicator.active) {
          unfreezeIndicator.destroy();
        }
      }
    });
  }
}
