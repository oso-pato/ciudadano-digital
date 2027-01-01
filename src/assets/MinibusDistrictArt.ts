import type Phaser from 'phaser';
import type { MinibusLevelConfig } from '../types/minibus';
import { createPixelTexture, createTexture } from './WorldTextures';

const INK = 0x0b101e;

type DistrictId = 'fiscal' | 'obras' | 'pico';

const DISTRICTS: Record<DistrictId, {
  wall: number; trim: number; window: number; accent: number; sign: string;
}> = {
  fiscal: { wall: 0x3d4f6a, trim: 0xd7c08a, window: 0x9fd4ff, accent: 0xffce78, sign: 'AV. FISCAL' },
  obras: { wall: 0x6a4a32, trim: 0xffb347, window: 0xffe08a, accent: 0xff7a3d, sign: 'ZONA DE OBRAS' },
  pico: { wall: 0x2c3d62, trim: 0x7ef0d4, window: 0xfff1b0, accent: 0xff5d73, sign: 'HORA PICO' }
};

function districtAt(config: MinibusLevelConfig, y: number): DistrictId {
  if (y > (config.sectors[1]?.startY ?? 2660)) return 'fiscal';
  if (y > (config.sectors[2]?.startY ?? 1500)) return 'obras';
  return 'pico';
}

function paintLight(g: Phaser.GameObjects.Graphics, core: number, glow: number, shine: number): void {
  g.fillStyle(INK, 1).fillRoundedRect(2, 2, 34, 34, 6);
  g.fillStyle(0x1b2433, 1).fillRoundedRect(5, 5, 28, 28, 5);
  g.fillStyle(glow, 0.45).fillCircle(19, 19, 13);
  g.fillStyle(core, 1).fillCircle(19, 19, 10);
  g.fillStyle(shine, 1).fillCircle(19, 19, 5);
  g.fillStyle(0xffffff, 0.9).fillCircle(15, 15, 2.4);
  g.lineStyle(2, 0xf4f7fb, 0.85).strokeRoundedRect(3, 3, 32, 32, 6);
}

function paintFacade(g: Phaser.GameObjects.Graphics, id: DistrictId): void {
  const d = DISTRICTS[id];
  g.fillStyle(INK, 1).fillRect(0, 0, 96, 128);
  g.fillStyle(d.wall, 1).fillRect(4, 8, 88, 116);
  g.fillStyle(d.trim, 1).fillRect(4, 8, 88, 8);
  g.fillStyle(d.accent, 1).fillRect(4, 118, 88, 6);
  for (const y of [28, 58, 88]) {
    for (const x of [14, 42, 70]) {
      g.fillStyle(INK, 1).fillRect(x - 2, y - 2, 18, 20);
      g.fillStyle(d.window, 1).fillRect(x, y, 14, 16);
      g.fillStyle(0xffffff, 0.35).fillRect(x + 2, y + 2, 4, 6);
    }
  }
  g.fillStyle(0x1a140c, 1).fillRect(38, 96, 20, 28);
  g.fillStyle(d.trim, 1).fillRect(46, 108, 4, 4);
  if (id === 'obras') {
    g.fillStyle(0xffd33d, 1);
    for (let x = 8; x < 88; x += 16) g.fillRect(x, 0, 8, 8);
  }
}

function paintStop(g: Phaser.GameObjects.Graphics, id: DistrictId): void {
  const d = DISTRICTS[id];
  g.fillStyle(INK, 1).fillRect(20, 8, 6, 60);
  g.fillStyle(d.trim, 1).fillRect(4, 4, 40, 18);
  g.fillStyle(INK, 1).fillRect(8, 8, 32, 10);
  g.fillStyle(d.accent, 1).fillRect(10, 10, 8, 6).fillRect(22, 10, 16, 6);
  g.fillStyle(0x243044, 0.95).fillRect(6, 24, 36, 28);
  g.lineStyle(2, d.trim, 1).strokeRect(6, 24, 36, 28);
  g.fillStyle(d.window, 0.55).fillRect(10, 28, 28, 20);
}

