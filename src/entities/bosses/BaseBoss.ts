import Phaser from 'phaser';
import type { BossDef } from '../../types/game';
import type { Player } from '../Player';
import { restoreBaseTint } from '../../scenes/LevelPresentation';

export abstract class BaseBoss extends Phaser.Physics.Arcade.Sprite {
  public hp: number;
  public readonly maxHp: number;
  public readonly bossDef: BossDef;
  public isBossActive = false;
  public isDefeated = false;

  protected readonly enemyShots: Phaser.Physics.Arcade.Group;
  private readonly poseKey: string;
  private readonly onDefeated: () => void;

  constructor(
    scene: Phaser.Scene,
    def: BossDef,
    textureKey: string,
    enemyShots: Phaser.Physics.Arcade.Group,
    onDefeated: () => void
  ) {
    const animated = scene.textures.exists('jefes') && scene.textures.get('jefes').has(textureKey + '3');
    super(scene, def.spawnX, def.spawnY, animated ? 'jefes' : textureKey, animated ? textureKey + '0' : undefined);
    this.poseKey = animated ? textureKey : '';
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

  protected pose(state: 'idle' | 'ready' | 'attack'): void {
    if (!this.poseKey || this.getData('presentationKey')) return;
    const idle = Math.floor(this.scene.time.now / 580) % 2;
    const frame = this.poseKey + (state === 'ready' ? 2 : state === 'attack' ? 3 : idle);
    if (frame !== this.frame.name) this.setFrame(frame);
  }

  public activate(): void {
    this.isBossActive = true;
  }

  public takeDamage(amount = 1): boolean {
    if (!this.isBossActive || this.isDefeated) return false;

    this.hp = Math.max(0, this.hp - amount);
    this.setTint(0xffffff);
    this.scene.time.delayedCall(75, () => {
      if (this.active) restoreBaseTint(this);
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
