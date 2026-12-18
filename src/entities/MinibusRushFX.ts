import type Phaser from 'phaser';
import type { MinibusRun } from './MinibusRun';
import type { MinibusLevelConfig } from '../types/minibus';

/** Una sola capa reutilizable, sin temporizadores ni partículas persistentes. */
export class MinibusRushFX {
  private readonly layer: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, private readonly config: MinibusLevelConfig) {
    this.layer = scene.add.graphics().setDepth(24);
  }

  sync(run: MinibusRun) {
    const g = this.layer.clear();
    if (run.status !== 'playing') return;
    const time = run.traffic.clock;
    if (run.turboActive || run.sector === this.config.sectors.at(-1)) {
      for (let i = 0; i < 18; i++) {
        const x = i % 2 ? 850 - (i * 31 % 88) : 110 + (i * 31 % 88);
        const y = run.y - 440 + (time * (run.turboActive ? 1 : 0.6) + i * 113) % 720;
        const length = (run.turboActive ? 58 : 28) + i % 4 * 7;
        g.fillStyle(run.turboActive ? 0x74fff2 : 0xffc375, 0.66).fillRect(x, Math.round(y), 2, length);
        g.fillStyle(0xfff6db, 0.8).fillRect(x, Math.round(y) + length, 2, 6);
      }
    }
    const steer = Math.sign(this.config.lanes[run.laneIndex] - run.x);
    for (let i = 0; i < 7; i++) {
      const age = (time / 340 + i / 7) % 1;
      const x = run.x + (i % 2 ? 16 : -16) - steer * age * 62;
      const dust = run.hazards.surface && run.hazards.surface !== 'oil';
      const tint = dust ? (i % 2 ? 0xd49b6b : 0xf3dba5) : run.turboActive ? 0x53ffe1 : 0xc2cdda;
      const size = 4 + Math.floor(age * 4) * 2;
      const drift = dust ? (i % 2 ? 1 : -1) * age * 34 : 0;
      g.fillStyle(tint, (1 - age) * (dust || steer ? 0.9 : 0.46));
      g.fillRect(Math.round(x + drift), Math.round(run.y + 41 + age * (run.turboActive ? 90 : 43)), size, size);
    }

    const patrol = run.siren;
    if (!patrol || patrol.secondLane === undefined) return;
    for (const lane of [patrol.lane, patrol.secondLane]) {
      const x = this.config.lanes[lane];
      const color = Math.floor(time / 130 + lane) % 2 ? 0xff354d : 0x37bcff;
      g.fillStyle(color, 0.3).fillCircle(x, patrol.y, 44);
      g.fillStyle(color).fillRoundedRect(x - 22, patrol.y - 9, 44, 9, 3);
      for (let i = 0; i < 10; i++) {
        const angle = Math.PI * i / 5;
        const radius = 36 + (time / 6 + i * 7) % 36;
        g.fillCircle(x + radius * Math.cos(angle), patrol.y + radius * Math.sin(angle), 3);
      }
    }
  }

  destroy() {
    this.layer.destroy();
  }
}
