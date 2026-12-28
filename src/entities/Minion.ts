import Phaser from 'phaser';
import { SoundFX } from '../audio/SoundFX';
import { spawnBurst, spawnFloatingText } from '../effects/GameJuice';
import type { MinionKind } from '../types/game';
import type { Player } from './Player';
import { attackScale, patrolScale, resolveActors, type ActorMap } from '../data/levelDefs/actors';
import { restoreBaseTint } from '../scenes/LevelPresentation';

export interface MinionHitResult {
  killed: boolean;
  blocked: boolean;
}

export class Minion extends Phaser.Physics.Arcade.Sprite {
  public hp: number;
  public readonly kind: MinionKind;

  private readonly patrolMinX: number;
  private readonly patrolMaxX: number;
  private readonly enemyShots: Phaser.Physics.Arcade.Group;
  private readonly walkKey: string;
  private direction: 1 | -1;
  private attackCooldownMs = 1100;
  private exposedTimerMs = 0;
  private turnDelayMs = 0;
  private blockTextCooldownMs = 0;
  private hitFlashTimerMs = 0;
  private readonly patrolSpeed: number;
  private readonly chaseScale: number;
  private readonly attackScale: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    kind: MinionKind,
    patrolMinX: number,
    patrolMaxX: number,
    enemyShots: Phaser.Physics.Arcade.Group,
    actors?: ActorMap
  ) {
    const textureKey =
      kind === 'inspector_maltratador'
        ? 'minion_inspector'
        : kind === 'cajero_impaciente'
          ? 'minion_cajero'
          : kind === 'tramoyista_escudo'
            ? 'minion_tramoyista'
            : 'minion_archivador';

    const animated = scene.textures.exists('funcionarios') && scene.textures.get('funcionarios').has(textureKey + '3');
    super(scene, x, y, animated ? 'funcionarios' : textureKey, animated ? textureKey + '1' : undefined);
    if (animated && !scene.anims.exists(textureKey)) {
      scene.anims.create({
        key: textureKey, repeat: -1, frameRate: 9,
        frames: [0, 1, 2, 3].map(n => ({ key: 'funcionarios', frame: textureKey + n }))
      });
    }
    this.walkKey = animated ? textureKey : '';

    this.kind = kind;
    this.patrolMinX = patrolMinX;
    this.patrolMaxX = patrolMaxX;
    this.enemyShots = enemyShots;
    this.direction = kind === 'tramoyista_escudo' ? -1 : 1;
    this.hp = kind === 'inspector_maltratador' || kind === 'tramoyista_escudo' ? 3 : 4;
    const stats = resolveActors(actors);
    this.chaseScale = patrolScale(stats);
    this.attackScale = attackScale(stats);
    this.attackCooldownMs = Math.round(1100 * this.attackScale);
    this.patrolSpeed = Math.round((kind === 'tramoyista_escudo' ? 55 : 65) * this.chaseScale);

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(18);
    this.setFlipX(this.direction < 0);

    const body = this.arcadeBody;
    const hitW = kind === 'tramoyista_escudo' ? 30 : 26;
    body.setSize(hitW, 38);
    body.setOffset(Math.round((this.width - hitW) / 2), Math.max(0, this.height - 38));
    body.setCollideWorldBounds(true);
  }

  public get arcadeBody(): Phaser.Physics.Arcade.Body {
    return this.body as Phaser.Physics.Arcade.Body;
  }

  public get isExposed(): boolean {
    return this.exposedTimerMs > 0;
  }

  public exposeFromDash(durationMs = 2200): void {
    if (!this.active || this.kind !== 'tramoyista_escudo') return;
    const freshlyExposed = this.exposedTimerMs < durationMs - 300;
    this.exposedTimerMs = Math.max(this.exposedTimerMs, durationMs);
    this.turnDelayMs = 0;
    if (freshlyExposed) {
      SoundFX.getInstance().playShieldBreak();
      spawnBurst(this.scene, this.x, this.y, 0x00f5d4, 10, 130, 5);
      spawnFloatingText(this.scene, this.x, this.y - 28, '¡ESCUDO ABIERTO!', '#00f5d4', '11px');
    }
  }

  public takeDamage(amount = 1, shotVx?: number): MinionHitResult {
    if (!this.active) return { killed: false, blocked: false };

    if (
      this.kind === 'tramoyista_escudo' &&
      this.exposedTimerMs <= 0 &&
      shotVx !== undefined &&
      shotVx !== 0 &&
      Math.sign(shotVx) === -this.direction
    ) {
      SoundFX.getInstance().playShieldBlock();
      spawnBurst(this.scene, this.x + this.direction * 16, this.y, 0x79c0ff, 6, 95, 4);
      if (this.blockTextCooldownMs <= 0) {
        this.blockTextCooldownMs = 450;
        spawnFloatingText(this.scene, this.x, this.y - 28, '¡ESCUDO!', '#79c0ff', '11px');
      }
      return { killed: false, blocked: true };
    }

    this.hp -= amount;
    this.hitFlashTimerMs = 110;
    this.setTint(0xff6b6b);
    spawnBurst(this.scene, this.x, this.y, 0xffa657, 6, 95, 4);
    SoundFX.getInstance().playImpact();

    if (this.hp <= 0) {
      spawnBurst(this.scene, this.x, this.y, 0x00f5d4, 14, 160, 6);
      spawnFloatingText(this.scene, this.x, this.y - 24, '¡TRÁMITE OK!', '#00f5d4');
      this.scene.cameras.main.shake(70, 0.004);
      this.destroy();
      return { killed: true, blocked: false };
    }
    return { killed: false, blocked: false };
  }

  public updateMinion(deltaMs: number, player: Player): void {
    if (!this.active) return;

    if (this.getData('presentationKey')) {
      if (this.anims.isPlaying) this.anims.stop();
    } else if (this.walkKey) {
      if (Math.abs(this.arcadeBody.velocity.x) > 1) this.play(this.walkKey, true);
      else if (this.anims.isPlaying) this.stop().setFrame(this.walkKey + '1');
    }
    this.attackCooldownMs = Math.max(0, this.attackCooldownMs - deltaMs);
    this.exposedTimerMs = Math.max(0, this.exposedTimerMs - deltaMs);
    this.blockTextCooldownMs = Math.max(0, this.blockTextCooldownMs - deltaMs);
    this.hitFlashTimerMs = Math.max(0, this.hitFlashTimerMs - deltaMs);

    if (this.hitFlashTimerMs > 0) {
      this.setTint(0xff6b6b);
    } else if (this.exposedTimerMs > 0) {
      this.setTint(Math.floor(this.scene.time.now / 90) % 2 === 0 ? 0x00f5d4 : 0xffd33d);
    } else {
      restoreBaseTint(this);
    }

    if (this.kind === 'tramoyista_escudo') {
      this.updateShieldTramoyista(deltaMs, player);
      return;
    }

    const distX = player.x - this.x;
    const absDist = Math.abs(distX);

    if (absDist < 360) {
      this.direction = distX >= 0 ? 1 : -1;
      this.setFlipX(this.direction < 0);

      const moveSpeed = Math.round((
        this.kind === 'inspector_maltratador'
          ? 85
          : this.kind === 'cajero_impaciente'
            ? 70
            : 55
      ) * this.chaseScale);

      if (absDist > 125 && this.x > this.patrolMinX && this.x < this.patrolMaxX) {
        this.arcadeBody.setVelocityX(this.direction * moveSpeed);
      } else {
        this.arcadeBody.setVelocityX(0);
      }

      if (this.attackCooldownMs <= 0) {
        if (this.kind === 'cajero_impaciente') {
          this.firePushWave();
          this.attackCooldownMs = Math.round(2100 * this.attackScale);
        } else {
          this.fireStamp(player);
          this.attackCooldownMs = Math.round((this.kind === 'inspector_maltratador' ? 1600 : 1900) * this.attackScale);
        }
      }
      return;
    }

    this.patrol(this.patrolSpeed);
  }

  private updateShieldTramoyista(deltaMs: number, player: Player): void {
    if (this.exposedTimerMs > 0) {
      this.arcadeBody.setVelocityX(0);
      return;
    }

    const distX = player.x - this.x;
    const absDist = Math.abs(distX);

    if (absDist < 360) {
      const desiredDir: 1 | -1 = distX >= 0 ? 1 : -1;
      if (desiredDir !== this.direction) {
        if (this.turnDelayMs <= 0) {
          this.turnDelayMs = 650;
        } else {
          this.turnDelayMs -= deltaMs;
          if (this.turnDelayMs <= 0) {
            this.direction = desiredDir;
            this.setFlipX(this.direction < 0);
          }
        }
        this.arcadeBody.setVelocityX(0);
        return;
      }

      this.turnDelayMs = 0;
      this.setFlipX(this.direction < 0);
      const canAdvance =
        absDist > 75 &&
        ((this.direction > 0 && this.x < this.patrolMaxX) ||
          (this.direction < 0 && this.x > this.patrolMinX));
      this.arcadeBody.setVelocityX(canAdvance ? this.direction * Math.round(62 * this.chaseScale) : 0);

      if (this.attackCooldownMs <= 0) {
        this.fireStamp(player);
        this.attackCooldownMs = Math.round(2200 * this.attackScale);
      }
      return;
    }

    this.turnDelayMs = 0;
    this.patrol(this.patrolSpeed);
  }

  private patrol(speed: number): void {
    if (this.x <= this.patrolMinX) {
      this.direction = 1;
    } else if (this.x >= this.patrolMaxX) {
      this.direction = -1;
    }
    this.setFlipX(this.direction < 0);
    this.arcadeBody.setVelocityX(this.direction * speed);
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
    this.scene.data.set('enemyShotsFired', Number(this.scene.data.get('enemyShotsFired') ?? 0) + 1);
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
    this.scene.data.set('enemyShotsFired', Number(this.scene.data.get('enemyShotsFired') ?? 0) + 1);

    SoundFX.getInstance().playPushWave();
    spawnFloatingText(this.scene, this.x, this.y - 28, 'VUELVA MAÑANA!', '#ffa657', '11px');
  }
}
