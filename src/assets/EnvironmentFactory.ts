import Phaser from 'phaser';
import type { LevelDefinition } from '../types/game';

const TAX_SIGNS = [
  'VENTANILLA 1: CERRADA',
  'SAQUE FICHA AQUÍ',
  'FOTOCOPIA A COLOR',
  'SISTEMA CAÍDO',
  'VUELVA MAÑANA',
  'RECAUDACIÓN FISCAL',
  'FORMULARIO 200-V3',
  'SIN ATENCIÓN 12:00-14:30'
];

const REGISTRY_SIGNS = [
  'ARCHIVO CENTRAL',
  'FOLIO OBSERVADO',
  'SELLO PENDIENTE',
  'TRAIGA TESTIMONIO',
  'DERECHOS REALES',
  'REGISTRO EN TRÁMITE'
];

/**
 * Renders a layered parallax bureaucratic office background so speedrun velocity
 * feels crisp and each institution has distinct atmosphere.
 */
export function buildLevelBackground(scene: Phaser.Scene, level: LevelDefinition): void {
  const isTax = level.id === 'impuestos';
  const farTint = isTax ? 0x1a2232 : 0x1f1933;
  const midTint = isTax ? 0x20293a : 0x261f3d;
  const lightTint = isTax ? 0xd29922 : 0xa371f7;

  // Layer 1 (Far parallax): architectural wall panels & frosted tall windows
  const far = scene.add.graphics().setDepth(-30).setScrollFactor(0.18, 0.08);
  far.fillStyle(farTint, 1);
  for (let x = 0; x < 1800; x += 220) {
    far.fillRect(x, 26, 180, 480);
    // Frosted window panes
    far.fillStyle(0x273449, 0.55);
    far.fillRoundedRect(x + 22, 64, 136, 190, 6);
    far.lineStyle(2, 0x111722, 0.7);
    far.lineBetween(x + 90, 64, x + 90, 254);
    far.lineBetween(x + 22, 158, x + 158, 158);
    // Ceiling fluorescent tube
    far.fillStyle(lightTint, 0.35);
    far.fillRect(x + 36, 36, 108, 5);
    far.fillStyle(0xe6edf3, 0.65);
    far.fillRect(x + 42, 37, 96, 3);
    far.fillStyle(farTint, 1);
  }

  // Layer 2 (Mid parallax): filing cabinets, service counters, clocks & pillars
  const mid = scene.add.graphics().setDepth(-20).setScrollFactor(0.42, 0.15);
  for (let x = 60; x < 2100; x += 280) {
    // Concrete pillar
    mid.fillStyle(midTint, 0.95);
    mid.fillRect(x, 0, 34, 540);
    mid.fillStyle(0x0d1117, 0.35);
    mid.fillRect(x + 28, 0, 6, 540);

    // Bureaucratic filing cabinet bank
    const cabX = x + 62;
    const cabY = 330;
    mid.fillStyle(0x2b3342, 0.92);
    mid.fillRoundedRect(cabX, cabY, 74, 162, 4);
    mid.lineStyle(1, 0x3b4659, 0.9);
    for (let row = 0; row < 4; row++) {
      const ry = cabY + 10 + row * 37;
      mid.strokeRect(cabX + 8, ry, 58, 29);
      mid.fillStyle(lightTint, 0.8);
      mid.fillRect(cabX + 29, ry + 11, 16, 4);
    }

    // Service counter window glass
    const winX = x + 154;
    mid.fillStyle(0x161d29, 0.9);
    mid.fillRoundedRect(winX, 340, 104, 152, 4);
    mid.fillStyle(0x30415d, 0.4);
    mid.fillRect(winX + 10, 354, 84, 58);
    mid.fillStyle(lightTint, 0.45);
    mid.fillRect(winX + 10, 418, 84, 5);

    // Wall clock
    const clkX = x + 196;
    const clkY = 232;
    mid.fillStyle(0x0d1117, 0.8);
    mid.fillCircle(clkX, clkY, 18);
    mid.lineStyle(2, lightTint, 0.75);
    mid.strokeCircle(clkX, clkY, 18);
    mid.lineStyle(2, 0xe6edf3, 0.85);
    mid.lineBetween(clkX, clkY, clkX, clkY - 10);
    mid.lineBetween(clkX, clkY, clkX + 8, clkY + 3);
  }

  // Satirical bureaucratic signs in mid-parallax
  const signs = isTax ? TAX_SIGNS : REGISTRY_SIGNS;
  signs.forEach((label, idx) => {
    const sx = 210 + idx * 280;
    const sy = 152 + (idx % 2) * 34;
    const boxW = Math.max(146, label.length * 7.6 + 18);
    const panel = scene.add
      .rectangle(sx, sy, boxW, 24, 0x0d1117, 0.78)
      .setStrokeStyle(1, lightTint, 0.75)
      .setDepth(-15)
      .setScrollFactor(0.42, 0.15);
    void panel;
    scene.add
      .text(sx, sy, label, {
        fontSize: '10px',
        fontStyle: 'bold',
        color: isTax ? '#f0c66c' : '#d2a8ff'
      })
      .setOrigin(0.5)
      .setDepth(-14)
      .setScrollFactor(0.42, 0.15);
  });

  // Boss arena ominous architectural frame in world coordinates
  const arenaX = level.boss.arenaLeftX;
  const arenaG = scene.add.graphics().setDepth(-10);
  arenaG.fillStyle(0xf85149, 0.06);
  arenaG.fillRect(arenaX, 0, level.boss.arenaRightX - arenaX, level.worldHeight);
  arenaG.lineStyle(2, 0xf85149, 0.4);
  arenaG.lineBetween(arenaX, 0, arenaX, level.worldHeight);

  scene.add
    .text(arenaX + 440, 62, `⚠ DESPACHO FINAL: ${level.boss.name} ⚠`, {
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ff7b72',
      backgroundColor: '#1a1114',
      padding: { x: 10, y: 4 }
    })
    .setOrigin(0.5)
    .setDepth(-9);
}
