import type Phaser from 'phaser';
import { TAX_ARCHIVES } from '../../data/levelDefs/gargoyle';
import { taxCombatShift } from '../../data/levelDefs/mapWorld';

export const BOSS_SHELF_X = 2666;
export const BOSS_SHELF_SPRITE_Y = 160; // Pedestal baseline sits at 160 + 64 = 224
export const BOSS_FLOOR_Y = 492;
export const BOSS_GROUNDED_Y = 428; // Foot baseline sits at 428 + 64 = 492

export interface ShakeTarget {
  obj: Phaser.GameObjects.Components.Transform & Phaser.GameObjects.GameObject;
  baseX: number;
  baseY: number;
  ampX: number;
  ampY: number;
  tiltAmp: number;
  phase: number;
  shelf?: { angle: number; velocity: number };
}

export interface HangingLamp {
  img: Phaser.GameObjects.Image;
  angle: number;
  vel: number;
}

export interface BuiltTaxArena {
  targets: ShakeTarget[];
  lamps: HangingLamp[];
  ownedObjects: Phaser.GameObjects.GameObject[];
}

/**
 * Assembles the Level 1 tiled corridor gallery and Final Boss Arena
 * ("Despacho de Auditoría Coactiva") exclusively from repeatable TileSprites
 * and modular tiled office assets (zero AI background images).
 */
export function buildTiledTaxScenario(
  scene: Phaser.Scene,
  arenaLeftX: number,
  arenaRightX: number
): BuiltTaxArena {
  const targets: ShakeTarget[] = [];
  const lamps: HangingLamp[] = [];
  const ownedObjects: Phaser.GameObjects.GameObject[] = [];

  const register = <T extends Phaser.GameObjects.Components.Transform & Phaser.GameObjects.GameObject>(
    obj: T,
    ampX: number,
    ampY: number,
    tiltAmp = 0,
    phase = 0
  ): T => {
    ownedObjects.push(obj);
    targets.push({ obj, baseX: obj.x, baseY: obj.y, ampX, ampY, tiltAmp, phase });
    return obj;
  };

  // 1. Corridor tiled institutional wainscoting, top girder, pillars & archive shelves
  const corridorRight = arenaLeftX - 24;
  ownedObjects.push(
    scene.add.tileSprite(corridorRight / 2, 468, corridorRight, 48, 'tile_tax_wainscot').setDepth(-16).setAlpha(0.76),
    scene.add.tileSprite(corridorRight / 2, 54, corridorRight, 24, 'tile_tax_girder').setDepth(-16).setAlpha(0.72)
  );
  for (let x = 220; x < corridorRight - 140; x += 360) {
    ownedObjects.push(
      scene.add.tileSprite(x, 268, 36, 416, 'tile_tax_pillar').setDepth(-16).setAlpha(0.72),
      scene.add.tileSprite(x + 150, 386, 96, 144, 'tile_tax_shelf').setDepth(-16).setAlpha(0.7)
    );
  }

  // 2. Final Boss Arena tiled wall, wainscot, ceiling girder & fluted pillars
  const shift = taxCombatShift(arenaRightX);
  const left = arenaLeftX - 16;
  const right = arenaRightX + 20;
  const width = right - left;
  const cx = left + width / 2;
  const shelfX = BOSS_SHELF_X + shift;

  register(scene.add.tileSprite(cx, 270, width, 444, 'tile_tax_wall').setDepth(-9), 4.5, 3.5, 0, 0.2);
  register(scene.add.tileSprite(cx, 464, width, 56, 'tile_tax_wainscot').setDepth(-8), 5.5, 4.5, 0, 0.6);
  register(scene.add.tileSprite(cx, 58, width, 28, 'tile_tax_girder').setDepth(-5), 5, 3.5, 0, 1.1);

  [left + 32, 2105 + shift, 2305 + shift, 2515 + shift, right - 26].forEach((px, idx) => {
    register(scene.add.tileSprite(px, 266, 40, 396, 'tile_tax_pillar').setDepth(-7), 6.5, 5, 0.6, idx * 0.9);
  });

  // 3. Mid-hall tiled archive bookcases ("Estantes") & metal filing cabinet banks
  TAX_ARCHIVES.forEach((bay, idx) => {
    const shelf = scene.add.tileSprite(bay.x + shift, 428, 96, bay.shelfH, 'tile_tax_shelf').setOrigin(0.5, 1).setDepth(-7);
    const cabinet = scene.add.tileSprite(bay.x + shift, 460, 128, 64, 'tile_tax_cabinet').setDepth(-6);
    register(shelf, 7.5, 5.5, 0, idx * 1.2);
    targets[targets.length - 1].shelf = { angle: 0, velocity: 0 };
    register(cabinet, 7.5, 5.5, 1.3, idx * 1.2);
  });

  // 4. High Perch Estante ("Estante Superior") on the right where the Gargoyle perches
  const highShelfH = 268;
  const highShelfTopY = BOSS_FLOOR_Y - highShelfH;
  register(
    scene.add.tileSprite(shelfX, highShelfTopY + highShelfH / 2, 144, highShelfH, 'tile_tax_shelf').setDepth(-6),
    8, 6, 1.8, 2.2
  );
  register(scene.add.image(shelfX, highShelfTopY + 15, 'boss_shelf_cornice').setDepth(-5), 8, 6, 1.8, 2.2);
  if (scene.textures.exists('boss_shelf')) {
    register(
      scene.add.image(shelfX, BOSS_SHELF_SPRITE_Y, 'boss_shelf').setScale(0.76).setDepth(8),
      8, 6, 1.4, 2.2
    );
  }

  // 5. Framed Ministry wall plaques (positioned cleanly below hanging lamps) + pendulum lamps
  [
    { x: 2010, y: 162, text: 'AUDITORÍA COACTIVA' },
    { x: 2410, y: 162, text: 'ARCHIVO DE MORA' }
  ].forEach((p, idx) => {
    const bg = scene.add.rectangle(0, 0, 148, 26, 0x0f1622, 0.95).setStrokeStyle(1.5, 0xd29922, 0.9);
    const label = scene.add.text(0, 0, p.text, { fontSize: '10px', fontStyle: 'bold', color: '#ffdda7' }).setOrigin(0.5);
    register(scene.add.container(p.x + shift, p.y, [bg, label]).setDepth(-5), 7, 5, 3.4, idx * 1.7 + 0.8);
  });

  for (const lx of [2010, 2265, 2520]) {
    const img = scene.add.image(lx + shift, 70, 'tax_hanging_lamp').setOrigin(0.5, 0).setDepth(-4);
    ownedObjects.push(img);
    lamps.push({ img, angle: 0, vel: 0 });
  }

  return { targets, lamps, ownedObjects };
}
