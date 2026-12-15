import Phaser from 'phaser';
import { SoundFX } from '../audio/SoundFX';
import { spawnBurst, spawnFloatingText } from '../effects/GameJuice';
import type { MinionKind } from '../types/game';
import type { Player } from './Player';

export class Minion extends Phaser.Physics.Arcade.Sprite {
  public hp: number;
  public readonly kind: MinionKind;

  private readonly patrolMinX: number;
  private readonly patrolMaxX: number;
  private readonly enemyShots: Phaser.Physics.Arcade.Group;
  private direction: 1 | -1 = 1;
  private attackCooldownMs = 1100;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    kind: MinionKind,
    patrolMinX: number,
    patrolMaxX: number,
    enemyShots: Phaser.Physics.Arcade.Group
  ) {
    const textureKey =
      kind === 'inspector_maltratador'
        ? 'minion_inspector'
        : kind === 'cajero_impaciente'
          ? 'minion_cajero'
          : 'minion_archivador';

    super(scene, x, y, textureKey);

    this.kind = kind;
    this.patrolMinX = patrolMinX;
    this.patrolMaxX = patrolMaxX;
    this.enemyShots = enemyShots;
    this.hp = kind === 'inspector_maltratador' ? 3 : kind === 'cajero_impaciente' ? 4 : 4;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(18);

    const body = this.arcadeBody;
    body.setSize(26, 38);
    body.setOffset(3, 4);
    body.setCollideWorldBounds(true);
  }

  public get arcadeBody(): Phaser.Physics.Arcade.Body {
    return this.body as Phaser.Physics.Arcade.Body;
  }

  public takeDamage(amount = 1): boolean {
    if (!this.active) return false;
    this.hp -= amount;
    this.setTint(0xff6b6b);
    spawnBurst(this.scene, this.x, this.y, 0xffa657, 6, 95, 4);
    SoundFX.getInstance().playImpact();

    this.scene.time.delayedCall(100, () => {
      if (this.active) this.clearTint();
    });

    if (this.hp <= 0) {
      spawnBurst(this.scene, this.x, this.y, 0x00f5d4, 14, 160, 6);
      spawnFloatingText(this.scene, this.x, this.y - 24, '¡TRÁMITE OK!', '#00f5d4');
      this.scene.cameras.main.shake(70, 0.004);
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

    if (absDist < 360) {
      this.direction = distX >= 0 ? 1 : -1;
      this.setFlipX(this.direction < 0);

      const moveSpeed =
        this.kind === 'inspector_maltratador'
          ? 85
          : this.kind === 'cajero_impaciente'
            ? 70
            : 55;

      if (absDist > 125 && this.x > this.patrolMinX && this.x < this.patrolMaxX) {
        this.arcadeBody.setVelocityX(this.direction * moveSpeed);
      } else {
        this.arcadeBody.setVelocityX(0);
      }

      if (this.attackCooldownMs <= 0) {
        if (this.kind === 'cajero_impaciente') {
          this.firePushWave();
          this.attackCooldownMs = 2100;
        } else {
          this.fireStamp(player);
          this.attackCooldownMs = this.kind === 'inspector_maltratador' ? 1600 : 1900;
        }
      }
      return;
    }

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
    const speed = 260;
    body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    shot.setDepth(22);
    shot.setData('kind', 'stamp');
    shot.setData('bornAt', this.scene.time.now);
  }

  private firePushWave(): void {
    const wave = this.enemyShots.create(
      this.x + this.direction * 20,
      this.y - 2,
      'enemy_push_wave'
    ) as Phaser.Physics.Arcade.Sprite | undefined;
    if (!wave) return;

    const body = wave.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setVelocityX(this.direction * 310);
    wave.setFlipX(this.direction < 0);
    wave.setDepth(22);
    wave.setData('kind', 'push_wave');
    wave.setData('pushDir', this.direction);
    wave.setData('bornAt', this.scene.time.now);

    SoundFX.getInstance().playPushWave();
    spawnFloatingText(this.scene, this.x, this.y - 28, 'VUELVA MAÑANA!', '#ffa657', '11px');
  }
}
