import type Phaser from 'phaser';
import { createTexture } from './WorldTextures';

/** Texturas procedurales del Nivel 6: Caja de Salud y La Receta Ilegible. */
export function generateHealthTextures(scene: Phaser.Scene): void {
  createTexture(scene, 'minion_recepcionista', 34, 42, (g) => {
    g.fillStyle(0x134e4a, 1);
    g.fillRoundedRect(4, 14, 26, 22, 5);
    g.fillStyle(0x5eead4, 1);
    g.fillRect(6, 16, 22, 4);
    g.fillStyle(0xfde68a, 1);
    g.fillRoundedRect(8, 2, 18, 12, 4);
    g.fillStyle(0x0f172a, 1);
    g.fillRect(11, 6, 4, 3);
    g.fillRect(19, 6, 4, 3);
    g.fillStyle(0xf8fafc, 1);
    g.fillRoundedRect(22, 20, 10, 12, 2);
    g.fillStyle(0xf43f5e, 1);
    g.fillRect(25, 23, 4, 6);
    g.fillRect(23, 25, 8, 2);
    g.fillStyle(0x134e4a, 1);
    g.fillRect(8, 36, 7, 6);
    g.fillRect(19, 36, 7, 6);
  });

  createTexture(scene, 'boss_receta_ilegible', 96, 92, (g) => {
    g.fillStyle(0x0f3d3a, 1);
    g.fillRoundedRect(10, 18, 76, 66, 10);
    g.fillStyle(0x115e59, 1);
    g.fillRoundedRect(16, 24, 64, 52, 8);
    g.fillStyle(0xf8fafc, 1);
    g.fillRoundedRect(28, 8, 40, 28, 4);
    g.fillStyle(0x0f172a, 1);
    g.fillRect(34, 14, 28, 2);
    g.fillRect(34, 20, 22, 2);
    g.fillRect(34, 26, 26, 2);
    g.fillStyle(0xf43f5e, 1);
    g.fillCircle(36, 48, 6);
    g.fillCircle(60, 48, 6);
    g.fillStyle(0xfef3c7, 1);
    g.fillCircle(36, 48, 2.4);
    g.fillCircle(60, 48, 2.4);
    g.fillStyle(0x99f6e4, 1);
    g.fillRect(30, 64, 36, 6);
    g.lineStyle(2, 0x5eead4, 1);
    g.strokeRoundedRect(10, 18, 76, 66, 10);
  });

  createTexture(scene, 'health_camilla', 72, 28, (g) => {
    g.fillStyle(0x134e4a, 1);
    g.fillRoundedRect(0, 10, 72, 12, 3);
    g.fillStyle(0xe2e8f0, 1);
    g.fillRoundedRect(4, 4, 64, 12, 4);
    g.fillStyle(0x5eead4, 0.9);
    g.fillRect(8, 7, 56, 3);
    g.fillStyle(0x0f172a, 1);
    g.fillRect(8, 22, 6, 6);
    g.fillRect(58, 22, 6, 6);
    g.lineStyle(2, 0x99f6e4, 1);
    g.strokeRoundedRect(1, 3, 70, 18, 4);
  });

  createTexture(scene, 'health_wave', 18, 18, (g) => {
    g.fillStyle(0x5eead4, 0.35);
    g.fillCircle(9, 9, 9);
    g.fillStyle(0xf43f5e, 1);
    g.fillCircle(9, 9, 6);
    g.fillStyle(0xfecdd3, 1);
    g.fillCircle(7, 7, 2);
  });

  createTexture(scene, 'health_ficha', 22, 28, (g) => {
    g.fillStyle(0xf8fafc, 1);
    g.fillRoundedRect(1, 1, 20, 26, 3);
    g.fillStyle(0x0f766e, 1);
    g.fillRect(4, 5, 14, 3);
    g.fillRect(4, 11, 10, 2);
    g.fillStyle(0xf43f5e, 1);
    g.fillRect(8, 17, 6, 6);
    g.lineStyle(1.5, 0x134e4a, 1);
    g.strokeRoundedRect(1, 1, 20, 26, 3);
  });
}
