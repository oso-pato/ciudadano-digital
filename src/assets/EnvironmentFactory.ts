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

const TRANSIT_SIGNS = [
  'PARE: LUZ ROJA',
  'FOTOMULTA ACTIVA',
  'CONO DE OBRA',
  'RADAR 360°',
  'PEAJE ELECTRÓNICO',
  'SIN LICENCIA NO HAY PASO'
];

const CUSTOMS_SIGNS = [
  'ADUANA NACIONAL',
  'DECLARE MERCANCÍA',
  'RETENIDO POR REVISIÓN',
  'ARANCEL PENDIENTE',
  'SIN FACTURA NO PASA',
  'ZONA PRIMARIA'
];

interface LevelTheme {
  farTint: number;
  midTint: number;
  lightTint: number;
  signTextColor: string;
  markerColor: string;
  signs: string[];
}

function getLevelTheme(level: LevelDefinition): LevelTheme {
  if (level.id === 'impuestos') {
    return {
      farTint: 0x1a2232,
      midTint: 0x20293a,
      lightTint: 0xd29922,
      signTextColor: '#f0c66c',
      markerColor: '#9e7c34',
      signs: TAX_SIGNS
    };
  }
  if (level.id === 'transito') {
    return {
      farTint: 0x12241d,
      midTint: 0x173026,
      lightTint: 0x3fb950,
      signTextColor: '#8ef0a5',
      markerColor: '#4f9e66',
      signs: TRANSIT_SIGNS
    };
  }
  if (level.id === 'aduana') {
    return {
      farTint: 0x14232c,
      midTint: 0x1b303c,
      lightTint: 0x2dd4bf,
      signTextColor: '#99f6e4',
      markerColor: '#2c8f86',
      signs: CUSTOMS_SIGNS
    };
  }
  return {
    farTint: 0x1f1933,
    midTint: 0x261f3d,
    lightTint: 0xa371f7,
    signTextColor: '#d2a8ff',
    markerColor: '#7c5aa8',
    signs: REGISTRY_SIGNS
  };
}

/**
 * Renders a layered parallax bureaucratic office background with living clocks,
 * subtle fluorescent flicker and speedrun sector markers.
 */
