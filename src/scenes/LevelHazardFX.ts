import Phaser from 'phaser';
import type { HazardDef, PlatformDef } from '../types/game';
import { spawnBurst } from '../effects/GameJuice';

/** Deterministic danger accents for hazards and expiring platforms. */
export class LevelHazardFX {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private elapsedMs = 0;
  private sparkMs = 0;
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
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsedMs * 0.006);
    this.graphics.clear();

    for (const hazard of this.hazards) {
      const spikes = hazard.kind === 'fine_spikes';
      const color = spikes ? 0xff5b55 : hazard.kind === 'ink_puddle' ? 0xc084fc : 0xf2cc60;
      this.graphics.lineStyle(spikes ? 2 : 1, color, 0.32 + pulse * 0.48);
      this.graphics.strokeRoundedRect(
        hazard.x - hazard.width / 2 - 3,
        hazard.y - hazard.height / 2 - 3,
        hazard.width + 6,
        hazard.height + 6,
        5
      );
      const fillColor = spikes ? 0xff5b55 : hazard.kind === 'ink_puddle' ? 0x9333ea : 0xd29922;
      this.graphics
        .fillStyle(fillColor, 0.06 + pulse * 0.07)
        .fillRect(
          hazard.x - hazard.width / 2,
          hazard.y - hazard.height / 2,
          hazard.width,
          hazard.height
        );
    }

    for (const platform of this.platforms) {
      if (!platform.temporary) continue;
      this.graphics.lineStyle(1, 0xffd33d, 0.28 + pulse * 0.42);
      this.graphics.strokeRect(
        platform.x - platform.width / 2,
        platform.y - platform.height / 2 - 2,
        platform.width,
        platform.height + 4
      );
    }

    if (this.sparkMs <= 0) {
      this.sparkMs = 900;
      for (const hazard of this.hazards) {
        if (hazard.kind !== 'fine_spikes') continue;
        spawnBurst(this.scene, hazard.x, hazard.y - hazard.height / 2, 0xff7b72, 2, 75, 2);
      }
    }
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.scene.events.off(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown);
    if (this.graphics.active) this.graphics.destroy();
  }
}
