import { generateStreetSprites, paintTrufi, generateRival } from './MinibusPixelArt';
import type Phaser from 'phaser';
import { createPixelTexture, createTexture } from './WorldTextures';

/**
 * Texturas procedurales del Nivel 5 (Tránsito Vertical — Minibús del Ciudadano):
 * minibús, semáforos de carril, conos de desvío, retén policial y recibos.
 */
export function generateMinibusTextures(scene: Phaser.Scene): void {
  generateStreetSprites(scene);
  generateRival(scene);
  generatePedestrians(scene);
  for (const route of ['21', '42'] as const) {
    createPixelTexture(scene, `trufi_${route}`, 64, 96, ctx => paintTrufi(ctx, route));
  }
  createTexture(scene, 'trufi_indicator', 40, 28, g => {
    g.fillStyle(0x0b101e).fillRect(2, 0, 36, 28).fillRect(0, 2, 40, 24);
    for (const x of [5, 19]) {
      for (let i = 0; i < 5; i++) {
        const offset = x + (2 - Math.abs(2 - i)) * 4;
        g.fillStyle(0xfa922b).fillRect(offset, 4 + 4 * i, 8, 4);
        g.fillStyle(0xffed84).fillRect(offset + 2, 4 + 4 * i, 6, 2);
      }
    }
  });
  generateCheckpoint(scene);
  generateRoadTiles(scene);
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
    g.fillStyle(0x0d1117, 0.55);
    g.fillEllipse(16, 31, 28, 8);
    g.fillStyle(0xf0883e, 1);
    g.fillTriangle(3, 30, 16, 1, 29, 30);
    g.fillStyle(0xfff5cc, 1);
    g.fillRect(10, 10, 12, 4);
    g.fillRect(9, 18, 14, 4);
    g.fillStyle(0xffffff, 0.55);
    g.fillTriangle(13, 12, 16, 3, 17, 12);
    g.fillStyle(0x0d1117, 1);
    g.fillRoundedRect(2, 28, 28, 7, 2);
    g.lineStyle(2, 0xffd33d, 0.95);
    g.strokeRect(2, 28, 28, 7);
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
    g.fillStyle(0x0d1117, 0.9);
    g.fillCircle(19, 19, 18);
    g.fillStyle(0xf85149, 0.3);
    g.fillCircle(19, 19, 17);
    g.fillStyle(0xf85149, 0.75);
    g.fillCircle(19, 19, 12);
    g.fillStyle(0xffb3ad, 1);
    g.fillCircle(19, 19, 6);
    g.fillStyle(0xffffff, 0.85);
    g.fillCircle(15, 15, 2.5);
  });

  createTexture(scene, 'minibus_light_yellow', 38, 38, (g) => {
    g.fillStyle(0x0d1117, 0.9);
    g.fillCircle(19, 19, 18);
    g.fillStyle(0xffd33d, 0.3);
    g.fillCircle(19, 19, 17);
    g.fillStyle(0xffd33d, 0.75);
    g.fillCircle(19, 19, 12);
    g.fillStyle(0xfff5cc, 1);
    g.fillCircle(19, 19, 6);
    g.fillStyle(0xffffff, 0.85);
    g.fillCircle(15, 15, 2.5);
  });

  createTexture(scene, 'minibus_light_green', 38, 38, (g) => {
    g.fillStyle(0x0d1117, 0.9);
    g.fillCircle(19, 19, 18);
    g.fillStyle(0x3fb950, 0.3);
    g.fillCircle(19, 19, 17);
    g.fillStyle(0x3fb950, 0.75);
    g.fillCircle(19, 19, 12);
    g.fillStyle(0xb7f7c2, 1);
    g.fillCircle(19, 19, 6);
    g.fillStyle(0xffffff, 0.85);
    g.fillCircle(15, 15, 2.5);
  });
}

