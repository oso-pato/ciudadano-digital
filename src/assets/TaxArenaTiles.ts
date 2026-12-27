import Phaser from 'phaser';
import { createTexture } from './WorldTextures';

/**
 * Procedural modular tile textures for the Level 1 Ministry of Taxes
 * corridor and Final Boss Arena ("Despacho de Auditoría Coactiva").
 * Built 100% from repeatable tiles matching `tile_floor` (zero AI images).
 */
export function generateTaxArenaTileTextures(scene: Phaser.Scene): void {
  // 1. Repeatable 64x64 institutional slate masonry wall tile
  createTexture(scene, 'tile_tax_wall', 64, 64, (g) => {
    g.fillStyle(0x141c27, 1).fillRect(0, 0, 64, 64);
    const rows = [
      { y: 0, h: 31, offset: 0 },
      { y: 32, h: 31, offset: 32 }
    ];
    for (const row of rows) {
      for (let bx = -32; bx < 64; bx += 32) {
        const x = bx + row.offset;
        const rx = Math.max(0, x);
        const rw = Math.min(64, x + 31) - rx;
        if (rw <= 0) continue;
        g.fillStyle(0x1b2636, 1).fillRect(rx, row.y + 1, rw, row.h - 1);
        g.fillStyle(0x253449, 0.7).fillRect(rx, row.y + 1, rw, 3);
        g.fillStyle(0x101722, 0.85).fillRect(rx, row.y + row.h - 3, rw, 3);
      }
      g.fillStyle(0x0b0f16, 1).fillRect(0, row.y + row.h, 64, 1);
    }
    g.fillStyle(0x0b0f16, 1).fillRect(31, 0, 1, 32).fillRect(63, 32, 1, 32);
    g.fillStyle(0x58a6ff, 0.08).fillRect(4, 6, 22, 2);
  });

  // 2. Repeatable 64x56 lower wainscoting / dado rail matching LevelBuilders platforms
  createTexture(scene, 'tile_tax_wainscot', 64, 56, (g) => {
    g.fillStyle(0x131c2b, 1).fillRect(0, 0, 64, 56);
    g.fillStyle(0xffdeb0, 0.85).fillRect(0, 0, 64, 2);
    g.fillStyle(0xd29922, 0.85).fillRect(0, 2, 64, 4);
    g.fillStyle(0x0b1018, 1).fillRect(0, 6, 64, 2);
    g.fillStyle(0x1f2b3d, 1).fillRect(5, 12, 54, 36);
    g.lineStyle(1, 0xecba74, 0.35).strokeRect(7, 14, 50, 32);
    g.fillStyle(0xf4c581, 0.55).fillTriangle(29, 30, 35, 30, 32, 26);
    g.fillStyle(0xd79352, 0.45).fillTriangle(29, 31, 35, 31, 32, 35);
    g.fillStyle(0x0d1117, 1).fillRect(0, 52, 64, 4);
  });

  // 3. Repeatable 64x28 upper steel/brass girder cornice
  createTexture(scene, 'tile_tax_girder', 64, 28, (g) => {
    g.fillStyle(0x0f151f, 1).fillRect(0, 0, 64, 28);
    g.fillStyle(0x233042, 1).fillRect(0, 3, 64, 18);
    g.fillStyle(0xd29922, 0.8).fillRect(0, 21, 64, 4);
    g.fillStyle(0xffdeb0, 0.7).fillRect(0, 21, 64, 1);
    for (let x = 8; x < 64; x += 16) {
      g.fillStyle(0x0b0f16, 1).fillCircle(x, 12, 3);
      g.fillStyle(0x8b9bb4, 0.75).fillCircle(x - 0.5, 11.5, 1.5);
    }
    g.lineStyle(1, 0x090d13, 1).strokeRect(0, 0, 64, 27);
  });

  // 4. Repeatable 40x64 fluted institutional pillar tile
  createTexture(scene, 'tile_tax_pillar', 40, 64, (g) => {
    g.fillStyle(0x101722, 1).fillRect(0, 0, 40, 64);
    g.fillStyle(0x223044, 1).fillRect(3, 0, 34, 64);
    g.fillStyle(0x2f4159, 0.8).fillRect(6, 0, 6, 64);
    for (const grooveX of [14, 21, 28]) {
      g.fillStyle(0x131b26, 0.9).fillRect(grooveX, 0, 3, 64);
    }
    g.fillStyle(0xd29922, 0.45).fillRect(3, 30, 34, 3);
    g.lineStyle(1, 0x0a0e14, 1).lineBetween(1, 0, 1, 64).lineBetween(39, 0, 39, 64);
  });

  // 5. Repeatable 96x48 Archive Shelf ("Estante de Archivos") tile with tax binders
  createTexture(scene, 'tile_tax_shelf', 96, 48, (g) => {
    // Backboard & side uprights
    g.fillStyle(0x111722, 1).fillRect(0, 0, 96, 48);
    g.fillStyle(0x1b2433, 1).fillRect(6, 2, 84, 40);
    g.fillStyle(0x2c3a4e, 1).fillRect(0, 0, 6, 48).fillRect(90, 0, 6, 48);
    g.fillStyle(0x0b0f16, 1).fillRect(6, 0, 1, 48).fillRect(89, 0, 1, 48);

    // Row of bureaucratic binders & tax folders sitting on the plank
    const binders = [
      { x: 9, w: 9, h: 31, c: 0xb93838 },
      { x: 19, w: 8, h: 33, c: 0x2d5a88 },
      { x: 28, w: 10, h: 30, c: 0xc68a24 },
      { x: 39, w: 7, h: 32, c: 0x3b495e },
      { x: 48, w: 11, h: 28, c: 0xa13232 },
      { x: 60, w: 8, h: 33, c: 0x296859 },
      { x: 69, w: 9, h: 31, c: 0xd29922 },
      { x: 79, w: 8, h: 29, c: 0x334d6e }
    ];
    for (const b of binders) {
      const top = 42 - b.h;
      g.fillStyle(0x0b0f16, 1).fillRect(b.x - 1, top - 1, b.w + 2, b.h + 1);
      g.fillStyle(b.c, 1).fillRect(b.x, top, b.w, b.h);
      g.fillStyle(0xf0f6fc, 0.85).fillRect(b.x + 2, top + 4, Math.max(3, b.w - 4), 6);
      g.fillStyle(0xffd33d, 0.7).fillCircle(b.x + b.w / 2, top + b.h - 6, 1.4);
    }

    // Reinforced shelf plank at bottom of tile
    g.fillStyle(0x3a2b1c, 1).fillRect(2, 41, 92, 6);
    g.fillStyle(0xecba74, 0.85).fillRect(2, 41, 92, 2);
    g.fillStyle(0x0b0f16, 1).fillRect(0, 47, 96, 1);
  });

  // 6. Repeatable 64x64 Steel Filing Cabinet tile
  createTexture(scene, 'tile_tax_cabinet', 64, 64, (g) => {
    g.fillStyle(0x121923, 1).fillRect(0, 0, 64, 64);
    g.fillStyle(0x273548, 1).fillRoundedRect(2, 2, 60, 60, 3);
    for (const dy of [5, 24, 43]) {
      g.fillStyle(0x1c2736, 1).fillRect(6, dy, 52, 16);
      g.lineStyle(1, 0x3d516b, 0.8).strokeRect(6, dy, 52, 16);
      g.fillStyle(0xecba74, 0.9).fillRect(24, dy + 4, 16, 5);
      g.fillStyle(0xf8fafc, 0.85).fillRect(26, dy + 5, 12, 3);
      g.fillStyle(0x9fb1c9, 1).fillRect(27, dy + 11, 10, 2);
    }
    g.lineStyle(1.5, 0x0b0f16, 1).strokeRoundedRect(2, 2, 60, 60, 3);
  });

  // 7. Boss High Perch Shelf Brackets (" Soportes del Estante Superior ")
  createTexture(scene, 'boss_shelf_cornice', 148, 34, (g) => {
    g.fillStyle(0x141c26, 1).fillRect(8, 0, 132, 8);
    g.fillStyle(0xd29922, 0.9).fillRect(8, 0, 132, 2);
    for (const bx of [18, 116]) {
      g.fillStyle(0x141c26, 1).fillTriangle(bx, 6, bx + 14, 6, bx + 7, 32);
      g.lineStyle(2, 0xd29922, 0.8).strokeTriangle(bx, 6, bx + 14, 6, bx + 7, 32);
    }
  });

  // 8. Hanging Industrial Ministry Lamp (swings during roar!)
  createTexture(scene, 'tax_hanging_lamp', 76, 56, (g) => {
    g.lineStyle(2, 0x8b98a9, 0.9).lineBetween(22, 0, 22, 28).lineBetween(54, 0, 54, 28);
    g.fillStyle(0x172130, 1).fillPoints(
      [{ x: 14, y: 28 }, { x: 62, y: 28 }, { x: 72, y: 42 }, { x: 4, y: 42 }],
      true
    );
    g.lineStyle(1.5, 0xd29922, 0.85).lineBetween(14, 28, 62, 28);
    g.fillStyle(0xffe39f, 0.95).fillRoundedRect(10, 41, 56, 6, 3);
    g.fillStyle(0xffb84d, 0.24).fillEllipse(38, 47, 68, 16);
  });

  // 9. Tiled Iron Security Bars for arena lock gate
  createTexture(scene, 'tile_iron_gate', 32, 64, (g) => {
    g.fillStyle(0x0b1018, 0.72).fillRect(0, 0, 32, 64);
    for (const bx of [4, 14, 24]) {
      g.fillStyle(0x090d13, 1).fillRect(bx - 1, 0, 6, 64);
      g.fillStyle(0x3a4a61, 1).fillRect(bx, 0, 4, 64);
      g.fillStyle(0x8ba0bc, 0.75).fillRect(bx, 0, 1, 64);
    }
    g.fillStyle(0x1c2636, 1).fillRect(0, 26, 32, 10);
    g.fillStyle(0xf85149, 0.85).fillRect(0, 28, 32, 3);
    g.lineStyle(1, 0x090d13, 1).strokeRect(0, 26, 32, 10);
  });

  // 10. Cracked floor impact decal when the Gargoyle lands from the shelf
  createTexture(scene, 'fx_floor_crack', 124, 24, (g) => {
    g.fillStyle(0x080c12, 0.7).fillEllipse(62, 14, 102, 12);
    g.lineStyle(2.2, 0x090d14, 0.95);
    const rays: Array<[number, number, number, number]> = [
      [62, 13, 10, 8], [62, 13, 26, 21], [62, 13, 46, 5],
      [62, 13, 82, 5], [62, 13, 102, 20], [62, 13, 116, 9]
    ];
    for (const [x1, y1, x2, y2] of rays) g.lineBetween(x1, y1, x2, y2);
    g.lineStyle(1, 0xffdeb0, 0.45);
    g.lineBetween(26, 20, 62, 12).lineBetween(62, 12, 102, 19);
  });
}
