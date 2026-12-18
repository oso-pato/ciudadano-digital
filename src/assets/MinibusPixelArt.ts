import type Phaser from 'phaser';
import { PLAYER_SHEET_KEY } from '../entities/PlayerAnims';
import { createPixelTexture } from './WorldTextures';

type Canvas = CanvasRenderingContext2D;
const ink = '#0b101e';
const cream = '#ffefd0';
const gold = '#ffc344';

function pixels(ctx: Canvas) {
  return (color: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(x * 2, y * 2, w * 2, h * 2);
  };
}

export const BUS_FRAMES = ['minibus', 'minibus_roll', 'minibus_turbo', 'minibus_hit', 'minibus_skid'] as const;

function paintBus(ctx: Canvas, driver: CanvasImageSource | undefined, frame: number) {
  const p = pixels(ctx);
  const turbo = frame === 2;
  const hit = frame === 3;
  const skid = frame === 4;
  const body = hit ? '#ba3b42' : '#255aaf';
  const trim = turbo ? '#69ffed' : gold;
  // Silueta, neumáticos y reflejos escalonados de la carrocería.
  p(ink, 6, 0, 20, 47);
  p(ink, 4, 1, 24, 47);
  p(ink, 3, 3, 26, 43);
  for (const side of [1, 28]) {
    for (const y of [8, 34]) {
      p(ink, side, y, 3, 9);
      p('#42516a', side + 1, y + 2 + frame % 2, 1, 4);
    }
  }
  p(body, 4, 4, 24, 40);
  p('#97b5ce', 5, 2, 22, 41);
  p(cream, 7, 1, 18, 39);
  p('#fff9e8', 5, 4, 20, 33);
  p(ink, 6, 5, 20, 15);
  p('#214165', 7, 6, 18, 13);
  p('#386088', 7, 6, 18, 3);
  for (let i = 0; i < 5; i++) p('#78b4cc', 23 - i, 7 + i, 1, 2);
  if (driver) {
    // Cabeza y hombros del primer cuadro de Ciudadano Digital, en escala nativa.
    ctx.drawImage(driver, 14, 4, 24, 26, 14, 12, 24, 26);
  } else {
    p(ink, 10, 9, 6, 7);
    p('#d88b54', 11, 11, 5, 4);
  }
  // Visor translúcido sobre el rostro del cuadro original.
  p('#0c1b32', 10, 11, 8, 3);
  p('#20cadf', 11, 11, 7, 2);
  p('#b7ffff', 12, 11, 2, 1);
  p('#068699', 15, 12, 2, 1);
  p('#43f9fa', 10, 7, 6, 1);
  for (const x of [0, 28]) {
    p(ink, x, 14, 4, 5);
    p('#7f9fba', x + 1, 15, 2, 2);
  }
  for (const x of [5, 23]) {
    p(trim, x, 2, 4, 2);
    p('#ffffff', x + 1, 2, 2, 1);
    p(ink, x, 21, 4, 16);
    p('#37618a', x + 1, 22, 2, 13);
    p(ink, x, 28, 4, 1);
  }
  for (const x of [4, 26]) {
    p('#da3549', x, 19, 2, 19);
    p(trim, x, 28, 2, 4);
  }
  if (skid) {
    for (const x of [0, 29]) {
      p('#ffd33d', x, 35, 3, 3);
      p('#fff1b0', x, 40, 2, 2);
      p('#ff9840', x + 1, 44, 2, 3);
    }
  }
  // Techo acanalado, portaequipajes y franja tricolor.
  p(body, 9, 20, 14, 17);
  for (let i = 10; i < 23; i += 3) p('#5689ca', i, 21, 1, 15);
  for (const y of [22, 34]) p(ink, 8, y, 16, 1);
  p(ink, 11, 24, 10, 9);
  p('#ec4946', 12, 25, 8, 2);
  p(gold, 12, 27, 8, 2);
  p('#2fbd82', 12, 29, 8, 3);
  p('#123050', 6, 37, 20, 5);
  p('#4779a3', 7, 38, 17, 1);
  p(body, 5, 42, 22, 3);
  p(trim, 13, 43, 6, 2);
  p('#8497af', 6, 45, 20, 1);
  for (const x of [5, 23]) {
    p(hit ? '#ffeded' : skid ? '#ffb42c' : '#fa404c', x, 42, 4, 2);
    p(turbo ? trim : '#ff9b43', x, 44, 4, 1);
    if (turbo) p(trim, x + 1, 46, 2, 2);
  }
}

