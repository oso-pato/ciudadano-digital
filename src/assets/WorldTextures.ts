import Phaser from 'phaser';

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
    g.fillStyle(0x6e40c9, 1);
    g.fillCircle(10, 10, 9);
    g.fillStyle(0xa371f7, 1);
    g.fillCircle(10, 10, 4);
  });

  createTexture(scene, 'tentacle_seal', 56, 36, (g) => {
    g.fillStyle(0x8957e5, 1);
    g.fillRoundedRect(4, 0, 48, 22, 6);
    g.fillStyle(0xf85149, 1);
    g.fillRect(0, 22, 56, 14);
    g.fillStyle(0xffffff, 1);
    g.fillRect(8, 26, 40, 4);
  });

  // Tiles de escenario + plataforma temporal ("Plazo por Vencer")
  createTexture(scene, 'tile_floor', 64, 32, (g) => {
    g.fillStyle(0x222933, 1);
    g.fillRect(0, 0, 64, 32);
    g.fillStyle(0x384454, 1);
    g.fillRect(0, 0, 64, 6);
    g.fillStyle(0x58a6ff, 0.25);
    g.fillRect(0, 0, 64, 2);
    g.lineStyle(1, 0x131820, 1);
    g.strokeRect(0, 0, 64, 32);
  });

  createTexture(scene, 'tile_temp_platform', 64, 20, (g) => {
    g.fillStyle(0x2d2412, 1);
    g.fillRoundedRect(0, 0, 64, 20, 3);
    g.fillStyle(0xd29922, 1);
    for (let x = 2; x < 60; x += 14) {
      g.fillRect(x, 2, 8, 6);
    }
    g.lineStyle(2, 0xffd33d, 0.9);
    g.strokeRoundedRect(1, 1, 62, 18, 3);
  });

  createTexture(scene, 'tile_slow', 64, 16, (g) => {
    g.fillStyle(0x9e6a03, 0.85);
    g.fillRect(0, 0, 64, 16);
    g.fillStyle(0xffd33d, 1);
    g.fillRect(4, 3, 24, 4);
    g.fillRect(36, 3, 24, 4);
  });

  createTexture(scene, 'tile_spikes', 32, 18, (g) => {
    g.fillStyle(0xf85149, 1);
    g.fillTriangle(0, 18, 8, 0, 16, 18);
    g.fillTriangle(16, 18, 24, 0, 32, 18);
    g.fillStyle(0xffa198, 0.85);
    g.fillTriangle(6, 18, 8, 4, 10, 18);
    g.fillTriangle(22, 18, 24, 4, 26, 18);
  });

  createTexture(scene, 'tile_ink', 64, 14, (g) => {
    g.fillStyle(0x6e40c9, 0.85);
    g.fillRoundedRect(0, 2, 64, 12, 5);
  });

  createTexture(scene, 'boss_ink_puddle', 96, 16, (g) => {
    g.fillStyle(0x3b1f6e, 0.92);
    g.fillRoundedRect(0, 4, 96, 12, 6);
    g.fillStyle(0x6e40c9, 0.95);
    g.fillRoundedRect(6, 2, 84, 10, 5);
    g.fillStyle(0xa371f7, 0.75);
    g.fillRoundedRect(14, 4, 24, 3, 2);
    g.fillRoundedRect(54, 5, 20, 3, 2);
    g.fillStyle(0xf85149, 0.65);
    g.fillCircle(44, 8, 2.5);
    g.fillCircle(78, 8, 2);
  });

  createTexture(scene, 'green_folio', 30, 38, (g) => {
    g.fillStyle(0x2ea043, 0.32);
    g.fillRoundedRect(0, 0, 30, 38, 6);
    g.fillStyle(0x238636, 1);
    g.fillRoundedRect(3, 4, 24, 31, 4);
    g.fillStyle(0x3fb950, 1);
    g.fillRoundedRect(5, 6, 20, 27, 3);
    g.fillStyle(0xffd33d, 1);
    g.fillRoundedRect(9, 2, 12, 5, 2);
    g.fillStyle(0xecfdf5, 0.95);
    g.fillRect(8, 12, 14, 3);
    g.fillRect(8, 18, 14, 2);
    g.fillRect(8, 23, 10, 2);
    g.lineStyle(2, 0x7ee787, 0.95);
    g.strokeRoundedRect(3, 4, 24, 31, 4);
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
}
