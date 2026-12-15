import Phaser from 'phaser';
import type { BossDef } from '../../types/game';
import type { Player } from '../Player';
import { BaseBoss } from './BaseBoss';

type SealState = 'idle' | 'telegraph_slam' | 'slamming' | 'sweep_floor' | 'retracting';

export class RegistrySealBoss extends BaseBoss {
  private sealState: SealState = 'idle';
  private stateTimerMs = 1100;
  private nextAttackIsSweep = false;

  private targetX = 0;
  private readonly floorY = 474;

  private readonly sealHead: Phaser.Physics.Arcade.Image;
  private readonly segments: Phaser.GameObjects.Image[] = [];
  private readonly telegraphRect: Phaser.GameObjects.Rectangle;

  constructor(
    scene: Phaser.Scene,
    def: BossDef,
    enemyShots: Phaser.Physics.Arcade.Group,
    onDefeated: () => void
  ) {
    super(scene, def, 'boss_registry', enemyShots, onDefeated);

    const body = this.arcadeBody;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.setSize(60, 76);
    body.setOffset(8, 6);

    // Tentacle segments connecting boss body to the giant stamp head
    for (let i = 0; i < 8; i += 1) {
      const seg = scene.add.image(this.x, this.y, 'tentacle_segment').setDepth(4);
      seg.setVisible(false);
      this.segments.push(seg);
    }

    this.sealHead = scene.physics.add
      .image(this.x, this.y, 'tentacle_seal')
      .setDepth(5)
      .setVisible(false);
    const sealBody = this.sealHead.body as Phaser.Physics.Arcade.Body;
    sealBody.setAllowGravity(false);
    sealBody.setImmovable(true);
    sealBody.enable = false;

    this.telegraphRect = scene.add
      .rectangle(this.x, this.floorY + 8, 70, 22, 0xf85149, 0.35)
      .setDepth(3)
      .setVisible(false);
  }

  public getSealHitbox(): Phaser.Physics.Arcade.Image {
    return this.sealHead;
  }

  protected override cleanupExtras(): void {
    this.telegraphRect.destroy();
    this.sealHead.destroy();
    for (const seg of this.segments) {
      seg.destroy();
    }
  }

  public updateBoss(deltaMs: number, player: Player): void {
    if (!this.isBossActive || this.isDefeated) return;

    this.stateTimerMs -= deltaMs;
    const sealBody = this.sealHead.body as Phaser.Physics.Arcade.Body;

    switch (this.sealState) {
      case 'idle': {
        this.hideTentacle();
        if (this.stateTimerMs <= 0) {
          if (this.nextAttackIsSweep) {
            this.sealState = 'sweep_floor';
            this.stateTimerMs = 1500;
            this.showTentacle(this.x - 40, this.floorY);
          } else {
            this.targetX = Phaser.Math.Clamp(
              player.x,
              this.bossDef.arenaLeftX + 60,
              this.bossDef.arenaRightX - 150
            );
            this.sealState = 'telegraph_slam';
            this.stateTimerMs = 650;
            this.telegraphRect.setPosition(this.targetX, this.floorY + 6).setVisible(true);
            this.showTentacle(this.targetX, 170);
          }
          this.nextAttackIsSweep = !this.nextAttackIsSweep;
        }
        break;
      }

      case 'telegraph_slam': {
        this.telegraphRect.setAlpha(0.25 + 0.35 * Math.abs(Math.sin(this.scene.time.now * 0.02)));
        this.syncTentacleChain();
        if (this.stateTimerMs <= 0) {
          this.telegraphRect.setVisible(false);
          this.sealState = 'slamming';
          this.stateTimerMs = 500;
          sealBody.enable = true;
          sealBody.setVelocity(0, 920);
        }
        break;
      }

      case 'slamming': {
        if (this.sealHead.y >= this.floorY) {
          this.sealHead.y = this.floorY;
          sealBody.setVelocity(0, 0);
        }
        this.syncTentacleChain();
        if (this.stateTimerMs <= 0) {
          this.sealState = 'retracting';
          this.stateTimerMs = 450;
        }
        break;
      }

      case 'sweep_floor': {
        sealBody.enable = true;
        const progress = 1 - Math.max(0, this.stateTimerMs) / 1500;
        const sweepStart = this.x - 40;
        const sweepEnd = this.bossDef.arenaLeftX + 60;
        const pingPong = progress < 0.5 ? progress * 2 : (1 - progress) * 2;
        this.sealHead.setPosition(
          Phaser.Math.Linear(sweepStart, sweepEnd, pingPong),
          this.floorY
        );
        this.syncTentacleChain();

        if (this.stateTimerMs <= 0) {
          this.sealState = 'retracting';
          this.stateTimerMs = 350;
        }
        break;
      }

      case 'retracting': {
        sealBody.enable = false;
        this.sealHead.x = Phaser.Math.Linear(this.sealHead.x, this.x, 0.2);
        this.sealHead.y = Phaser.Math.Linear(this.sealHead.y, this.y, 0.2);
        this.syncTentacleChain();

        if (this.stateTimerMs <= 0) {
          this.sealState = 'idle';
          this.stateTimerMs = 900;
        }
        break;
      }
    }
  }

  private showTentacle(headX: number, headY: number): void {
    this.sealHead.setPosition(headX, headY).setVisible(true);
    for (const seg of this.segments) {
      seg.setVisible(true);
    }
    this.syncTentacleChain();
  }

  private hideTentacle(): void {
    this.sealHead.setVisible(false);
    const sealBody = this.sealHead.body as Phaser.Physics.Arcade.Body;
    sealBody.enable = false;
    sealBody.setVelocity(0, 0);
    for (const seg of this.segments) {
      seg.setVisible(false);
    }
  }

  private syncTentacleChain(): void {
    const startX = this.x - 16;
    const startY = this.y - 10;
    const endX = this.sealHead.x;
    const endY = this.sealHead.y - 12;

    const count = this.segments.length;
    for (let i = 0; i < count; i += 1) {
      const t = (i + 1) / (count + 1);
      const curveOffset = Math.sin(t * Math.PI) * -28;
      this.segments[i].setPosition(
        Phaser.Math.Linear(startX, endX, t),
        Phaser.Math.Linear(startY, endY, t) + curveOffset
      );
    }
  }
}
