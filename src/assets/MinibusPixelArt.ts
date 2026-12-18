import type Phaser from 'phaser';
import { PLAYER_SHEET_KEY } from '../entities/PlayerAnims';
import { createPixelTexture, createTexture } from './WorldTextures';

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

/** Minibuses de línea. El letrero del techo permite distinguirlos también sin color. */
export function paintTrufi(ctx: Canvas, route: '21' | '42') {
  const p = pixels(ctx);
  const [body, shade, edge] = route === '21'
    ? ['#e54c42', '#8d283a', '#ff9d65'] : ['#1aa78d', '#115168', '#73edc2'];
  p(ink, 5, 0, 22, 48);
  p(ink, 3, 2, 26, 44);
  for (const x of [1, 28]) {
    for (const y of [8, 33]) p(ink, x, y, 3, 10);
  }
  p(shade, 4, 3, 24, 42);
  p(body, 5, 2, 22, 42);
  p(edge, 6, 1, 20, 2);
  p(cream, 5, 5, 22, 34);
  p(ink, 6, 6, 20, 11);
  p('#26415d', 7, 7, 18, 9);
  // Conductor, acompañante y reflejos del parabrisas.
  for (const x of [9, 19]) {
    p(ink, x, 11, 5, 5);
    p('#ce8550', x + 1, 12, 3, 3);
    p('#4e322c', x, 11, 5, 2);
  }
  p('#5198b9', 7, 7, 18, 2);
  for (let i = 0; i < 4; i++) p('#90d2d6', 23 - i, 7 + i, 1, 2);
  for (const x of [0, 28]) {
    p(ink, x, 13, 4, 5);
    p(body, x + 1, 14, 2, 2);
  }
  for (const x of [5, 23]) {
    p(cream, x, 3, 4, 2);
    p(ink, x, 17, 4, 19);
    for (const y of [18, 24, 30]) {
      p('#386581', x + 1, y, 2, 5);
      p('#7bb6c7', x + 1, y, 1, 3);
    }
    p(gold, x, 36, 4, 2);
    p(ink, x, 42, 4, 4);
    p('#ff5445', x, 42, 4, 2);
    p(gold, x, 44, 4, 1);
  }
  p(body, 9, 17, 14, 20);
  for (const x of [10, 13, 16, 19]) p(edge, x, 18, 1, 18);
  for (const y of [19, 34]) p(ink, 8, y, 16, 1);
  p(ink, 7, 21, 18, 12);
  p('#182137', 8, 22, 16, 10);
  const digits = {
    '1': ['010', '110', '010', '010', '111'],
    '2': ['111', '001', '111', '100', '111'],
    '4': ['101', '101', '111', '001', '001']
  };
  const number = route === '21' ? [digits[2], digits[1]] : [digits[4], digits[2]];
  number.forEach((rows, n) => rows.forEach((row, y) => {
    for (let x = 0; x < 3; x++) if (row[x] === '1') p(gold, 9 + n * 8 + x * 2, 22 + 2 * y, 2, 2);
  }));
  p(ink, 6, 37, 20, 5);
  p('#355978', 7, 38, 18, 3);
  p('#92c8d8', 8, 38, 11, 1);
  p(cream, 13, 43, 6, 2);
  p('#8796ac', 6, 46, 20, 1);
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

/** Chofer con gorra y casaca de la línea 21. Mira al Ciudadano desde la derecha. */
export function generateRival(scene: Phaser.Scene) {
  for (const pose of ['guard', 'punch', 'hurt']) {
    createTexture(scene, `driver_${pose}`, 56, 52, g => {
      const p = (color: number, x: number, y: number, w: number, h: number) =>
        g.fillStyle(color).fillRect(x * 2, y * 2, w * 2, h * 2);
      const ink = 0x0e1123, red = 0xd8443a, skin = 0xe79759;
      const lean = pose === 'punch' ? -2 : pose === 'hurt' ? 2 : 0;
      for (const x of [9, 17]) {
        p(ink, x, 16, 6, 9);
        p(0x345379, x + 1, 17, 4, 6);
        p(ink, x - 2, 23, 8, 3);
        p(0xcdd2d3, x - 1, 24, 6, 1);
      }
      const x = 9 + lean;
      p(ink, x, 9, 14, 10);
      p(red, x + 1, 10, 12, 8);
      p(0xffc044, x + 1, 16, 12, 1);
      p(0xffedcc, x + 4, 11, 3, 5);
      p(ink, x + 1, 1, 11, 10);
      p(ink, x, 3, 13, 6);
      p(skin, x + 1, 4, 9, 5);
      p(0xb3633c, x + 9, 6, 2, 3);
      p(0x353140, x + 1, 5, 7, 2);
      p(0x97e6fa, x + 2, 5, 2, 1);
      p(ink, x + 1, 8, 5, 1);
      p(red, x + 3, 0, 7, 3);
      p(0xff7045, x - 2, 3, 12, 1);
      p(0xffdd76, x + 4, 1, 3, 2);
      for (const front of [false, true]) {
        const hand = front && pose === 'punch' ? 0 : x + (front ? -3 : 6);
        const y = front ? 10 : 12;
        p(ink, hand, y, x + (front ? 4 : 13) - hand, 5);
        p(0xa62d36, hand + 1, y + 1, x + (front ? 2 : 11) - hand, 3);
        p(skin, hand + 1, y + 1, 4, 3);
        p(0xffce90, hand + 1, y + 1, 3, 1);
      }
    });
  }
}