/** Baldosas repetibles, con los bordes de advertencia fuera de las huellas del bus. */
function generateRoadTiles(scene: Phaser.Scene) {
  for (const kind of ['calamina', 'asphalt']) {
    createTexture(scene, kind, 128, 64, g => {
      g.fillStyle(0x111722).fillRect(0, 0, 128, 64);
      if (kind === 'calamina') {
        for (let y = 0; y < 64; y += 16) {
          g.fillStyle(0x46566e).fillRect(10, y, 108, 14);
          g.fillStyle(0x869ab1).fillRect(10, y + 2, 108, 6);
          g.fillStyle(0xc9d9dd).fillRect(10, y + 2, 108, 2);
          g.fillStyle(0x26364a).fillRect(10, y + 12, 108, 2);
          for (const x of [16, 106]) {
            g.fillStyle(0x203346).fillRect(x, y + 4, 6, 6);
            g.fillStyle(0xe4edf5).fillRect(x, y + 4, 4, 2);
          }
        }
      } else {
        g.fillStyle(0x70412e).fillRect(10, 0, 108, 64);
        // Losas desiguales y piedra suelta, sin aleatoriedad entre reinicios.
        for (const [x, y, w, h] of [
          [10, 0, 30, 24], [44, 0, 34, 10], [88, 0, 30, 34], [40, 16, 32, 20],
          [12, 30, 20, 32], [34, 44, 24, 18], [66, 40, 30, 22], [104, 44, 14, 18]
        ]) {
          g.fillStyle(0x141923).fillRect(x, y, w, h);
          g.fillStyle(0x495463).fillRect(x, y, w - 4, h - 4);
          g.fillStyle(0x838b90).fillRect(x, y, w - 6, 2);
        }
        for (const [x, y] of [[16, 24], [34, 32], [56, 38], [74, 20], [80, 28], [98, 44]]) {
          g.fillStyle(0xd69057).fillRect(x, y, 6, 4);
        }
      }
      for (const x of [0, 120]) {
        for (let y = 0; y < 64; y += 16) g.fillStyle(0xffba42).fillRect(x, y, 8, 8);
      }
    });
  }
}

function generateCheckpoint(scene: Phaser.Scene) {
  createTexture(scene, 'minibus_bill', 34, 20, g => {
    g.fillStyle(0x093924).fillRect(0, 0, 34, 20);
    g.fillStyle(0x91ffa1).fillRect(2, 2, 30, 16);
    g.fillStyle(0x197547).fillRect(12, 5, 10, 10).fillRect(4, 8, 4, 4).fillRect(26, 8, 4, 4);
  });
  const ink = 0x090f20;
  const navy = 0x214061;
  const vest = 0xa5d93c;
  const skin = 0xe9a066;
  const gold = 0xffc938;
  const white = 0xf2f8ff;
  for (const raised of [false, true]) {
    createTexture(scene, raised ? 'cop_offer' : 'cop_corrupt', 64, 64, g => {
      const rect = (color: number, x: number, y: number, w: number, h: number) =>
        g.fillStyle(color).fillRect(x * 2, y * 2, w * 2, h * 2);
      // Botas, pantalón azul y chaleco de tránsito con bandas reflectantes.
      rect(ink, 7, 28, 8, 3);
      rect(ink, 16, 28, 8, 3);
      rect(ink, 8, 15, 15, 14);
      rect(navy, 10, 24, 4, 5);
      rect(navy, 17, 24, 4, 5);
      rect(vest, 9, 16, 13, 7);
      rect(white, 9, 20, 13, 2);
      rect(navy, 14, 16, 3, 7);
      rect(gold, 14, 23, 3, 1);
      // Gorra, escudo y lentes oscuros.
      rect(ink, 9, 3, 13, 13);
      rect(skin, 10, 7, 11, 8);
      rect(ink, 7, 2, 17, 6);
      rect(navy, 8, 3, 15, 3);
      rect(gold, 14, 3, 3, 3);
      rect(ink, 10, 9, 11, 2);
      rect(ink, 11, 11, 3, 1);
      rect(ink, 17, 11, 3, 1);
      rect(0x94eaff, 11, 9, 2, 1);
      rect(0x94eaff, 17, 9, 2, 1);
      rect(ink, 14, 13, 5, 1);
      // Libreta de multas y billete extendido.
      rect(ink, 3, 16, 7, 9);
      rect(white, 4, 17, 5, 6);
      rect(0xe44747, 5, 18, 3, 1);
      rect(navy, 5, 20, 3, 1);
      rect(skin, 8, 21, 3, 3);
      const y = raised ? 10 : 15;
      rect(ink, 22, y + 3, 6, 18 - y);
      rect(skin, 23, y + 4, 4, 16 - y);
      rect(ink, 21, y, 11, 6);
      rect(0x5cd88d, 22, y + 1, 9, 4);
      rect(0x18613a, 25, y + 2, 3, 2);
    });
  }
  createTexture(scene, 'minibus_barrier', 112, 46, g => {
    for (const x of [10, 88]) {
      g.fillStyle(ink).fillRect(x, 4, 14, 38).fillRect(x - 6, 38, 26, 8);
      g.fillStyle(0x8599a8).fillRect(x + 4, 6, 6, 32);
      g.fillStyle(gold).fillRect(x + 2, 0, 10, 8);
    }
    g.fillStyle(ink).fillRect(0, 10, 112, 22);
    g.fillStyle(white).fillRect(2, 12, 108, 16);
    g.fillStyle(0xdf3941);
    for (let x = 2; x < 90; x += 21) {
      for (let i = 0; i < 8; i++) g.fillRect(x + 14 - i * 2, 12 + i * 2, 10, 2);
    }
  });
}

