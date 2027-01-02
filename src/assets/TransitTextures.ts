import type Phaser from 'phaser';
import { createTexture } from './WorldTextures';

/**
 * Texturas procedurales del Nivel 3 (Tránsito y Licencias): semáforos,
 * conos de infracción y el Radar Blindado.
 */
export function generateTransitTextures(scene: Phaser.Scene): void {
  createTexture(scene, 'traffic_light_pole', 12, 150, (g) => {
    g.fillStyle(0x1b2028, 1);
    g.fillRect(3, 0, 6, 150);
    g.fillStyle(0x394453, 1);
    g.fillRect(4, 0, 2, 150);
    g.fillStyle(0x0d1117, 1);
    g.fillRect(1, 142, 10, 8);
  });

  createTexture(scene, 'traffic_light_housing', 44, 100, (g) => {
    g.fillStyle(0x05070a, 1);
    g.fillRoundedRect(0, 0, 44, 100, 8);
    g.fillStyle(0x1b2028, 1);
    g.fillRoundedRect(2, 2, 40, 96, 7);
    g.fillStyle(0x2a3340, 1);
    g.fillRoundedRect(4, 4, 36, 88, 6);
    g.lineStyle(2, 0xffd33d, 0.85);
    g.strokeRoundedRect(2, 2, 40, 96, 7);
    g.fillStyle(0x05070a, 1);
    g.fillCircle(22, 22, 14);
    g.fillCircle(22, 50, 14);
    g.fillCircle(22, 78, 14);
    g.lineStyle(1.5, 0x4b5b70, 0.7);
    g.strokeCircle(22, 22, 14);
    g.strokeCircle(22, 50, 14);
    g.strokeCircle(22, 78, 14);
    g.fillStyle(0xf0883e, 1);
    g.fillRect(8, 94, 28, 4);
    g.fillStyle(0x8b98a9, 0.7);
    g.fillRect(18, 0, 8, 4);
  });

  createTexture(scene, 'traffic_lamp_red', 24, 24, (g) => {
    g.fillStyle(0xf85149, 0.45);
    g.fillCircle(12, 12, 12);
    g.fillStyle(0xff6b63, 0.9);
    g.fillCircle(12, 12, 9);
    g.fillStyle(0xfff1f0, 1);
    g.fillCircle(12, 12, 5);
    g.fillStyle(0xffffff, 0.85);
    g.fillCircle(9, 9, 2);
  });

  createTexture(scene, 'traffic_lamp_yellow', 24, 24, (g) => {
    g.fillStyle(0xffd33d, 0.45);
    g.fillCircle(12, 12, 12);
    g.fillStyle(0xffe566, 0.9);
    g.fillCircle(12, 12, 9);
    g.fillStyle(0xfff8dc, 1);
    g.fillCircle(12, 12, 5);
    g.fillStyle(0xffffff, 0.85);
    g.fillCircle(9, 9, 2);
  });

  createTexture(scene, 'traffic_lamp_green', 24, 24, (g) => {
    g.fillStyle(0x3fb950, 0.45);
    g.fillCircle(12, 12, 12);
    g.fillStyle(0x56d364, 0.9);
    g.fillCircle(12, 12, 9);
    g.fillStyle(0xe6ffed, 1);
    g.fillCircle(12, 12, 5);
    g.fillStyle(0xffffff, 0.85);
    g.fillCircle(9, 9, 2);
  });

  createTexture(scene, 'traffic_cone_shot', 18, 24, (g) => {
    g.fillStyle(0xf0883e, 1);
    g.fillTriangle(1, 21, 9, 0, 17, 21);
    g.fillStyle(0xfff5cc, 1);
    g.fillRect(5, 8, 8, 3);
    g.fillRect(4, 14, 10, 3);
    g.fillStyle(0xffffff, 0.7);
    g.fillTriangle(7, 10, 9, 2, 10, 10);
    g.fillStyle(0x0d1117, 1);
    g.fillRect(0, 21, 18, 3);
  });

  createTexture(scene, 'boss_traffic_radar', 92, 96, (g) => {
    g.fillStyle(0x12171e, 1);
    g.fillRect(18, 68, 12, 28);
    g.fillRect(62, 68, 12, 28);
    g.fillStyle(0x243040, 1);
    g.fillRoundedRect(8, 12, 76, 66, 9);
    g.fillStyle(0x3d4d61, 1);
    g.fillRoundedRect(14, 18, 64, 52, 7);
    g.fillStyle(0x6b7c92, 1);
    g.fillRoundedRect(14, 18, 64, 12, 5);
    g.fillStyle(0xffd33d, 0.9);
    g.fillRect(18, 22, 10, 4);
    g.fillRect(64, 22, 10, 4);
    g.fillStyle(0x0d1117, 1);
    g.fillCircle(46, 48, 22);
    g.lineStyle(3, 0xf0883e, 1);
    g.strokeCircle(46, 48, 22);
    g.lineStyle(2, 0xffd33d, 0.7);
    g.strokeCircle(46, 48, 14);
    g.fillStyle(0xf85149, 1);
    g.fillCircle(46, 48, 10);
    g.fillStyle(0xffb3ad, 0.95);
    g.fillCircle(42, 44, 3.5);
    g.fillStyle(0xffd33d, 1);
    for (let x = 16; x < 74; x += 12) g.fillRect(x, 64, 8, 5);
    g.lineStyle(2, 0x8b98a9, 1);
    g.lineBetween(46, 4, 46, 12);
    g.fillStyle(0xf0883e, 1);
    g.fillCircle(46, 4, 5);
    g.lineStyle(2, 0x2dd4bf, 0.8);
    g.strokeRoundedRect(8, 12, 76, 66, 9);
  });

  createTexture(scene, 'fx_radar_ring', 64, 64, (g) => {
    g.lineStyle(3, 0x3fb950, 0.85);
    g.strokeCircle(32, 32, 28);
    g.lineStyle(2, 0x3fb950, 0.5);
    g.strokeCircle(32, 32, 18);
    g.fillStyle(0x3fb950, 0.18);
    g.fillCircle(32, 32, 28);
  });

  /**
   * Cono de fotomulta con degradado: vértice en el radar (izquierda) y base
   * ampliada a la derecha. Se usa con origin (0, 0.5) y se voltea según el
   * lado del jugador para que el cono nazca siempre del boss.
   */
  createTexture(scene, 'radar_flash_cone', 300, 180, (g) => {
    const apexY = 90;
    const halfBase = 80;
    const bands = 60;
    for (let i = 0; i < bands; i += 1) {
      const t0 = i / bands;
      const t1 = (i + 1) / bands;
      const x0 = 300 * t0;
      const x1 = 300 * t1;
      const top0 = apexY - halfBase * t0;
      const top1 = apexY - halfBase * t1;
      const bot0 = apexY + halfBase * t0;
      const bot1 = apexY + halfBase * t1;
      g.fillStyle(0xffd33d, 0.05 + 0.22 * t1);
      g.fillTriangle(x0, top0, x1, top1, x1, bot1);
      g.fillTriangle(x0, top0, x1, bot1, x0, bot0);
    }
    g.fillStyle(0xfff3c4, 0.28);
    g.fillTriangle(0, apexY, 300, apexY - 34, 300, apexY + 34);
    g.lineStyle(2, 0xfffff2, 0.75);
    g.lineBetween(0, apexY, 300, apexY - halfBase);
    g.lineBetween(0, apexY, 300, apexY + halfBase);
    g.lineStyle(2, 0xffd33d, 0.9);
    g.lineBetween(0, apexY, 300, apexY - 34);
    g.lineBetween(0, apexY, 300, apexY + 34);
  });
}
