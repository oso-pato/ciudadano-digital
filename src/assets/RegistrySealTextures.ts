import Phaser from 'phaser';

/** Fallback procedural del Sello (96×108, misma caja que `boss_registry.png`). */
export function drawRegistrySeal(g: Phaser.GameObjects.Graphics): void {
  g.fillStyle(0x120a1c, 0.45);
  g.fillEllipse(48, 102, 58, 10);

  g.fillStyle(0x241833, 1);
  g.fillRoundedRect(20, 30, 56, 62, 10);
  g.fillStyle(0x3a2a58, 1);
  g.fillRoundedRect(26, 36, 44, 48, 6);
  g.lineStyle(2, 0x6d28d9, 0.9);
  g.strokeRoundedRect(26, 36, 44, 48, 6);

  g.fillStyle(0x4c1d95, 1);
  g.fillRoundedRect(30, 40, 36, 14, 3);
  g.fillRoundedRect(30, 58, 36, 14, 3);
  g.fillStyle(0xc4b5fd, 0.85);
  g.fillRect(34, 45, 28, 2);
  g.fillRect(34, 63, 22, 2);

  g.fillStyle(0x140814, 1);
  g.fillCircle(48, 47, 11);
  g.fillStyle(0xd946ef, 1);
  g.fillCircle(48, 47, 6);
  g.fillStyle(0xfff7ff, 1);
  g.fillCircle(50, 45, 2);

  g.fillStyle(0xf5c542, 1);
  g.fillTriangle(34, 28, 48, 8, 62, 28);
  g.fillCircle(48, 12, 5);
  g.fillStyle(0xfff3bf, 1);
  g.fillCircle(48, 11, 2);

  g.fillStyle(0x7c3aed, 1);
  g.fillRoundedRect(30, 86, 8, 12, 3);
  g.fillCircle(34, 98, 4);
  g.fillRoundedRect(44, 88, 8, 10, 3);
  g.fillCircle(48, 98, 4);
  g.fillRoundedRect(58, 84, 8, 14, 3);
  g.fillCircle(62, 98, 5);

  g.fillStyle(0x5b21b6, 1);
  g.fillCircle(22, 52, 5);
  g.fillCircle(74, 52, 5);
  g.fillStyle(0xe9d5ff, 0.9);
  g.fillCircle(22, 51, 2);
  g.fillCircle(74, 51, 2);
}

/** Gota de lacre que cuelga del sello y se estira con el golpe. */
export function drawSealWax(g: Phaser.GameObjects.Graphics): void {
  g.fillStyle(0x6d28d9, 0.95);
  g.fillRoundedRect(4, 0, 8, 14, 3);
  g.fillCircle(8, 16, 6);
  g.fillStyle(0xc4b5fd, 0.8);
  g.fillCircle(6, 14, 2);
}
