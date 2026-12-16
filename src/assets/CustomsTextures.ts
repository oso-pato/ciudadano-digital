import type Phaser from 'phaser';
import { createTexture } from './WorldTextures';

/**
 * Texturas procedurales del Nivel 4 (Aduana e Importaciones): cintas
 * transportadoras, cajas de carga y el boss Retenedor de Carga.
 */
export function generateCustomsTextures(scene: Phaser.Scene): void {
  createTexture(scene, 'conveyor_belt', 48, 20, (g) => {
    g.fillStyle(0x0c141b, 1);
    g.fillRoundedRect(0, 0, 48, 20, 4);
    g.fillStyle(0x233240, 1);
    g.fillRect(0, 2, 48, 4);
    g.fillRect(0, 14, 48, 4);
    g.fillStyle(0x3b5063, 1);
    for (let x = 4; x < 48; x += 12) {
      g.fillCircle(x, 17, 1.6);
    }
    g.lineStyle(3, 0x2dd4bf, 0.9);
    g.lineBetween(7, 5, 13, 10);
    g.lineBetween(13, 10, 7, 15);
    g.lineBetween(25, 5, 31, 10);
    g.lineBetween(31, 10, 25, 15);
    g.lineBetween(43, 5, 47, 8);
    g.lineStyle(1, 0x71f2e4, 0.55);
    g.lineBetween(0, 1, 48, 1);
  });

  createTexture(scene, 'customs_crate', 26, 26, (g) => {
    g.fillStyle(0x1b1410, 1);
    g.fillRoundedRect(0, 0, 26, 26, 3);
    g.fillStyle(0x8a5a2b, 1);
    g.fillRoundedRect(2, 2, 22, 22, 2);
    g.fillStyle(0xb87b3d, 1);
    g.fillRect(4, 4, 18, 4);
    g.fillRect(4, 18, 18, 4);
    g.lineStyle(2, 0x5c3a1a, 1);
    g.lineBetween(4, 8, 22, 18);
    g.lineBetween(22, 8, 4, 18);
    g.fillStyle(0x0d1117, 1);
    g.fillRect(8, 11, 10, 5);
    g.fillStyle(0x2dd4bf, 1);
    g.fillRect(9, 12, 8, 2);
    g.lineStyle(1.5, 0xffd33d, 0.9);
    g.strokeRoundedRect(1, 1, 24, 24, 3);
  });

  createTexture(scene, 'customs_container', 52, 38, (g) => {
    g.fillStyle(0x0c141b, 1);
    g.fillRoundedRect(0, 0, 52, 38, 4);
    g.fillStyle(0x1f6f78, 1);
    g.fillRoundedRect(2, 2, 48, 34, 3);
    g.fillStyle(0x2dd4bf, 0.85);
    for (let x = 7; x < 46; x += 8) {
      g.fillRect(x, 5, 4, 28);
    }
    g.fillStyle(0x0d1117, 0.75);
    g.fillRect(4, 15, 44, 8);
    g.fillStyle(0xffd33d, 1);
    g.fillRect(8, 17, 12, 4);
    g.fillRect(26, 17, 18, 4);
    g.lineStyle(2, 0xffd33d, 0.95);
    g.strokeRoundedRect(1, 1, 50, 36, 4);
  });

  createTexture(scene, 'customs_slam_zone', 116, 26, (g) => {
    g.fillStyle(0xf85149, 0.16);
    g.fillRect(0, 0, 116, 26);
    g.fillStyle(0xffd33d, 0.55);
    for (let x = -12; x < 116; x += 18) {
      g.fillTriangle(x, 26, x + 9, 26, x + 21, 0);
    }
    g.lineStyle(2, 0xf85149, 0.95);
    g.strokeRect(1, 1, 114, 24);
  });

  createTexture(scene, 'boss_customs_holder', 104, 100, (g) => {
    // Grúa superior
    g.fillStyle(0x2a3646, 1);
    g.fillRect(44, 0, 16, 14);
    g.fillStyle(0x3d4d61, 1);
    g.fillRect(24, 6, 56, 10);
    g.fillStyle(0xffd33d, 1);
    for (let x = 28; x < 76; x += 12) g.fillRect(x, 9, 6, 4);
    g.fillStyle(0x8b98a9, 1);
    g.fillRect(72, 16, 4, 12);
    // Cuerpo blindado
    g.fillStyle(0x1b2028, 1);
    g.fillRoundedRect(8, 24, 88, 68, 10);
    g.fillStyle(0x2d3b4a, 1);
    g.fillRoundedRect(14, 30, 76, 56, 8);
    g.fillStyle(0x1f6f78, 1);
    g.fillRoundedRect(20, 36, 64, 22, 5);
    g.fillStyle(0x2dd4bf, 1);
    g.fillRoundedRect(24, 40, 56, 14, 3);
    g.fillStyle(0x0d1117, 1);
    g.fillRect(28, 44, 12, 6);
    g.fillRect(64, 44, 12, 6);
    g.fillStyle(0xf85149, 1);
    g.fillCircle(34, 47, 2.5);
    g.fillCircle(70, 47, 2.5);
    // Mandíbula / compuerta
    g.fillStyle(0x0d1117, 1);
    g.fillRoundedRect(26, 64, 52, 16, 4);
    g.fillStyle(0xffd33d, 1);
    for (let x = 30; x < 74; x += 10) g.fillRect(x, 67, 6, 10);
    // Patas hidráulicas
    g.fillStyle(0x394453, 1);
    g.fillRect(16, 92, 16, 8);
    g.fillRect(72, 92, 16, 8);
    g.lineStyle(2, 0x2dd4bf, 0.85);
    g.strokeRoundedRect(8, 24, 88, 68, 10);
  });
}