export function buildLevelBackground(scene: Phaser.Scene, level: LevelDefinition): void {
  const theme = getLevelTheme(level);
  const farTint = theme.farTint;
  const midTint = theme.midTint;
  const lightTint = theme.lightTint;

  // Layer 1 (Far parallax): architectural wall panels, windows & soft light beams
  const far = scene.add.graphics().setDepth(-30).setScrollFactor(0.18, 0.08);
  const flickerLights: Phaser.GameObjects.Rectangle[] = [];
  far.fillStyle(farTint, 1);
  for (let x = 0; x < 1800; x += 220) {
    far.fillRect(x, 26, 180, 480);
    far.fillStyle(0x273449, 0.55);
    far.fillRoundedRect(x + 22, 68, 136, 190, 6);
    far.lineStyle(2, 0x111722, 0.7);
    far.lineBetween(x + 90, 68, x + 90, 258);
    far.lineBetween(x + 22, 162, x + 158, 162);
    // Ceiling fluorescent fixture + soft volumetric cone
    far.fillStyle(lightTint, 0.35);
    far.fillRect(x + 36, 40, 108, 5);
    far.fillStyle(0xe6edf3, 0.7);
    far.fillRect(x + 42, 41, 96, 3);
    const beam = scene.add
      .rectangle(x + 90, 148, 132, 190, lightTint, 0.045)
      .setDepth(-29)
      .setScrollFactor(0.18, 0.08);
    flickerLights.push(beam);
    far.fillStyle(farTint, 1);
  }

  // Layer 2 (Mid parallax): filing cabinets, service counters, living wall clocks & pillars
  const mid = scene.add.graphics().setDepth(-20).setScrollFactor(0.42, 0.15);
  const clockCenters: Array<{ x: number; y: number }> = [];
  for (let x = 60; x < 2100; x += 280) {
    mid.fillStyle(midTint, 0.95);
    mid.fillRect(x, 0, 34, 540);
    mid.fillStyle(0x0d1117, 0.35);
    mid.fillRect(x + 28, 0, 6, 540);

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

    const winX = x + 154;
    mid.fillStyle(0x161d29, 0.9);
    mid.fillRoundedRect(winX, 340, 104, 152, 4);
    mid.fillStyle(0x30415d, 0.4);
    mid.fillRect(winX + 10, 354, 84, 58);
    mid.fillStyle(lightTint, 0.45);
    mid.fillRect(winX + 10, 418, 84, 5);

    const clkX = x + 196;
    const clkY = 232;
    mid.fillStyle(0x0d1117, 0.85);
    mid.fillCircle(clkX, clkY, 18);
    mid.lineStyle(2, lightTint, 0.75);
    mid.strokeCircle(clkX, clkY, 18);
    clockCenters.push({ x: clkX, y: clkY });
  }

  // Animated clock hands + subtle fluorescent pulse (cleaned on SHUTDOWN)
  const handsGraphics = scene.add.graphics().setDepth(-19).setScrollFactor(0.42, 0.15);
  let animMs = 0;
  const onUpdate = (_time: number, delta: number): void => {
    animMs += delta;
    handsGraphics.clear();
    const secAngle = (animMs * 0.0022) % (Math.PI * 2);
    const minAngle = (animMs * 0.00025 + 1.1) % (Math.PI * 2);
    for (const c of clockCenters) {
      handsGraphics.lineStyle(2, 0xe6edf3, 0.9);
      handsGraphics.lineBetween(c.x, c.y, c.x + Math.cos(minAngle) * 9, c.y + Math.sin(minAngle) * 9);
      handsGraphics.lineStyle(1.5, lightTint, 0.95);
      handsGraphics.lineBetween(c.x, c.y, c.x + Math.cos(secAngle) * 13, c.y + Math.sin(secAngle) * 13);
    }
    flickerLights.forEach((beam, idx) => {
      if (beam.active) {
        beam.setAlpha(0.035 + 0.02 * Math.sin(animMs * 0.003 + idx * 1.4));
      }
    });
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, onUpdate);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off(Phaser.Scenes.Events.UPDATE, onUpdate);
  });

  // Satirical bureaucratic signs in mid-parallax
  const signs = theme.signs;
  signs.forEach((label, idx) => {
    const sx = 210 + idx * 280;
    const sy = 152 + (idx % 2) * 34;
    const boxW = Math.max(146, label.length * 7.6 + 18);
    scene.add
      .rectangle(sx, sy, boxW, 24, 0x0d1117, 0.78)
      .setStrokeStyle(1, lightTint, 0.75)
      .setDepth(-15)
      .setScrollFactor(0.42, 0.15);
    scene.add
      .text(sx, sy, label, {
        fontSize: '10px',
        fontStyle: 'bold',
        color: theme.signTextColor
      })
      .setOrigin(0.5)
      .setDepth(-14)
      .setScrollFactor(0.42, 0.15);
  });

  // Speedrun progress floor markers in world coordinates
  const sectorStep = Math.floor((level.boss.arenaLeftX - 240) / 3);
  ['TRÁMITE 25% ▸', 'TRÁMITE 50% ▸', 'TRÁMITE 75% ▸'].forEach((tag, idx) => {
    const mx = 260 + (idx + 1) * sectorStep;
    scene.add
      .text(mx, 480, tag, {
        fontSize: '10px',
        fontStyle: 'bold',
        color: theme.markerColor
      })
      .setOrigin(0.5)
      .setDepth(-8);
  });

  // Boss arena ominous architectural frame in world coordinates (banner placed cleanly below HUD)
  const arenaX = level.boss.arenaLeftX;
  const arenaG = scene.add.graphics().setDepth(-10);
  arenaG.fillStyle(0xf85149, 0.06);
  arenaG.fillRect(arenaX, 0, level.boss.arenaRightX - arenaX, level.worldHeight);
  arenaG.lineStyle(2, 0xf85149, 0.45);
  arenaG.lineBetween(arenaX, 0, arenaX, level.worldHeight);

  scene.add
    .text(arenaX + 440, 88, `⚠ DESPACHO FINAL: ${level.boss.name} ⚠`, {
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ff7b72',
      backgroundColor: '#1a1114',
      padding: { x: 10, y: 4 }
    })
    .setOrigin(0.5)
    .setDepth(-9);
}