/** Pixel art de barrio: patrullas, policías, conos, luces, recibos, fachadas y paradas. */
export function generateDistrictTextures(scene: Phaser.Scene): void {
  createTexture(scene, 'minibus_cone', 32, 40, (g) => {
    g.fillStyle(INK, 0.55).fillEllipse(16, 35, 28, 8);
    g.fillStyle(INK, 1).fillTriangle(2, 32, 16, 0, 30, 32);
    g.fillStyle(0xff8a2b, 1).fillTriangle(5, 30, 16, 3, 27, 30);
    g.fillStyle(0xfff6d2, 1).fillRect(10, 11, 12, 5).fillRect(8, 20, 16, 5);
    g.fillStyle(INK, 1).fillRoundedRect(1, 30, 30, 8, 2);
    g.fillStyle(0xffd33d, 1).fillRect(3, 32, 26, 4);
  });

  createTexture(scene, 'minibus_police', 58, 58, (g) => {
    g.fillStyle(INK, 1);
    g.fillRoundedRect(0, 10, 8, 16, 3).fillRoundedRect(50, 10, 8, 16, 3);
    g.fillRoundedRect(0, 34, 8, 16, 3).fillRoundedRect(50, 34, 8, 16, 3);
    g.fillStyle(0x16325c, 1).fillRoundedRect(5, 3, 48, 52, 9);
    g.fillStyle(0xf4f7fb, 1).fillRect(8, 24, 42, 8);
    g.fillStyle(0x2f6dff, 1).fillRoundedRect(9, 7, 40, 16, 5);
    g.fillStyle(0xc8ecff, 0.9).fillRoundedRect(13, 10, 32, 9, 3);
    g.fillStyle(0xff3b4a, 1).fillRoundedRect(14, 1, 14, 7, 3);
    g.fillStyle(0x4da3ff, 1).fillRoundedRect(30, 1, 14, 7, 3);
    g.fillStyle(0xfff5cc, 1).fillRect(11, 34, 8, 4).fillRect(39, 34, 8, 4);
    g.fillStyle(INK, 1).fillRoundedRect(13, 40, 32, 12, 3);
    g.fillStyle(0xffd33d, 1).fillRect(16, 43, 26, 3).fillRect(16, 48, 16, 2);
    g.lineStyle(2, 0xffe08a, 1).strokeRoundedRect(5, 3, 48, 52, 9);
  });

  createTexture(scene, 'minibus_light_red', 38, 38, (g) => paintLight(g, 0xff3b4a, 0xff3b4a, 0xffd0cc));
  createTexture(scene, 'minibus_light_yellow', 38, 38, (g) => paintLight(g, 0xffd33d, 0xffd33d, 0xfff6c8));
  createTexture(scene, 'minibus_light_green', 38, 38, (g) => paintLight(g, 0x3ee06a, 0x3ee06a, 0xd4ffd8));

  createTexture(scene, 'minibus_bill', 36, 22, (g) => {
    g.fillStyle(INK, 1).fillRect(0, 0, 36, 22);
    g.fillStyle(0xf4ffe8, 1).fillRect(2, 2, 32, 18);
    g.fillStyle(0x1f8a4c, 1).fillRect(4, 4, 28, 3);
    g.fillStyle(0x163d28, 1).fillRect(4, 10, 18, 2).fillRect(4, 14, 12, 2);
    g.fillStyle(0xffd33d, 1).fillRect(24, 10, 8, 8);
  });

  const vest = 0xc6f04a;
  const skin = 0xf0b07a;
  for (const raised of [false, true]) {
    createTexture(scene, raised ? 'cop_offer' : 'cop_corrupt', 64, 64, (g) => {
      const rect = (color: number, x: number, y: number, w: number, h: number) =>
        g.fillStyle(color).fillRect(x * 2, y * 2, w * 2, h * 2);
      rect(INK, 7, 28, 8, 3);
      rect(INK, 16, 28, 8, 3);
      rect(0x1a3358, 8, 15, 15, 14);
      rect(vest, 9, 16, 13, 7);
      rect(0xffffff, 9, 20, 13, 2);
      rect(0xffd33d, 14, 23, 3, 1);
      rect(INK, 9, 3, 13, 13);
      rect(skin, 10, 7, 11, 8);
      rect(INK, 7, 2, 17, 6);
      rect(0x214061, 8, 3, 15, 3);
      rect(0xffd33d, 14, 3, 3, 3);
      rect(INK, 10, 9, 11, 2);
      rect(0x9af0ff, 11, 9, 2, 1);
      rect(0x9af0ff, 17, 9, 2, 1);
      rect(INK, 3, 16, 7, 9);
      rect(0xf4f7fb, 4, 17, 5, 6);
      rect(0xe44747, 5, 18, 3, 1);
      const y = raised ? 9 : 15;
      rect(INK, 22, y + 3, 6, 18 - y);
      rect(skin, 23, y + 4, 4, 16 - y);
      rect(INK, 21, y, 11, 6);
      rect(0x5cd88d, 22, y + 1, 9, 4);
      rect(0x18613a, 25, y + 2, 3, 2);
    });
  }

  (Object.keys(DISTRICTS) as DistrictId[]).forEach((id) => {
    createTexture(scene, `facade_${id}`, 96, 128, (g) => paintFacade(g, id));
    createTexture(scene, `stop_${id}`, 48, 68, (g) => paintStop(g, id));
    createPixelTexture(scene, `banner_${id}`, 104, 36, (ctx) => {
      ctx.fillStyle = '#0b101e';
      ctx.fillRect(0, 0, 104, 36);
      ctx.fillStyle = id === 'obras' ? '#ffb347' : id === 'pico' ? '#7ef0d4' : '#ffce78';
      ctx.fillRect(2, 2, 100, 32);
      ctx.fillStyle = '#0b101e';
      ctx.fillRect(6, 6, 92, 24);
    });
  });
}

