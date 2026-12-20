import type Phaser from 'phaser';
import { createTexture } from './WorldTextures';

export type GargoylePose = 'stone' | 'inhale' | 'roar' | 'idle';

interface GargoylePalette {
  outline: number;
  wingDark: number;
  wingMid: number;
  wingEdge: number;
  stoneDark: number;
  stoneMid: number;
  stoneLight: number;
  suit: number;
  suitHi: number;
  tie: number;
  eye: number;
  eyeCore: number;
  maw: number;
  glow: number;
}

const STONE_PALETTE: GargoylePalette = {
  outline: 0x0f131b,
  wingDark: 0x333a46,
  wingMid: 0x4c5666,
  wingEdge: 0x7a8596,
  stoneDark: 0x3e4653,
  stoneMid: 0x626d7f,
  stoneLight: 0x909baf,
  suit: 0x2a313e,
  suitHi: 0x404a5c,
  tie: 0x6d3138,
  eye: 0x808b9d,
  eyeCore: 0xbfc8d6,
  maw: 0x222731,
  glow: 0x9aa5b6
};

const LIVE_PALETTE: GargoylePalette = {
  outline: 0x0c0f16,
  wingDark: 0x232836,
  wingMid: 0x3e475e,
  wingEdge: 0x7281a0,
  stoneDark: 0x303849,
  stoneMid: 0x525f78,
  stoneLight: 0x8b9ab8,
  suit: 0x182234,
  suitHi: 0x2d4163,
  tie: 0xe03b3e,
  eye: 0xffa62b,
  eyeCore: 0xfff5c0,
  maw: 0x4c0913,
  glow: 0xff6b35
};

function drawPolygon(
  g: Phaser.GameObjects.Graphics,
  pts: Array<[number, number]>,
  fill: number,
  outline: number,
  lineWidth = 3
): void {
  g.fillStyle(fill, 1);
  g.lineStyle(lineWidth, outline, 1);
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
  g.fillPath();
  g.strokePath();
}

function drawBatWing(
  g: Phaser.GameObjects.Graphics,
  p: GargoylePalette,
  pose: GargoylePose,
  back: boolean
): void {
  const ox = back ? 14 : 0;
  const oy = back ? -4 : 0;
  const pts: Array<[number, number]> =
    wingPoints[pose].map(([x, y]) => [x + ox, y + oy]);
  drawPolygon(g, pts, back ? p.wingDark : p.wingMid, p.outline, 3);
  g.lineStyle(2, p.wingEdge, pose === 'stone' ? 0.45 : 0.72);
  g.lineBetween(pts[0][0], pts[0][1] - 2, pts[1][0] + 2, pts[1][1] + 4);
  if (pts.length > 4) {
    g.lineBetween(pts[0][0] - 4, pts[0][1] + 2, pts[3][0] + 2, pts[3][1]);
  }
}

function drawBodyAndSuit(
  g: Phaser.GameObjects.Graphics,
  p: GargoylePalette,
  pose: GargoylePose
): void {
  const crouch = pose === 'stone' ? 8 : pose === 'inhale' ? 4 : 0;
  const swell = pose === 'inhale' ? 6 : pose === 'roar' ? 4 : 0;

  if (pose === 'stone') {
    drawPolygon(g, [[28, 108], [98, 108], [104, 122], [22, 122]], 0x3b424f, p.outline, 3);
    g.fillStyle(0x748094, 0.5);
    g.fillRect(31, 111, 64, 4);
  }

  // Sweeping spiked stone tail.
  g.lineStyle(5, p.outline, 1);
  g.lineBetween(46, 92, 18, pose === 'roar' ? 80 : 98);
  g.lineStyle(3, p.stoneMid, 1);
  g.lineBetween(46, 92, 18, pose === 'roar' ? 80 : 98);
  drawPolygon(
    g,
    pose === 'roar'
      ? [[18, 80], [8, 70], [22, 71]]
      : [[18, 98], [8, 90], [22, 91]],
    p.stoneLight,
    p.outline,
    2
  );

  // Muscular clawed legs.
  drawPolygon(g, [[44, 86 + crouch], [60, 86 + crouch], [56, 108], [38, 108]], p.stoneDark, p.outline, 3);
  drawPolygon(g, [[66, 86 + crouch], [84, 86 + crouch], [88, 108], [70, 108]], p.stoneDark, p.outline, 3);
  g.fillStyle(p.stoneLight, 0.85);
  g.fillTriangle(56, 104, 64, 109, 55, 109);
  g.fillTriangle(86, 104, 96, 109, 85, 109);

  // Broad hunched shoulders & tapered dark blazer torso.
  const tx = 39 - Math.round(swell / 2);
  const ty = 46 + crouch;
  const tw = 52 + swell;
  drawPolygon(
    g,
    [
      [tx + 4, ty],
      [tx + tw - 2, ty + 4],
      [tx + tw - 6, ty + 46],
      [tx + 12, ty + 44]
    ],
    p.suit,
    p.outline,
    3
  );
  // Shoulder ridge & stone armor pauldrons.
  drawPolygon(g, [[tx - 2, ty + 4], [tx + 18, ty - 6], [tx + 24, ty + 14], [tx + 2, ty + 18]], p.stoneMid, p.outline, 3);
  g.fillStyle(p.suitHi, 0.75);
  g.fillTriangle(tx + 18, ty + 4, tx + tw - 10, ty + 6, tx + tw - 18, ty + 20);

  // White dress shirt collar + crimson tie whipping during roar.
  g.fillStyle(0xe6edf3, 1);
  g.fillTriangle(62, ty + 4, 82, ty + 5, 74, ty + 26);
  g.fillStyle(p.tie, 1);
  if (pose === 'roar') {
    g.fillTriangle(69, ty + 7, 77, ty + 7, 54, ty + 34);
    g.fillTriangle(54, ty + 34, 64, ty + 29, 44, ty + 38);
  } else {
    g.fillTriangle(70, ty + 7, 77, ty + 7, 74, ty + 35);
    g.fillTriangle(69, ty + 33, 79, ty + 33, 74, ty + 41);
  }
  // Gold ministry badge on lapel.
  g.fillStyle(pose === 'stone' ? 0x8d97a8 : 0xf2b705, 1);
  g.fillRoundedRect(tx + 14, ty + 18, 9, 10, 2);
}

