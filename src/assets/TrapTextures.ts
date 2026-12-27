import type Phaser from 'phaser';
import { createTexture } from './WorldTextures';

/** Trampas, suelos y plataformas con contraste alto para móvil. */
export function generateTrapTextures(scene: Phaser.Scene): void {
  createTexture(scene, 'tile_floor', 64, 32, (g) => {
    g.fillStyle(0x1a2330, 1);
    g.fillRect(0, 0, 64, 32);
    g.fillStyle(0x2a3648, 1);
    g.fillRect(0, 0, 64, 7);
    g.fillStyle(0xffdeb0, 0.85);
    g.fillRect(0, 0, 64, 2);
    g.fillStyle(0x58a6ff, 0.45);
    g.fillRect(0, 2, 64, 2);
    g.fillStyle(0x131820, 1);
    for (let x = 0; x < 64; x += 16) g.fillRect(x, 8, 1, 24);
    g.fillStyle(0x243044, 0.7);
    g.fillRect(2, 10, 12, 4);
    g.fillRect(34, 18, 16, 3);
    g.lineStyle(1, 0x0d1117, 1);
    g.strokeRect(0, 0, 64, 32);
  });

  createTexture(scene, 'tile_temp_platform', 64, 20, (g) => {
    g.fillStyle(0x2a1c08, 1);
    g.fillRoundedRect(0, 0, 64, 20, 4);
    g.fillStyle(0xb8860b, 1);
    g.fillRoundedRect(2, 2, 60, 16, 3);
    g.fillStyle(0xffd33d, 1);
    for (let x = 4; x < 60; x += 14) {
      g.fillRect(x, 4, 8, 5);
      g.fillStyle(0xfff5cc, 0.75);
      g.fillRect(x + 1, 5, 3, 2);
      g.fillStyle(0xffd33d, 1);
    }
    g.fillStyle(0x7a4e00, 1);
    g.fillRect(3, 14, 58, 3);
    g.lineStyle(2, 0xffe08a, 1);
    g.strokeRoundedRect(1, 1, 62, 18, 3);
    g.lineStyle(1, 0xf85149, 0.7);
    g.strokeRoundedRect(3, 3, 58, 14, 2);
  });

  createTexture(scene, 'tile_slow', 64, 16, (g) => {
    g.fillStyle(0x3d2a05, 1);
    g.fillRoundedRect(0, 0, 64, 16, 3);
    for (let x = 0; x < 64; x += 12) {
      g.fillStyle(x % 24 === 0 ? 0xffd33d : 0x0d1117, 1);
      g.fillTriangle(x, 16, x + 6, 0, x + 12, 16);
    }
    g.fillStyle(0xfff5cc, 0.55);
    g.fillRect(0, 1, 64, 2);
    g.lineStyle(1.5, 0xffd33d, 0.95);
    g.strokeRoundedRect(1, 1, 62, 14, 3);
  });

  createTexture(scene, 'tile_spikes', 48, 22, (g) => {
    g.fillStyle(0x2b1214, 1);
    g.fillRoundedRect(0, 14, 48, 8, 2);
    g.fillStyle(0x6e2b2b, 1);
    g.fillRect(1, 15, 46, 3);
    g.fillStyle(0xf85149, 1);
    const tips = [4, 14, 24, 34, 44];
    for (const tip of tips) {
      g.fillTriangle(tip - 5, 16, tip, 1, tip + 5, 16);
    }
    g.fillStyle(0xffb3ad, 0.95);
    for (const tip of tips) {
      g.fillTriangle(tip - 1.5, 15, tip, 3, tip + 1.5, 15);
    }
    g.fillStyle(0xffd33d, 1);
    g.fillRect(2, 17, 44, 2);
    g.lineStyle(1, 0xff7b72, 0.9);
    g.strokeRoundedRect(0.5, 14, 47, 7.5, 2);
  });

  createTexture(scene, 'tile_ink', 64, 16, (g) => {
    g.fillStyle(0x1a0b33, 0.95);
    g.fillRoundedRect(0, 3, 64, 13, 6);
    g.fillStyle(0x6e40c9, 0.95);
    g.fillRoundedRect(2, 2, 60, 11, 5);
    g.fillStyle(0xa371f7, 0.85);
    g.fillRoundedRect(8, 3, 22, 4, 2);
    g.fillRoundedRect(38, 5, 16, 3, 2);
    g.fillStyle(0xe9d5ff, 0.7);
    g.fillCircle(18, 7, 2);
    g.fillCircle(48, 8, 1.6);
    g.fillCircle(30, 10, 1.2);
    g.fillStyle(0xf85149, 0.55);
    g.fillCircle(40, 9, 1.4);
    g.lineStyle(1.5, 0xd2a8ff, 0.9);
    g.strokeRoundedRect(1, 2, 62, 12, 5);
  });

  createTexture(scene, 'boss_ink_puddle', 96, 18, (g) => {
    g.fillStyle(0x18082c, 0.95);
    g.fillRoundedRect(0, 5, 96, 13, 7);
    g.fillStyle(0x5b21b6, 0.95);
    g.fillRoundedRect(4, 3, 88, 12, 6);
    g.fillStyle(0xa371f7, 0.85);
    g.fillRoundedRect(12, 4, 28, 4, 2);
    g.fillRoundedRect(52, 6, 24, 3, 2);
    g.fillStyle(0xf5e1ff, 0.75);
    g.fillCircle(22, 8, 2.2);
    g.fillCircle(64, 9, 1.8);
    g.fillCircle(78, 7, 1.4);
    g.fillStyle(0xf85149, 0.7);
    g.fillCircle(44, 9, 2.4);
    g.fillCircle(86, 10, 1.6);
    g.lineStyle(2, 0xd8b4fe, 0.9);
    g.strokeRoundedRect(2, 3, 92, 13, 6);
  });

  createTexture(scene, 'stamp_press_frame', 44, 150, (g) => {
    g.fillStyle(0x151a21, 1);
    g.fillRect(0, 0, 44, 150);
    g.fillStyle(0x2a3340, 1);
    g.fillRect(6, 0, 32, 150);
    g.fillStyle(0x0d1117, 1);
    g.fillRect(4, 0, 2, 150);
    g.fillRect(38, 0, 2, 150);
    g.fillStyle(0x58a6ff, 0.6);
    for (let y = 8; y < 130; y += 22) g.fillRect(12, y, 20, 4);
    g.fillStyle(0xffd33d, 1);
    g.fillRect(0, 140, 44, 10);
    g.fillStyle(0x161b22, 1);
    g.fillRect(6, 142, 32, 5);
    g.lineStyle(1.5, 0x0d1117, 1);
    g.strokeRect(0.5, 140, 43, 9.5);
    g.lineStyle(1.5, 0x9eb1c7, 0.8);
    g.strokeRect(5, 0, 34, 140);
  });

  createTexture(scene, 'stamp_press_plate', 96, 34, (g) => {
    g.fillStyle(0x0d1117, 1);
    g.fillRoundedRect(0, 0, 96, 34, 5);
    g.fillStyle(0xf85149, 1);
    g.fillRoundedRect(3, 3, 90, 12, 3);
    g.fillStyle(0xffd33d, 0.95);
    for (let x = 10; x < 86; x += 14) g.fillRect(x, 5, 7, 7);
    g.fillStyle(0x2b1416, 1);
    g.fillRect(3, 18, 90, 13);
    g.fillStyle(0xffffff, 0.92);
    g.fillRect(14, 21, 68, 2);
    g.fillRect(14, 25, 48, 2);
    g.fillStyle(0xff7b72, 0.55);
    g.fillRect(4, 17, 88, 2);
    g.lineStyle(2, 0xff9b94, 1);
    g.strokeRoundedRect(1, 1, 94, 32, 5);
  });

  createTexture(scene, 'stamp_press_zone', 96, 30, (g) => {
    g.fillStyle(0xf85149, 0.2);
    g.fillRect(0, 0, 96, 30);
    g.fillStyle(0xffd33d, 0.62);
    for (let x = -16; x < 96; x += 16) {
      g.fillTriangle(x, 30, x + 8, 30, x + 20, 0);
    }
    g.fillStyle(0xffffff, 0.18);
    g.fillRect(0, 0, 96, 3);
    g.lineStyle(2.5, 0xf85149, 1);
    g.strokeRect(1, 1, 94, 28);
  });
}