function paintTaxi(ctx: Canvas) {
  const p = pixels(ctx);
  p(ink, 4, 0, 19, 40);
  p(ink, 2, 2, 23, 36);
  p('#c56c23', 3, 3, 21, 34);
  p(gold, 4, 2, 19, 34);
  p('#ffe596', 5, 3, 16, 2);
  p(ink, 4, 8, 19, 24);
  p('#2e5876', 5, 9, 17, 6);
  p('#6fb6ca', 6, 9, 11, 1);
  p('#284964', 6, 28, 15, 3);
  p(gold, 6, 16, 15, 11);
  for (let i = 0; i < 7; i++) p(ink, 7 + i * 2, 19 + i % 2 * 2, 2, 2);
  for (const x of [3, 20]) {
    p(cream, x, 2, 4, 2);
    p('#ef3947', x, 36, 4, 2);
    p(ink, x === 3 ? 0 : 24, 13, 3, 4);
  }
  p(cream, 11, 35, 5, 2);
}

function paintHole(ctx: Canvas, oil: boolean) {
  const p = pixels(ctx);
  const rim = oil ? '#b479ee' : '#edb552';
  const rows = [[14, 29], [8, 36], [5, 42], [2, 46], [5, 44], [3, 41], [9, 32], [16, 19]];
  rows.forEach(([x, w], i) => p(rim, x, i * 3 + 1, w, 3));
  rows.forEach(([x, w], i) => p(ink, x + 2, i * 2 + 5, w - 4, 3));
  if (oil) {
    p('#543889', 9, 10, 29, 5);
    p('#80ecee', 14, 9, 10, 2);
    p('#f497df', 27, 15, 8, 2);
  } else {
    p('#734b37', 10, 7, 31, 3);
    p('#563e39', 7, 10, 28, 2);
    for (const [x, y] of [[1, 5], [8, 18], [43, 19], [37, 2], [17, 9], [31, 14]]) {
      p('#858b93', x, y, 5, 3);
      p('#ccc2aa', x, y, 3, 1);
    }
  }
}

export function generateStreetSprites(scene: Phaser.Scene) {
  const source = scene.textures.exists(PLAYER_SHEET_KEY)
    ? scene.textures.get(PLAYER_SHEET_KEY).getSourceImage() : undefined;
  const driver = source instanceof HTMLImageElement ? source : undefined;
  BUS_FRAMES.forEach((key, i) =>
    createPixelTexture(scene, key, 64, 96, ctx => paintBus(ctx, driver, i)));
  createPixelTexture(scene, 'taxi', 54, 80, paintTaxi);
  createPixelTexture(scene, 'oil', 102, 50, ctx => paintHole(ctx, true));
  createPixelTexture(scene, 'pothole', 102, 50, ctx => paintHole(ctx, false));
  createPixelTexture(scene, 'PACEÑA', 40, 66, ctx => paintBottle(ctx, false));
  createPixelTexture(scene, 'HUARI', 40, 66, ctx => paintBottle(ctx, true));
}

function paintBottle(ctx: Canvas, huari: boolean) {
  const p = pixels(ctx);
  const glass = huari ? '#186650' : '#91441e';
  const edge = huari ? '#104336' : '#542516';
  const shine = huari ? '#8ce3a7' : '#ffa941';
  const label = huari ? '#174638' : '#be292f';
  p(ink, 6, 0, 8, 10);
  p(ink, 4, 9, 12, 3);
  p(ink, 2, 11, 16, 21);
  p(ink, 3, 31, 14, 2);
  p(edge, 7, 2, 6, 12);
  p(glass, 7, 2, 4, 10);
  p(gold, 6, 1, 8, 2);
  p(cream, 5, 1, 9, 2);
  p('#ffffff', 7, 0, 4, 2);
  p(cream, 6, 3, 2, 3);
  p(cream, 14, 0, 1, 1);
  p(shine, 8, 4, 1, 5);
  p(glass, 5, 10, 10, 4);
  p(edge, 3, 12, 14, 19);
  p(glass, 3, 12, 11, 18);
  p(shine, 4, 13, 2, 15);
  p(gold, 3, 15, 14, 12);
  p(label, 3, 16, 14, 10);
  p(cream, 7, 17, 2, 8);
  p(cream, 9, 20, 4, 2);
  p(cream, 12, 17, 2, huari ? 8 : 4);
  if (!huari) p(cream, 8, 17, 5, 1);
}