function drawHead(
  g: Phaser.GameObjects.Graphics,
  p: GargoylePalette,
  pose: GargoylePose
): void {
  const hx = pose === 'roar' ? 62 : pose === 'idle' ? 54 : pose === 'stone' ? 48 : 50;
  const hy = pose === 'stone' ? 32 : pose === 'inhale' ? 22 : pose === 'roar' ? 20 : 20;

  // Dramatic curved horns sweeping back and forward.
  drawPolygon(g, [[hx + 4, hy + 10], [hx - 14, hy - 14], [hx + 16, hy + 2]], p.stoneDark, p.outline, 3);
  drawPolygon(g, [[hx + 22, hy + 6], [hx + 18, hy - 18], [hx + 34, hy + 10]], p.stoneMid, p.outline, 3);

  // Sculpted angular gargoyle cranium facing right.
  drawPolygon(
    g,
    [
      [hx, hy + 12],
      [hx + 10, hy],
      [hx + 36, hy + 2],
      [hx + 44, hy + 18],
      [hx + 36, hy + 30],
      [hx + 6, hy + 30]
    ],
    p.stoneMid,
    p.outline,
    3
  );
  g.fillStyle(p.stoneLight, 0.72);
  g.fillTriangle(hx + 8, hy + 4, hx + 32, hy + 5, hx + 22, hy + 12);

  // Fierce brow & glowing eyes.
  const eyeColor = pose === 'roar' ? 0xff3b30 : p.eye;
  g.fillStyle(eyeColor, 1);
  g.fillTriangle(hx + 20, hy + 12, hx + 35, hy + 14, hx + 29, hy + 20);
  g.fillStyle(p.eyeCore, pose === 'stone' ? 0.35 : 1);
  g.fillRect(hx + 26, hy + 14, 4, 3);
  g.lineStyle(3, p.outline, 1);
  g.lineBetween(hx + 14, hy + 9, hx + 38, hy + 15);

  // Snout and jaws (massive gaping maw on roar!).
  if (pose === 'roar') {
    // Upper snout raised sharply.
    drawPolygon(g, [[hx + 26, hy + 16], [hx + 56, hy + 14], [hx + 52, hy + 26], [hx + 26, hy + 26]], p.stoneMid, p.outline, 3);
    // Hot glowing inner gullet.
    drawPolygon(g, [[hx + 22, hy + 25], [hx + 50, hy + 24], [hx + 48, hy + 47], [hx + 20, hy + 46]], p.maw, p.outline, 3);
    g.fillStyle(0xff4d2e, 0.72);
    g.fillEllipse(hx + 32, hy + 36, 16, 16);
    // Lower jaw dropped wide.
    drawPolygon(g, [[hx + 20, hy + 44], [hx + 52, hy + 44], [hx + 46, hy + 54], [hx + 16, hy + 50]], p.stoneDark, p.outline, 3);
    // Sharp ivory fangs top & bottom.
    g.fillStyle(0xf8fafc, 1);
    for (let i = 0; i < 3; i++) {
      g.fillTriangle(hx + 30 + i * 7, hy + 25, hx + 34 + i * 7, hy + 33, hx + 37 + i * 7, hy + 25);
      g.fillTriangle(hx + 28 + i * 7, hy + 44, hx + 32 + i * 7, hy + 36, hx + 35 + i * 7, hy + 44);
    }
  } else {
    drawPolygon(g, [[hx + 24, hy + 18], [hx + 50, hy + 20], [hx + 46, hy + 33], [hx + 22, hy + 32]], p.stoneMid, p.outline, 3);
    g.fillStyle(p.maw, 1);
    g.fillRect(hx + 28, hy + 26, 18, pose === 'inhale' ? 5 : 3);
    g.fillStyle(0xf8fafc, pose === 'stone' ? 0.5 : 0.95);
    g.fillTriangle(hx + 33, hy + 26, hx + 36, hy + 31, hx + 39, hy + 26);
    g.fillTriangle(hx + 41, hy + 26, hx + 43, hy + 31, hx + 46, hy + 26);
  }
}

