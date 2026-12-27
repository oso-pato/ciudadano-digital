import type Phaser from 'phaser';
import { createTexture } from './WorldTextures';

/**
 * Texturas procedurales del Nivel 4 (Aduana e Importaciones): cintas
 * transportadoras, cajas de carga y el boss Retenedor de Carga.
 */
export function generateCustomsTextures(scene: Phaser.Scene): void {
  createTexture(scene, 'conveyor_belt', 48, 20, (g) => {
    g.fillStyle(0x071015, 1);
    g.fillRoundedRect(0, 0, 48, 20, 4);
    g.fillStyle(0x1a2834, 1);
    g.fillRect(0, 2, 48, 16);
    g.fillStyle(0x2dd4bf, 0.35);
    g.fillRect(0, 2, 48, 2);
    g.fillRect(0, 16, 48, 2);
    g.fillStyle(0x3b5063, 1);
    for (let x = 4; x < 48; x += 10) g.fillCircle(x, 17, 1.8);
    g.lineStyle(3.5, 0x5eead4, 1);
    g.lineBetween(6, 5, 14, 10);
    g.lineBetween(14, 10, 6, 15);
    g.lineBetween(22, 5, 30, 10);
    g.lineBetween(30, 10, 22, 15);
    g.lineBetween(38, 5, 46, 10);
    g.lineBetween(46, 10, 40, 14);
    g.lineStyle(1.5, 0xccfbf1, 0.85);
    g.lineBetween(0, 1, 48, 1);
    g.lineStyle(1.5, 0xffd33d, 0.85);
    g.strokeRoundedRect(1, 1, 46, 18, 3);
  });

  createTexture(scene, 'customs_crate', 26, 26, (g) => {
    g.fillStyle(0x1b1410, 1);
    g.fillRoundedRect(0, 0, 26, 26, 3);
    g.fillStyle(0x8a5a2b, 1);
    g.fillRoundedRect(2, 2, 22, 22, 2);
    g.fillStyle(0xc48a4a, 1);
    g.fillRect(4, 4, 18, 4);
    g.fillRect(4, 18, 18, 4);
    g.lineStyle(2, 0x5c3a1a, 1);
    g.lineBetween(4, 8, 22, 18);
    g.lineBetween(22, 8, 4, 18);
    g.fillStyle(0x0d1117, 1);
    g.fillRect(7, 10, 12, 6);
    g.fillStyle(0x2dd4bf, 1);
    g.fillRect(8, 11, 10, 2);
    g.fillStyle(0xffd33d, 1);
    g.fillRect(8, 14, 6, 1);
    g.lineStyle(2, 0xffd33d, 1);
    g.strokeRoundedRect(1, 1, 24, 24, 3);
  });

  createTexture(scene, 'customs_container', 52, 38, (g) => {
    g.fillStyle(0x071015, 1);
    g.fillRoundedRect(0, 0, 52, 38, 4);
    g.fillStyle(0x17636c, 1);
    g.fillRoundedRect(2, 2, 48, 34, 3);
    g.fillStyle(0x2dd4bf, 0.9);
    for (let x = 6; x < 46; x += 7) g.fillRect(x, 4, 4, 30);
    g.fillStyle(0x0d1117, 0.8);
    g.fillRect(4, 14, 44, 10);
    g.fillStyle(0xffd33d, 1);
    g.fillRect(8, 16, 14, 5);
    g.fillRect(26, 16, 18, 5);
    g.fillStyle(0xffffff, 0.35);
    g.fillRect(6, 4, 4, 8);
    g.lineStyle(2, 0xffd33d, 1);
    g.strokeRoundedRect(1, 1, 50, 36, 4);
  });

  createTexture(scene, 'customs_slam_zone', 116, 26, (g) => {
    g.fillStyle(0xf85149, 0.22);
    g.fillRect(0, 0, 116, 26);
    g.fillStyle(0xffd33d, 0.65);
    for (let x = -14; x < 116; x += 16) {
      g.fillTriangle(x, 26, x + 8, 26, x + 20, 0);
    }
    g.fillStyle(0xffffff, 0.18);
    g.fillRect(0, 0, 116, 3);
    g.lineStyle(2.5, 0xf85149, 1);
    g.strokeRect(1, 1, 114, 24);
  });

  createTexture(scene, 'boss_customs_holder', 104, 100, (g) => {
    g.fillStyle(0x2a3646, 1);
    g.fillRect(44, 0, 16, 14);
    g.fillStyle(0x3d4d61, 1);
    g.fillRect(22, 5, 60, 12);
    g.fillStyle(0xffd33d, 1);
    for (let x = 26; x < 78; x += 10) g.fillRect(x, 8, 6, 5);
    g.fillStyle(0x8b98a9, 1);
    g.fillRect(72, 16, 5, 14);
    g.fillStyle(0x12171e, 1);
    g.fillRoundedRect(6, 22, 92, 72, 10);
    g.fillStyle(0x2d3b4a, 1);
    g.fillRoundedRect(12, 28, 80, 58, 8);
    g.fillStyle(0x17636c, 1);
    g.fillRoundedRect(18, 34, 68, 24, 5);
    g.fillStyle(0x2dd4bf, 1);
    g.fillRoundedRect(22, 38, 60, 16, 3);
    g.fillStyle(0x0d1117, 1);
    g.fillRect(26, 42, 14, 7);
    g.fillRect(64, 42, 14, 7);
    g.fillStyle(0xf85149, 1);
    g.fillCircle(33, 45, 2.8);
    g.fillCircle(71, 45, 2.8);
    g.fillStyle(0x0d1117, 1);
    g.fillRoundedRect(24, 64, 56, 18, 4);
    g.fillStyle(0xffd33d, 1);
    for (let x = 28; x < 76; x += 9) g.fillRect(x, 67, 6, 11);
    g.fillStyle(0x394453, 1);
    g.fillRect(14, 92, 18, 8);
    g.fillRect(72, 92, 18, 8);
    g.lineStyle(2.5, 0x2dd4bf, 0.95);
    g.strokeRoundedRect(6, 22, 92, 72, 10);
  });
}
