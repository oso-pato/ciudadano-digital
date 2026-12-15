import Phaser from 'phaser';
import type { MinionKind } from '../types/game';
import type { Player } from './Player';

export class Minion extends Phaser.Physics.Arcade.Sprite {
  public hp: number;
  public readonly kind: MinionKind;

  private readonly patrolMinX: number;
  private readonly patrolMaxX: number;
  private readonly enemyShots: Phaser.Physics.Arcade.Group;
  private direction: 1 | -1 = 1;
  private attackCooldownMs = 1200;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    kind: MinionKind,
    patrolMinX: number,
    patrolMaxX: number,
    enemyShots: Phaser.Physics.Arcade.Group
  ) {
    let textureKey;
    switch (kind) {
      case 'inspector_maltratador':
        textureKey = 'minion_inspector';
        break;
      case 'archivador_hostil':
        textureKey = 'minion_archivador';
        break;
      case 'cajero_impaciente':
        textureKey = 'minion_cajero';
        break;
    }
    super(scene, x, y, textureKey);

    this.kind = kind;
    this.patrolMinX = patrolMinX;
    this.patrolMaxX = patrolMaxX;
    this.enemyShots = enemyShots;
    this.hp = kind === 'inspector_maltratador' ? 3 : kind === 'cajero_impaciente' ? 5 : 4;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.arcadeBody;
    body.setSize(26, 38);
    body.setOffset(3, 4);
    body.setCollideWorldBounds(true);
  }

  public get arcadeBody(): Phaser.Physics.Arcade.Body {
    return this.body as Phaser.Physics.Arcade.Body;
  }

  public takeDamage(amount = 1): boolean {
    this.hp -= amount;
    // Apply a more prominent visual effect for damage
    this.setTint(0xff4444);
    this.scene.time.delayedCall(120, () => {
      if (this.active) this.clearTint();
    });

    if (this.hp <= 0) {
      this.destroy();
      return true;
    }
    return false;
  }

  public updateMinion(deltaMs: number, player: Player): void {
    if (!this.active) return;

    this.attackCooldownMs = Math.max(0, this.attackCooldownMs - deltaMs);
    const distX = player.x - this.x;
    const absDist = Math.abs(distX);

    if (absDist < 340) {
      // Face player and shoot stamp periodically
      this.direction = distX >= 0 ? 1 : -1;
      this.setFlipX(this.direction < 0);

      const moveSpeed = this.kind === 'inspector_maltratador' ? 85 : 
                        this.kind === 'cajero_impaciente' ? 70 : 55;
      if (absDist > 120 && this.x > this.patrolMinX && this.x < this.patrolMaxX) {
        this.arcadeBody.setVelocityX(this.direction * moveSpeed);
      } else {
        this.arcadeBody.setVelocityX(0);
      }

      if (this.attackCooldownMs <= 0) {
        switch (this.kind) {
          case 'inspector_maltratador':
            this.fireStamp(player);
            this.attackCooldownMs = 1650;
            break;
          case 'cajero_impaciente':
            this.firePushWave(player);
            this.attackCooldownMs = 2200;
            break;
          default:
            this.fireStamp(player);
            this.attackCooldownMs = 1950;
        }
      }
      return;
    }

    // Standard patrol
    if (this.x <= this.patrolMinX) {
      this.direction = 1;
    } else if (this.x >= this.patrolMaxX) {
      this.direction = -1;
    }
    this.setFlipX(this.direction < 0);
    this.arcadeBody.setVelocityX(this.direction * 65);
  }

  private fireStamp(player: Player): void {
    const shot = this.enemyShots.create(
      this.x + this.direction * 16,
      this.y - 4,
      'enemy_stamp'
    ) as Phaser.Physics.Arcade.Sprite | undefined;
    if (!shot) return;

    const body = shot.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    const angle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
    const speed = 250;
    body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    shot.setData('kind', 'stamp');
    shot.setData('bornAt', this.scene.time.now);
  }

  private firePushWave(_player: Player): void {
    // Create a wave that pushes the player back
    const wave = this.enemyShots.create(
      this.x,
      this.y,
      'enemy_push_wave'
    ) as Phaser.Physics.Arcade.Sprite | undefined;
    if (!wave) return;

    const body = wave.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setSize(60, 60);
    body.setOffset(-30, -30);
    wave.setData('kind', 'push_wave');
    wave.setData('bornAt', this.scene.time.now);

    // Add a visual indicator for the push wave
    const indicator = this.scene.add.rectangle(wave.x, wave.y, 60, 60, 0xffa500);
    indicator.setOrigin(0.5);
    indicator.setAlpha(0.4);
    indicator.setDepth(100); // Ensure it's below the player
    this.scene.tweens.add({
      targets: indicator,
      alpha: 0,
      duration: 800,
      onComplete: () => {
        if (indicator.active) {
          indicator.destroy();
        }
      }
    });
  }
}
