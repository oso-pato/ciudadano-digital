import Phaser from 'phaser';
import { generateCustomsTextures } from './CustomsTextures';
import { generateMinibusTextures } from './MinibusTextures';
import { generateTaxArenaTileTextures } from './TaxArenaTiles';
import { generateTrapTextures } from './TrapTextures';
import { generateTransitTextures } from './TransitTextures';

export function createTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (g: Phaser.GameObjects.Graphics) => void
): void {
  if (scene.textures.exists(key)) return;
  const g = scene.add.graphics();
  draw(g);
  g.generateTexture(key, width, height);
  g.destroy();
}

export function generateWorldAndFxTextures(scene: Phaser.Scene): void {
  // Boss 2 y sus piezas
  createTexture(scene, 'boss_registry', 76, 86, (g) => {
    g.fillStyle(0x3b2f63, 1);
    g.fillRoundedRect(8, 10, 60, 68, 10);
    g.fillStyle(0xa371f7, 1);
    g.fillRect(14, 2, 48, 10);
    g.fillStyle(0xf0f6fc, 1);
    g.fillCircle(38, 34, 12);
    g.fillStyle(0xf85149, 1);
    g.fillCircle(38, 34, 6);
    g.fillStyle(0x161b22, 1);
    g.fillRect(18, 56, 40, 10);
  });

  createTexture(scene, 'tentacle_segment', 20, 20, (g) => {
    g.fillStyle(0x3b1f6e, 1);
    g.fillCircle(10, 10, 9);
    g.fillStyle(0x6e40c9, 1);
    g.fillCircle(10, 10, 7);
    g.fillStyle(0xa371f7, 1);
    g.fillCircle(8, 8, 3.5);
    g.fillStyle(0xf5e1ff, 0.7);
    g.fillCircle(7, 7, 1.5);
  });

  createTexture(scene, 'tentacle_seal', 56, 36, (g) => {
    g.fillStyle(0x3b1f6e, 1);
    g.fillRoundedRect(2, 0, 52, 24, 7);
    g.fillStyle(0x8957e5, 1);
    g.fillRoundedRect(6, 2, 44, 18, 5);
    g.fillStyle(0xf85149, 1);
    g.fillRect(0, 22, 56, 14);
    g.fillStyle(0xffd33d, 1);
    g.fillRect(8, 25, 40, 3);
    g.fillStyle(0xffffff, 0.95);
    g.fillRect(10, 29, 36, 3);
    g.lineStyle(2, 0xd2a8ff, 0.9);
    g.strokeRoundedRect(2, 0, 52, 24, 7);
  });

  createTexture(scene, 'green_folio', 30, 38, (g) => {
    g.fillStyle(0x2ea043, 0.4);
    g.fillRoundedRect(0, 0, 30, 38, 6);
    g.fillStyle(0x196c2e, 1);
    g.fillRoundedRect(3, 4, 24, 31, 4);
    g.fillStyle(0x3fb950, 1);
    g.fillRoundedRect(5, 6, 20, 27, 3);
    g.fillStyle(0xffd33d, 1);
    g.fillRoundedRect(8, 1, 14, 6, 2);
    g.fillStyle(0xecfdf5, 0.95);
    g.fillRect(8, 12, 14, 3);
    g.fillRect(8, 18, 14, 2);
    g.fillRect(8, 23, 10, 2);
    g.fillStyle(0xffffff, 0.35);
    g.fillRect(6, 7, 4, 10);
    g.lineStyle(2, 0x7ee787, 1);
    g.strokeRoundedRect(3, 4, 24, 31, 4);
  });

  createTexture(scene, 'boost_pad_base', 72, 16, (g) => {
    g.fillStyle(0x041512, 1);
    g.fillRoundedRect(0, 0, 72, 16, 5);
    g.fillStyle(0x12352f, 1);
    g.fillRoundedRect(2, 2, 68, 12, 4);
    g.fillStyle(0x00f5d4, 1);
    for (let x = 6; x < 66; x += 14) {
      g.fillTriangle(x, 13, x + 5, 3, x + 10, 13);
    }
    g.fillStyle(0xe6fffb, 0.85);
    for (let x = 6; x < 66; x += 14) g.fillRect(x + 4, 5, 2, 7);
    g.lineStyle(2, 0x7ff7ea, 1);
    g.strokeRoundedRect(1, 1, 70, 14, 5);
  });

  createTexture(scene, 'boost_pad_glow', 72, 24, (g) => {
    g.fillStyle(0x00f5d4, 0.2);
    g.fillRoundedRect(0, 0, 72, 24, 7);
    g.fillStyle(0x00f5d4, 0.42);
    g.fillTriangle(8, 21, 18, 3, 28, 21);
    g.fillTriangle(26, 21, 36, 3, 46, 21);
    g.fillTriangle(44, 21, 54, 3, 64, 21);
    g.fillStyle(0xe6fffb, 0.35);
    g.fillTriangle(14, 18, 18, 6, 22, 18);
    g.lineStyle(2, 0xbaf7f0, 0.7);
    g.strokeRoundedRect(1, 1, 70, 22, 7);
  });

  // Token QR ("Firma Digital") con patrón QR reconocible
  createTexture(scene, 'qr_token', 24, 24, (g) => {
    g.fillStyle(0x0d1117, 1);
    g.fillRoundedRect(0, 0, 24, 24, 5);
    g.lineStyle(2, 0x00f5d4, 1);
    g.strokeRoundedRect(1, 1, 22, 22, 4);
    g.fillStyle(0x00f5d4, 1);
    g.fillRect(4, 4, 6, 6);
    g.fillRect(14, 4, 6, 6);
    g.fillRect(4, 14, 6, 6);
    g.fillStyle(0x0d1117, 1);
    g.fillRect(6, 6, 2, 2);
    g.fillRect(16, 6, 2, 2);
    g.fillRect(6, 16, 2, 2);
    g.fillStyle(0xffffff, 1);
    g.fillRect(13, 13, 3, 3);
    g.fillRect(17, 17, 3, 3);
  });

  // Token dorado "Ventanilla de Turno Extra": QR premium con halo propio
  createTexture(scene, 'token_qr_gold', 26, 26, (g) => {
    g.fillStyle(0x2b1d02, 1);
    g.fillRoundedRect(0, 0, 26, 26, 6);
    g.lineStyle(2, 0xffd33d, 1);
    g.strokeRoundedRect(1, 1, 24, 24, 5);
    g.fillStyle(0xffd33d, 1);
    g.fillRect(4, 4, 6, 6);
    g.fillRect(16, 4, 6, 6);
    g.fillRect(4, 16, 6, 6);
    g.fillStyle(0x2b1d02, 1);
    g.fillRect(6, 6, 2, 2);
    g.fillRect(18, 6, 2, 2);
    g.fillRect(6, 18, 2, 2);
    g.fillStyle(0xfff5cc, 1);
    g.fillRect(14, 14, 3, 3);
    g.fillRect(15, 19, 6, 3);
    g.fillStyle(0xffffff, 0.85);
    g.fillRect(16, 15, 2, 1);
  });

  createTexture(scene, 'token_gold_glow', 44, 44, (g) => {
    g.fillStyle(0xffd33d, 0.1);
    g.fillCircle(22, 22, 21);
    g.fillStyle(0xffd33d, 0.16);
    g.fillCircle(22, 22, 15);
    g.fillStyle(0xffd33d, 0.26);
    g.fillCircle(22, 22, 9);
  });

  // Partícula suave y coraza de hielo
  createTexture(scene, 'fx_spark', 8, 8, (g) => {
    g.fillStyle(0xffffff, 1);
    g.fillCircle(4, 4, 4);
  });

  createTexture(scene, 'fx_ice_shell', 40, 52, (g) => {
    g.fillStyle(0x38bdf8, 0.28);
    g.fillRoundedRect(1, 1, 38, 50, 8);
    g.lineStyle(2, 0xbae6fd, 0.95);
    g.strokeRoundedRect(1, 1, 38, 50, 8);
    g.lineStyle(1.5, 0xe0f2fe, 0.75);
    g.lineBetween(7, 12, 16, 6);
    g.lineBetween(24, 42, 33, 32);
  });

  generateTrapTextures(scene);
  generateTaxArenaTileTextures(scene);
  generateTransitTextures(scene);
  generateCustomsTextures(scene);
  generateMinibusTextures(scene);
}

/** Lienzo sin interpolación para combinar sprites existentes con píxeles procedurales. */
export function createPixelTexture(
  scene: Phaser.Scene, key: string, width: number, height: number,
  paint: (ctx: CanvasRenderingContext2D) => void
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  paint(ctx);
  texture.refresh();
  texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
}
