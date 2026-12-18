import { generateStreetSprites } from './MinibusPixelArt';
import type Phaser from 'phaser';
import { createTexture } from './WorldTextures';

/**
 * Texturas procedurales del Nivel 5 (Tránsito Vertical — Minibús del Ciudadano):
 * minibús, semáforos de carril, conos de desvío, retén policial y recibos.
 */
export function generateMinibusTextures(scene: Phaser.Scene): void {
  generateStreetSprites(scene);
  createTexture(scene, 'minibus_token', 26, 28, (g) => {
    g.fillStyle(0x0d1117, 1);
    g.fillRoundedRect(0, 0, 26, 28, 5);
    g.lineStyle(2, 0x00f5d4, 1);
    g.strokeRoundedRect(1, 1, 24, 26, 4);
    g.fillStyle(0x00f5d4, 1);
    g.fillRect(4, 4, 18, 4);
    g.fillStyle(0xf0f6fc, 0.95);
    g.fillRect(5, 11, 16, 3);
    g.fillRect(5, 16, 11, 3);
    g.fillStyle(0xffd33d, 1);
    g.fillRect(17, 20, 5, 4);
  });

  createTexture(scene, 'minibus_cone', 32, 36, (g) => {
    g.fillStyle(0x0d1117, 0.5);
    g.fillEllipse(16, 30, 28, 8);
    g.fillStyle(0xf0883e, 1);
    g.fillTriangle(4, 30, 16, 3, 28, 30);
    g.fillStyle(0xffd7b0, 1);
    g.fillRect(10, 15, 12, 5);
    g.fillStyle(0x0d1117, 1);
    g.fillRoundedRect(2, 28, 28, 6, 2);
    g.lineStyle(1.5, 0xffd33d, 0.8);
    g.strokeRect(2, 28, 28, 6);
  });

  createTexture(scene, 'minibus_police', 58, 58, (g) => {
    // Patrulla / retén visto desde arriba
    g.fillStyle(0x0d1117, 1);
    g.fillRoundedRect(0, 10, 8, 16, 3);
    g.fillRoundedRect(50, 10, 8, 16, 3);
    g.fillRoundedRect(0, 34, 8, 16, 3);
    g.fillRoundedRect(50, 34, 8, 16, 3);
    g.fillStyle(0x1b2a4a, 1);
    g.fillRoundedRect(5, 3, 48, 52, 9);
    g.fillStyle(0x27437a, 1);
    g.fillRoundedRect(9, 7, 40, 20, 6);
    g.fillStyle(0xa5d6ff, 0.8);
    g.fillRoundedRect(13, 10, 32, 11, 4);
    // Luces de patrulla
    g.fillStyle(0xf85149, 1);
    g.fillRoundedRect(16, 1, 25, 7, 3);
    g.fillStyle(0x58a6ff, 1);
    g.fillRoundedRect(17, 2, 10, 5, 2);
    g.fillStyle(0xfff5cc, 1);
    g.fillRect(11, 23, 6, 4);
    g.fillRect(41, 23, 6, 4);
    // Panel de coima
    g.fillStyle(0x0d1117, 1);
    g.fillRoundedRect(13, 32, 32, 17, 4);
    g.fillStyle(0xffd33d, 1);
    g.fillRect(16, 35, 26, 3);
    g.fillRect(16, 41, 18, 3);
    g.lineStyle(2, 0xffd33d, 0.9);
    g.strokeRoundedRect(5, 3, 48, 52, 9);
  });

  createTexture(scene, 'minibus_light_red', 38, 38, (g) => {
    g.fillStyle(0x0d1117, 0.85);
    g.fillCircle(19, 19, 18);
    g.fillStyle(0xf85149, 0.25);
    g.fillCircle(19, 19, 17);
    g.fillStyle(0xf85149, 0.65);
    g.fillCircle(19, 19, 12);
    g.fillStyle(0xffb3ad, 1);
    g.fillCircle(19, 19, 6);
  });

  createTexture(scene, 'minibus_light_yellow', 38, 38, (g) => {
    g.fillStyle(0x0d1117, 0.85);
    g.fillCircle(19, 19, 18);
    g.fillStyle(0xffd33d, 0.25);
    g.fillCircle(19, 19, 17);
    g.fillStyle(0xffd33d, 0.65);
    g.fillCircle(19, 19, 12);
    g.fillStyle(0xfff5cc, 1);
    g.fillCircle(19, 19, 6);
  });

  createTexture(scene, 'minibus_light_green', 38, 38, (g) => {
    g.fillStyle(0x0d1117, 0.85);
    g.fillCircle(19, 19, 18);
    g.fillStyle(0x3fb950, 0.25);
    g.fillCircle(19, 19, 17);
    g.fillStyle(0x3fb950, 0.65);
    g.fillCircle(19, 19, 12);
    g.fillStyle(0xb7f7c2, 1);
    g.fillCircle(19, 19, 6);
  });
}