export const DISTRICT_TEXTURE_KEYS = [
  'minibus_cone',
  'minibus_police',
  'minibus_light_red',
  'minibus_light_yellow',
  'minibus_light_green',
  'minibus_bill',
  'cop_corrupt',
  'cop_offer',
  'facade_fiscal',
  'facade_obras',
  'facade_pico',
  'stop_fiscal',
  'stop_obras',
  'stop_pico',
  'banner_fiscal',
  'banner_obras',
  'banner_pico'
] as const;

export function districtTexturesReady(scene: Phaser.Scene): boolean {
  return DISTRICT_TEXTURE_KEYS.every((key) => scene.textures.exists(key));
}

export function drawDistrictScenery(
  scene: Phaser.Scene,
  config: MinibusLevelConfig,
  roadLeft: number,
  roadRight: number
): void {
  const signYs = [320, 720, 1120, 1520, 1920, 2320, 2720, 3120];
  const stopYs: number[] = [];
  for (let y = 480; y < config.worldHeight - 80; y += 640) {
    if (signYs.some((signY) => Math.abs(signY - y) < 90)) continue;
    stopYs.push(y);
  }
  const bannerYs = config.sectors.map((sector) => Math.min(config.worldHeight - 70, sector.startY - 36));
  for (let y = 96; y < config.worldHeight - 40; y += 128) {
    if (stopYs.some((stopY) => Math.abs(stopY - y) < 80)) continue;
    if (bannerYs.some((bannerY) => Math.abs(bannerY - y) < 70)) continue;
    if (signYs.some((signY) => Math.abs(signY - y) < 70)) continue;
    const id = districtAt(config, y);
    scene.add.image(48, y, `facade_${id}`).setDepth(-21);
    scene.add.image(912, y, `facade_${id}`).setDepth(-21);
  }
  for (const y of stopYs) {
    const id = districtAt(config, y);
    const left = Math.floor(y / 640) % 2 === 0;
    scene.add.image(left ? 52 : 908, y, `stop_${id}`).setDepth(-16);
  }
  config.sectors.forEach((sector, index) => {
    const id: DistrictId = index === 0 ? 'fiscal' : index === 1 ? 'obras' : 'pico';
    const y = Math.min(config.worldHeight - 70, sector.startY - 36);
    scene.add.image(roadRight + 58, y, `banner_${id}`).setDepth(-15);
    scene.add
      .text(roadRight + 58, y, DISTRICTS[id].sign, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffe7a8'
      })
      .setOrigin(0.5)
      .setDepth(-14);
    scene.add.rectangle(roadLeft, sector.startY, 8, 28, DISTRICTS[id].accent, 0.95).setDepth(-15);
  });
}
