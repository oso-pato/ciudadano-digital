import Phaser from 'phaser';
import { SoundFX } from '../audio/SoundFX';
import { spawnBurst, spawnFloatingText } from '../effects/GameJuice';
import type { MinibusLevelConfig } from '../types/minibus';
import type { MinibusEvent } from './MinibusRun';

export function playMinibusFX(scene: Phaser.Scene, config: MinibusLevelConfig, event: MinibusEvent): void {
  switch (event.type) {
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