function drawFrontArm(
  g: Phaser.GameObjects.Graphics,
  p: GargoylePalette,
  pose: GargoylePose
): void {
  const reachX = pose === 'roar' ? 108 : pose === 'idle' ? 98 : pose === 'inhale' ? 88 : 80;
  const reachY = pose === 'roar' ? 62 : pose === 'idle' ? 74 : pose === 'inhale' ? 70 : 84;
  drawPolygon(
    g,
    [[66, reachY - 8], [reachX, reachY - 6], [reachX + 2, reachY + 12], [68, reachY + 12]],
    p.stoneMid,
    p.outline,
    3
  );
  // Razor hooked talons.
  g.fillStyle(pose === 'stone' ? p.stoneLight : 0xf1f5f9, 1);
  g.fillTriangle(reachX - 2, reachY - 6, reachX + 14, reachY - 2, reachX, reachY + 2);
  g.fillTriangle(reachX - 2, reachY + 3, reachX + 15, reachY + 7, reachX - 1, reachY + 11);
  if (pose === 'idle') {
    g.fillStyle(0xf85149, 0.85);
    g.fillRoundedRect(reachX - 8, reachY + 2, 11, 12, 2);
  }
}

function drawGargoyle(g: Phaser.GameObjects.Graphics, pose: GargoylePose): void {
  const p = pose === 'stone' ? STONE_PALETTE : LIVE_PALETTE;
  if (pose === 'inhale' || pose === 'roar') {
    g.fillStyle(p.glow, pose === 'roar' ? 0.16 : 0.1);
    g.fillCircle(66, 62, pose === 'roar' ? 54 : 44);
  }
  drawBatWing(g, p, pose, true);
  drawBatWing(g, p, pose, false);
  drawBodyAndSuit(g, p, pose);
  drawHead(g, p, pose);
  drawFrontArm(g, p, pose);
}

const wingPoints: Record<GargoylePose, Array<[number, number]>> = {
  roar: [[52, 62], [16, 10], [6, 26], [18, 34], [8, 54], [24, 50], [20, 70], [42, 68]],
  inhale: [[52, 64], [24, 14], [14, 34], [24, 44], [18, 66], [40, 68]],
  idle: [[52, 64], [18, 18], [10, 38], [22, 46], [16, 66], [42, 68]],
  stone: [[52, 68], [34, 30], [26, 52], [30, 76], [46, 84]]
};

// El cuerpo Arcade usa celdas de 128 px orientadas a la derecha durante el combate.
export function generateGargoyleTextures(scene: Phaser.Scene): void {
  const poses: Record<GargoylePose, number> = { stone: 0, inhale: 4, roar: 6, idle: 8 };
  for (const pose of Object.keys(poses) as GargoylePose[]) {
    const key = 'boss_gargoyle_' + pose;
    if (scene.textures.exists(key)) continue;
    if (!scene.textures.exists('gargola') || !scene.textures.get('gargola').has('8')) {
      createTexture(scene, key, 128, 128, (g) => drawGargoyle(g, pose));
      continue;
    }
    const frame = scene.textures.getFrame('gargola', poses[pose]);
    const texture = scene.textures.createCanvas(key, 128, 128)!;
    const ctx = texture.context;
    ctx.translate(128, 0);
    ctx.scale(-1, 1);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(frame.source.image as HTMLImageElement, frame.cutX, frame.cutY, 384, 384, 0, 0, 128, 128);
    texture.refresh();
  }
}
