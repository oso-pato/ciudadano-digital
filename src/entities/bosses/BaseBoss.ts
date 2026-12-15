import Phaser from 'phaser';
import type { BossDef } from '../../types/game';
import type { Player } from '../Player';

export abstract class BaseBoss extends Phaser.Physics.Arcade.Sprite {
  public hp: number;
  public readonly maxHp: number;
  public readonly bossDef: BossDef;
  public isBossActive = false;
  public isDefeated = false;

  protected readonly enemyShots: Phaser.Physics.Arcade.Group;
  private readonly onDefeated: () => void;

  constructor(
    scene: Phaser.Scene,
    def: BossDef,
    textureKey: string,
    enemyShots: Phaser.Physics.Arcade.Group,
    onDefeated: () => void
  ) {
    super(scene, def.spawnX, def.spawnY, textureKey);
    this.bossDef = def;
    this.hp = def.maxHp;
    this.maxHp = def.maxHp;
    this.enemyShots = enemyShots;
    this.onDefeated = onDefeated;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.arcadeBody;
    body.setCollideWorldBounds(true);
  }

  public get arcadeBody(): Phaser.Physics.Arcade.Body {
    return this.body as Phaser.Physics.Arcade.Body;
  }

  public activate(): void {
    this.isBossActive = true;
  }

  public takeDamage(amount = 1): boolean {
    if (!this.isBossActive || this.isDefeated) return false;

    this.hp = Math.max(0, this.hp - amount);
    this.setTint(0xffffff);
    this.scene.time.delayedCall(75, () => {
      if (this.active) this.clearTint();
    });

    if (this.hp <= 0) {
      this.isDefeated = true;
      this.isBossActive = false;
      this.cleanupExtras();
      this.onDefeated();
      this.destroy();
      return true;
    }
    return false;
  }

  protected cleanupExtras(): void {
    // Subclasses can override to destroy tentacles or telegraphs
  }

  public abstract updateBoss(deltaMs: number, player: Player): void;
}
