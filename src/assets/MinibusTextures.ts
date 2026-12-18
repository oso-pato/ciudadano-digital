import type Phaser from 'phaser';
import { createTexture } from './WorldTextures';

/**
 * Texturas procedurales del Nivel 5 (Tránsito Vertical — Minibús del Ciudadano):
 * minibús, semáforos de carril, conos de desvío, retén policial y recibos.
 */
export function generateMinibusTextures(scene: Phaser.Scene): void {
  createTexture(scene, 'taxi', 54, 80, g => {
    g.fillStyle(0x090e17).fillRoundedRect(0, 4, 54, 72, 9);
    g.fillStyle(0xffbe32).fillRoundedRect(4, 0, 46, 79, 10);
    g.fillStyle(0x203953).fillRoundedRect(8, 12, 38, 18, 5).fillRect(9, 55, 36, 12);
    for (let i = 0; i < 7; i++) g.fillRect(6 + i * 6, 36 + i % 2 * 6, 6, 6);
    g.fillStyle(0xf43f5e).fillRect(9, 71, 11, 5).fillRect(34, 71, 11, 5);
  });
  createTexture(scene, 'oil', 102, 50, g => {
    g.fillStyle(0x070916).fillEllipse(50, 25, 98, 46);
    g.lineStyle(3, 0xbb88ff).strokeEllipse(50, 25, 98, 46);
    g.fillStyle(0x57dae8).fillEllipse(30, 16, 24, 5).fillEllipse(65, 32, 19, 4);
  });
  createTexture(scene, 'minibus', 58, 86, (g) => {
    // Ruedas laterales
    g.fillStyle(0x0d1117, 1);
    g.fillRoundedRect(0, 14, 8, 20, 3);
    g.fillRoundedRect(50, 14, 8, 20, 3);
    g.fillRoundedRect(0, 54, 8, 20, 3);
    g.fillRoundedRect(50, 54, 8, 20, 3);
    // Carrocería principal
    g.fillStyle(0x1f6feb, 1);
    g.fillRoundedRect(5, 2, 48, 82, 10);
    g.fillStyle(0x388bfd, 1);
    g.fillRoundedRect(9, 5, 40, 28, 7);
    // Techo y franja institucional
    g.fillStyle(0x0d419d, 1);
    g.fillRoundedRect(9, 36, 40, 40, 6);
    g.fillStyle(0x00f5d4, 1);
    g.fillRect(9, 44, 40, 5);
    g.fillStyle(0xf0f6fc, 1);
    g.fillRect(19, 52, 20, 12);
    g.fillStyle(0x0d1117, 1);
    g.fillRect(23, 55, 12, 6);
    // Parabrisas delantero (arriba) y luneta
    g.fillStyle(0xa5d6ff, 0.85);
    g.fillRoundedRect(14, 8, 30, 12, 4);
    g.fillStyle(0x161b22, 1);
    g.fillRoundedRect(12, 70, 34, 8, 3);
    // Faros y luces traseras
    g.fillStyle(0xffd33d, 1);
    g.fillRoundedRect(10, 2, 9, 5, 2);
    g.fillRoundedRect(39, 2, 9, 5, 2);
    g.fillStyle(0xf85149, 1);
    g.fillRoundedRect(10, 80, 9, 4, 2);
    g.fillRoundedRect(39, 80, 9, 4, 2);
    // Espejos
    g.fillStyle(0x58a6ff, 1);
    g.fillRect(1, 26, 5, 8);
    g.fillRect(52, 26, 5, 8);
    g.lineStyle(2, 0x79c0ff, 0.9);
    g.strokeRoundedRect(5, 2, 48, 82, 10);
  });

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
