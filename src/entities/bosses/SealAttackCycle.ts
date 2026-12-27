import Phaser from 'phaser';
import type { BossDef } from '../../types/game';
import { SealSlamFX } from './SealSlamFX';
import { SealTentacleFX } from './SealTentacleFX';

export type SealState = 'idle' | 'telegraph_slam' | 'slamming' | 'telegraph_sweep' | 'sweep_floor' | 'retracting';

interface SealAttackHost {
  x: number;
  y: number;
  bossDef: BossDef;
  noteImpact: () => void;
  phaseTwo: boolean;
}

/** Ciclo de ataques del Sello: sello telegrafiado, barrido avisado y retracción por delta. */
export class SealAttackCycle {
  public state: SealState = 'idle';
  private stateTimerMs = 1100;
  private nextAttackIsSweep = false;
  private slamImpacted = false;
  private targetX = 0;
  private readonly floorY = 474;
  private readonly floorSurfaceY = 492;

  constructor(
    private readonly tentacleFx: SealTentacleFX,
    private readonly slamFx: SealSlamFX,
    private readonly telegraphMs: number,
    private readonly sweepTelegraphMs: number
  ) {}

  public isTelegraphingSlam(): boolean {
    return this.state === 'telegraph_slam';
  }

  public isTelegraphingSweep(): boolean {
    return this.state === 'telegraph_sweep';
  }

  public update(deltaMs: number, playerX: number, host: SealAttackHost, now: number): void {
    this.stateTimerMs -= deltaMs;
    const sealBody = this.tentacleFx.head.body as Phaser.Physics.Arcade.Body;

    switch (this.state) {
      case 'idle': {
        this.tentacleFx.hide();
        if (this.stateTimerMs <= 0) {
          if (this.nextAttackIsSweep) this.beginSweepTelegraph(host);
          else this.beginSlamTelegraph(playerX, host);
          this.nextAttackIsSweep = !this.nextAttackIsSweep;
        }
        break;
      }
      case 'telegraph_slam': {
        const progress = Phaser.Math.Clamp(1 - this.stateTimerMs / this.telegraphMs, 0, 1);
        const pulse = this.slamFx.updateTelegraph(progress);
        const jitterX = (pulse - 0.5) * 6 * progress;
        this.tentacleFx.head.setPosition(this.targetX + jitterX, 168 - progress * 10);
        this.tentacleFx.sync(host.x, host.y);
        if (this.stateTimerMs <= 0) {
          this.slamFx.hideTelegraph();
          this.state = 'slamming';
          this.slamImpacted = false;
          this.stateTimerMs = 520;
          this.tentacleFx.head.setX(this.targetX);
          sealBody.enable = true;
          sealBody.setVelocity(0, 980);
        }
        break;
      }
      case 'slamming': {
        if (this.tentacleFx.head.y >= this.floorY) {
          this.tentacleFx.head.y = this.floorY;
          sealBody.setVelocity(0, 0);
          if (!this.slamImpacted) {
            this.slamImpacted = true;
            host.noteImpact();
            this.slamFx.triggerImpact(this.tentacleFx.head.x, this.floorY - 34, host.phaseTwo);
          }
        }
        this.tentacleFx.sync(host.x, host.y);
        if (this.stateTimerMs <= 0) {
          this.state = 'retracting';
          this.stateTimerMs = 450;
        }
        break;
      }
      case 'telegraph_sweep': {
        const progress = Phaser.Math.Clamp(1 - this.stateTimerMs / this.sweepTelegraphMs, 0, 1);
        this.tentacleFx.updateSweepTelegraph(progress, now);
        this.tentacleFx.head.setPosition(host.x - 40, this.floorY - 8 - progress * 6);
        this.tentacleFx.sync(host.x, host.y);
        if (this.stateTimerMs <= 0) {
          this.tentacleFx.hideSweepTelegraph();
          this.state = 'sweep_floor';
          this.stateTimerMs = 1500;
          sealBody.enable = true;
        }
        break;
      }
      case 'sweep_floor': {
        sealBody.enable = true;
        const progress = 1 - Math.max(0, this.stateTimerMs) / 1500;
        const sweepStart = host.x - 40;
        const sweepEnd = host.bossDef.arenaLeftX + 60;
        const pingPong = progress < 0.5 ? progress * 2 : (1 - progress) * 2;
        this.tentacleFx.head.setPosition(Phaser.Math.Linear(sweepStart, sweepEnd, pingPong), this.floorY);
        this.tentacleFx.sync(host.x, host.y);
        if (this.stateTimerMs <= 0) {
          this.state = 'retracting';
          this.stateTimerMs = 350;
        }
        break;
      }
      case 'retracting': {
        sealBody.enable = false;
        this.tentacleFx.retractToward(host.x, host.y, deltaMs);
        this.tentacleFx.sync(host.x, host.y);
        if (this.stateTimerMs <= 0) {
          this.state = 'idle';
          this.stateTimerMs = 900;
        }
        break;
      }
    }
    if (this.state !== 'idle') this.tentacleFx.sync(host.x, host.y);
  }

  private beginSlamTelegraph(playerX: number, host: SealAttackHost): void {
    this.targetX = Phaser.Math.Clamp(
      playerX,
      host.bossDef.arenaLeftX + 70,
      host.bossDef.arenaRightX - 150
    );
    this.state = 'telegraph_slam';
    this.stateTimerMs = this.telegraphMs;
    this.slamFx.showTelegraph(this.targetX);
    this.tentacleFx.show(this.targetX, 168, host.x, host.y);
  }

  private beginSweepTelegraph(host: SealAttackHost): void {
    this.state = 'telegraph_sweep';
    this.stateTimerMs = this.sweepTelegraphMs;
    const sweepEnd = host.bossDef.arenaLeftX + 60;
    this.tentacleFx.show(host.x - 40, this.floorY - 8, host.x, host.y);
    this.tentacleFx.showSweepTelegraph(host.x - 40, sweepEnd, this.floorSurfaceY - 8);
  }
}
