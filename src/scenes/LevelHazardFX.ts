import Phaser from 'phaser';
import type { HazardDef, PlatformDef } from '../types/game';
import { spawnBurst } from '../effects/GameJuice';

/** Deterministic danger accents for hazards and expiring platforms. */
export class LevelHazardFX {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private elapsedMs = 0;
  private sparkMs = 0;
  private bubbleMs = 0;
  private destroyed = false;
  private readonly onShutdown: () => void;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly hazards: HazardDef[],
    private readonly platforms: PlatformDef[]
  ) {
    this.graphics = scene.add.graphics().setDepth(13);
    this.onShutdown = (): void => this.destroy();
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown);
  }

  public update(deltaMs: number): void {
    if (this.destroyed) return;
    this.elapsedMs += deltaMs;
    this.sparkMs -= deltaMs;
    this.bubbleMs -= deltaMs;
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsedMs * 0.007);
    const scroll = (this.elapsedMs * 0.045) % 18;
    this.graphics.clear();

    for (const hazard of this.hazards) {
      const left = hazard.x - hazard.width / 2;
      const top = hazard.y - hazard.height / 2;
      if (hazard.kind === 'fine_spikes') {
        this.drawSpikes(hazard, left, top, pulse);
      } else if (hazard.kind === 'ink_puddle') {
        this.drawInk(hazard, left, top, pulse);
      } else {
        this.drawSlow(hazard, left, top, pulse, scroll);
      }
    }

    for (const platform of this.platforms) {
      if (!platform.temporary) continue;
      const alpha = 0.35 + pulse * 0.45;
      this.graphics.lineStyle(2, 0xffd33d, alpha);
      this.graphics.strokeRoundedRect(
        platform.x - platform.width / 2 - 2,
        platform.y - platform.height / 2 - 3,
        platform.width + 4,
        platform.height + 6,
        4
      );
      this.graphics.fillStyle(0xf85149, 0.08 + pulse * 0.08);
      this.graphics.fillRect(
        platform.x - platform.width / 2,
        platform.y - platform.height / 2,
        platform.width,
        3
      );
    }

    if (this.sparkMs <= 0) {
      this.sparkMs = 720;
      for (const hazard of this.hazards) {
        if (hazard.kind !== 'fine_spikes') continue;
        spawnBurst(this.scene, hazard.x, hazard.y - hazard.height / 2 - 2, 0xff7b72, 3, 90, 2.4);
      }
    }

    if (this.bubbleMs <= 0) {
      this.bubbleMs = 1100;
      for (const hazard of this.hazards) {
        if (hazard.kind !== 'ink_puddle') continue;
        const ox = (Math.sin(hazard.x * 0.03 + this.elapsedMs * 0.002) * 0.35 + 0.5) * hazard.width;
        spawnBurst(
          this.scene,
          hazard.x - hazard.width / 2 + ox,
          hazard.y - 4,
          0xd2a8ff,
          2,
          40,
          1.6
        );
      }
    }
  }

  private drawSpikes(hazard: HazardDef, left: number, top: number, pulse: number): void {
    this.graphics.lineStyle(3.5, 0xffd0cc, 0.55 + pulse * 0.45);
    this.graphics.strokeRoundedRect(left - 5, top - 6, hazard.width + 10, hazard.height + 10, 4);
    this.graphics.fillStyle(0xff5b55, 0.12 + pulse * 0.14);
    this.graphics.fillRect(left, top, hazard.width, hazard.height);
    const tipY = top - 3 - pulse * 4;
    for (let x = left + 6; x < left + hazard.width - 4; x += 12) {
      this.graphics.fillStyle(0xffe566, 0.7 + pulse * 0.3);
      this.graphics.fillTriangle(x - 4, tipY + 7, x, tipY, x + 4, tipY + 7);
    }
  }

  private drawInk(hazard: HazardDef, left: number, top: number, pulse: number): void {
    this.graphics.lineStyle(3.5, 0xf5d0fe, 0.6 + pulse * 0.4);
    this.graphics.strokeRoundedRect(left - 4, top - 4, hazard.width + 8, hazard.height + 8, 6);
    this.graphics.fillStyle(0x6d28d9, 0.14 + pulse * 0.12);
    this.graphics.fillRoundedRect(left, top, hazard.width, hazard.height, 4);
    const bob = Math.sin(this.elapsedMs * 0.01) * 2;
    this.graphics.fillStyle(0xf5e9ff, 0.55 + pulse * 0.4);
    this.graphics.fillCircle(hazard.x - hazard.width * 0.22, hazard.y + bob - 1, 2.8);
    this.graphics.fillCircle(hazard.x + hazard.width * 0.28, hazard.y - bob, 2.1);
  }

  private drawSlow(
    hazard: HazardDef,
    left: number,
    top: number,
    pulse: number,
    scroll: number
  ): void {
    this.graphics.lineStyle(3.5, 0xfff3b0, 0.6 + pulse * 0.4);
    this.graphics.strokeRoundedRect(left - 4, top - 4, hazard.width + 8, hazard.height + 8, 4);
    this.graphics.fillStyle(0xf2cc60, 0.12 + pulse * 0.1);
    this.graphics.fillRect(left, top, hazard.width, hazard.height);
    for (let x = left - 18 + scroll; x < left + hazard.width + 4; x += 18) {
      this.graphics.fillStyle(0x0d1117, 0.5);
      this.graphics.fillTriangle(x, top + hazard.height, x + 9, top, x + 18, top + hazard.height);
    }
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.scene.events.off(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown);
    if (this.graphics.active) this.graphics.destroy();
  }
}
