import type Phaser from 'phaser';

type Graphics = Phaser.GameObjects.Graphics;

// El arco de prision.webp mide 320 px de ancho a resolución de juego (960 × 540).
export function drawPortcullis(g: Graphics, drop: number): void {
  g.clear();
  const bottom = 391 - (1 - drop) * 335;
  for (let col = -6; col <= 6; col++) {
    const x = 480 + col * 24;
    const top = 65 + 143 * (1 - Math.sqrt(1 - (col / 6.65) ** 2));
    const length = bottom - top - 19;
    if (length < 0) continue;
    g.fillStyle(0x060f20).fillRect(x - 5, top, 10, length + 3);
    g.fillStyle(0x243047).fillRect(x - 4, top, 4, length);
    g.fillStyle(0x799eb7).fillRect(x - 4, top, 1, length);
    g.fillStyle(0x060f20).fillTriangle(x - 9, bottom - 20, x + 9, bottom - 20, x, bottom);
    g.fillStyle(0x32445e).fillTriangle(x - 7, bottom - 19, x, bottom - 19, x, bottom - 2);
    g.fillStyle(0x0a1425).fillRect(x - 7, bottom - 27, 14, 6);
    g.fillStyle(0x516981).fillRect(x - 7, bottom - 27, 14, 1);
  }
  for (const offset of [42, 161, 262]) {
    const y = bottom - offset;
    if (y < 73) continue;
    const half = y > 208 ? 160 : 166 * Math.sqrt(1 - ((208 - y) / 143) ** 2);
    g.fillStyle(0x091223).fillRect(480 - half, y, half * 2, 15);
    g.fillStyle(0x202e46).fillRect(480 - half, y + 2, half * 2, 9);
    g.fillStyle(0x577597).fillRect(480 - half, y, half * 2, 2);
    for (let col = -6; col <= 6; col++) {
      if (Math.abs(col * 24) > half - 4) continue;
      const x = 480 + col * 24;
      g.fillStyle(0x0e172a).fillCircle(x, y + 7, 4);
      g.fillStyle(0x627489).fillCircle(x - 1, y + 6, 2);
    }
  }
}

export function drawWind(g: Graphics, t: number, mouthX: number, mouthY: number): void {
  // Las ondas pasan por detrás del Ciudadano. La segunda ráfaga levanta los papeles del suelo.
  for (let i = 0; i < 5; i++) {
    const age = (t - i * 0.14) / 0.44;
    if (age < 0 || age > 1) continue;
    g.lineStyle(2 + 9 * (1 - age), 0xffdfa3, 0.42 * (1 - age));
    g.beginPath();
    g.arc(mouthX, mouthY, 16 + age * 560, 2.42, 3.59);
    g.strokePath();
  }
  for (let i = 0; i < 27; i++) {
    const a = t - (i % 8) * 0.051;
    if (a < 0) continue;
    const x = 575 - (i * 67 % 350) - a * (380 + i * 43 % 510);
    const y = 437 - a * (250 + (i * 119 % 720)) + 550 * a * a;
    if (x < -30 || y > 452) continue;
    const angle = i + a * (10 + i % 9);
    const u = 10 * Math.cos(angle), v = 10 * Math.sin(angle);
    const flutter = 0.7 * Math.sin(angle * 1.3);
    const dx = -v * flutter, dy = u * flutter;
    g.fillStyle(0xffecc6, 0.91).fillPoints([
      { x: x - u + dx, y: y - v + dy }, { x: x + u + dx, y: y + v + dy },
      { x: x + u - dx, y: y + v - dy }, { x: x - u - dx, y: y - v - dy }
    ], true);
    g.lineStyle(2, 0xaa3640).lineBetween(x - u * 0.7, y - v * 0.7, x + u * 0.4, y + v * 0.4);
  }
}

export function drawImpactSparks(g: Graphics, x: number, y: number, age: number): void {
  if (age > 1) return;
  for (let i = 0; i < 30; i++) {
    const speed = (i * 57 % 193) - 96;
    const px = x + speed * age;
    const py = y - (45 + i * 79 % 133) * age + 163 * age * age;
    if (py < y) g.fillStyle(i % 2 ? 0xffad48 : 0xffe2ac, 1 - age).fillRect(px, py, 3, 4);
  }
}
