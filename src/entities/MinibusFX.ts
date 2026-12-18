import Phaser from 'phaser';
import { SoundFX } from '../audio/SoundFX';
import { spawnBurst, spawnFloatingText } from '../effects/GameJuice';
import type { MinibusLevelConfig } from '../types/minibus';
import type { MinibusEvent, MinibusRun } from './MinibusRun';

export function playMinibusFX(scene: Phaser.Scene, config: MinibusLevelConfig, event: MinibusEvent): void {
  switch (event.type) {
    case 'horn':
      SoundFX.getInstance().playBusHorn();
      break;
    case 'brake':
      SoundFX.getInstance().playTrafficLightWarn();
      scene.cameras.main.shake(100, 0.005);
      spawnFloatingText(scene, event.x, event.y - 100, `¡FRENA! +${event.penaltyMs / 1000}s`, '#ffbd61');
      break;
    case 'collision':
      SoundFX.getInstance().playHitstop();
      spawnFloatingText(scene, event.x, event.y - 76, `¡CHOQUE! ${event.rival}`, '#ff9851');
      spawnBurst(scene, event.x, event.y - 30, 0xffd66d, 14, 140, 5);
      scene.cameras.main.shake(130, 0.008);
      break;
    case 'road': {
      const color = event.surface === 'oil' ? 0xc592ff : 0xdab795;
      if (event.broken) {
        spawnFloatingText(scene, event.x, event.y - 60, '¡PASO LIBRE!', '#65ffe6');
      } else {
        scene.cameras.main.shake(140, 0.005);
      }
      spawnBurst(scene, event.x, event.y, color, 12, event.broken ? 175 : 120, 6);
      break;
    }
    case 'drink':
      SoundFX.getInstance().playPickup();
      spawnFloatingText(scene, event.x, event.y - 50, `${event.brand} -${event.bonusMs / 1000}s`, '#ffd35c');
      spawnBurst(scene, event.x, event.y, 0xffd35c, 10, 100, 4);
      break;
    case 'turbo':
      SoundFX.getInstance().playBoostPad();
      spawnFloatingText(scene, event.x, event.y - 56, '¡TURBO!', '#00f5d4');
      spawnBurst(scene, event.x, event.y + 34, 0x00f5d4, 8, 120, 5);
      break;
    case 'streak':
      SoundFX.getInstance().playPickup();
      spawnFloatingText(scene, event.x, event.y - 54, '¡RACHA VERDE x3! -0.5s', '#00f5d4');
      spawnBurst(scene, event.x, event.y, 0x3fb950, 12, 130, 5);
      break;
    case 'signal-green':
      SoundFX.getInstance().playPickup();
      spawnFloatingText(scene, event.x, event.y - 34, 'VERDE ✔', '#3fb950', '11px');
      break;
    case 'signal-yellow': {
      SoundFX.getInstance().playTrafficLightWarn();
      const penalty = (config.yellowPenaltyMs / 1000).toFixed(2);
      spawnFloatingText(scene, event.x, event.y - 34, `AMARILLO +${penalty}s`, '#ffd33d', '12px');
      scene.cameras.main.shake(60, 0.004);
      break;
    }
    case 'signal-red':
      SoundFX.getInstance().playTrafficFine();
      spawnFloatingText(scene, event.x, event.y - 34, '¡LUZ ROJA! MULTA', '#f85149');
      spawnBurst(scene, event.x, event.y, 0xf85149, 12, 150, 5);
      scene.cameras.main.shake(150, 0.01);
      break;
    case 'barrier':
      SoundFX.getInstance().playTrafficFine();
      spawnFloatingText(scene, event.x, event.y - 80, `TRÁMITE +${event.penaltyMs / 1000}s`, '#ffb44e');
      spawnBurst(scene, event.x, event.y, 0xffb44e, 10, 130, 5);
      scene.cameras.main.shake(100, 0.006);
      break;
    case 'cone':
      SoundFX.getInstance().playHitstop();
      spawnFloatingText(scene, event.x, event.y - 34, '¡OBRA! GOLPE', '#f0883e');
      spawnBurst(scene, event.x, event.y, 0xf0883e, 12, 150, 5);
      scene.cameras.main.shake(130, 0.01);
      break;
    case 'bribe': {
      SoundFX.getInstance().playBusHorn();
      const cost = (event.costMs / 1000).toFixed(1);
      spawnFloatingText(scene, event.x, event.y - 104, `COIMA PAGADA +${cost}s`, '#ffa657');
      spawnBurst(scene, event.x, event.y, 0xffd33d, 12, 130, 5);
      break;
    }
    case 'reten':
      SoundFX.getInstance().playHitstop();
      spawnFloatingText(scene, event.x, event.y - 104, '¡BOLETA POR DESACATO!', '#f85149');
      spawnBurst(scene, event.x, event.y, 0xf85149, 12, 150, 5);
      scene.cameras.main.shake(150, 0.01);
      break;
    case 'token': {
      SoundFX.getInstance().playPickup();
      const bonus = (event.bonusMs / 1000).toFixed(1);
      spawnFloatingText(scene, event.x, event.y - 30, `-${bonus}s RECIBO`, '#00f5d4');
      spawnBurst(scene, event.x, event.y, 0x00f5d4, 8, 110, 4);
      break;
    }
    case 'finish':
      spawnBurst(scene, event.x, event.y, 0x00f5d4, 16, 180, 6);
      break;
    case 'defeat':
      SoundFX.getInstance().playHitstop();
      break;
  }
}

interface TrackSample {
  time: number;
  x: number;
  y: number;
  acrossX: number;
  acrossY: number;
}

/** Las huellas se quedan en la calzada, incluso al cambiar de carril durante un derrape. */
export class MinibusSkidFX {
  private readonly ink: Phaser.GameObjects.Graphics;
  private readonly history: TrackSample[] = [];

  constructor(scene: Phaser.Scene) {
    this.ink = scene.add.graphics().setDepth(9);
  }

  sync(run: MinibusRun, rotation: number) {
    const now = run.traffic.clock;
    const g = this.ink.clear();
    const lifetime = 630;
    if (run.status !== 'playing') {
      this.history.length = 0;
      return;
    }
    while (this.history.length && now - this.history[0].time > lifetime) this.history.shift();
    const last = this.history.at(-1);
    if (run.drinks.inverted && (!last || now - last.time >= 15)) {
      const cos = Math.cos(rotation);
      const sin = Math.sin(rotation);
      this.history.push({
        time: now,
        x: run.x - 33 * sin, y: run.y + 33 * cos,
        acrossX: 23 * cos, acrossY: 23 * sin
      });
    }
    for (let i = 1; i < this.history.length; i++) {
      const a = this.history[i - 1];
      const b = this.history[i];
      if (b.time - a.time > 100) continue;
      const age = (now - b.time) / lifetime;
      for (const side of [-1, 1]) {
        const x = b.x + side * b.acrossX;
        const y = b.y + side * b.acrossY;
        g.lineStyle(6, 0x070e18, 1 - age)
          .lineBetween(a.x + side * a.acrossX, a.y + side * a.acrossY, x, y);
        const size = age < 0.4 ? 5 : 3;
        const spray = side * (5 + 20 * age + Math.sin(b.time * 0.04) * 5);
        g.fillStyle(0xfff1ca, (1 - age) * 0.9)
          .fillRect(Math.round(x + spray), Math.round(y + 9 * age), size, size);
      }
    }
  }

  destroy() {
    this.history.length = 0;
    this.ink.destroy();
  }
}