function generatePedestrians(scene: Phaser.Scene) {
  createTexture(scene, 'pedestrian_red', 30, 50, g => {
    g.fillStyle(0x121926).fillRect(12, 20, 6, 30).fillRect(0, 0, 30, 34);
    g.fillStyle(0xff4849).fillRect(12, 4, 6, 6).fillRect(8, 12, 14, 10);
    for (const x of [10, 16]) g.fillRect(x, 22, 4, 8);
  });
  for (let i = 0; i < 2; i++) {
    for (let step = 0; step < 2; step++) {
      createTexture(scene, `walker_${i}_${step}`, 36, 48, g => {
        const ink = 0x0b101e;
        const coat = i ? 0x3fbdab : 0xffaa38;
        for (const side of [-1, 1]) {
          const x = 14 + side * (step ? 8 : 4);
          g.fillStyle(ink).fillRect(x, 32, 8, 14).fillRect(x, 42, 12, 6);
          g.fillStyle(0x45618c).fillRect(x + 2, 34, 4, 8);
          g.fillStyle(0xffeabd).fillRect(x + 4, 44, 6, 2);
        }
        g.fillStyle(ink).fillRect(6, 16, 22, 20).fillRect(2, 20, 8, 12);
        g.fillStyle(0xa14e44).fillRect(4, 22, 6, 8);
        g.fillStyle(coat).fillRect(10, 18, 16, 14);
        g.fillStyle(0xffed9e).fillRect(10, 22, 16, 4);
        const arm = step ? 8 : 18;
        g.fillStyle(ink).fillRect(arm, 24, 12, 8);
        g.fillStyle(0xf2af73).fillRect(arm + 2, 26, 8, 4);
        g.fillStyle(ink).fillRect(8, 2, 20, 18).fillRect(6, 6, 24, 10);
        g.fillStyle(0xe6a36c).fillRect(14, 8, 12, 10);
        g.fillStyle(ink).fillRect(22, 10, 2, 4);
        g.fillStyle(i ? 0xeb5367 : 0x4d79c2).fillRect(10, 2, 16, 4).fillRect(8, 6, 24, 4);
        g.fillStyle(0xffedbc).fillRect(12, 2, 6, 2);
      });
    }
  }
}
