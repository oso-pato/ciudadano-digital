import Phaser from 'phaser';
import { addAmbientDrift } from '../assets/BackgroundAtmosphereFX';
import { LEVEL_BG_THEMES } from '../assets/BackgroundThemes';
import { drawDistrictScenery } from '../assets/MinibusDistrictArt';
import type { MinibusLevelConfig } from '../types/minibus';

const ROADSIDE_SIGNS = [
  'PEAJE SIN VUELTO',
  'DESVÍO A NINGÚN LADO',
  'RETÉN PREVENTIVO',
  'VÍA RÁPIDA (MENTIRA)',
  'LICENCIA EN TRÁMITE',
  'NO HAY SEÑAL',
  'HORARIO DE ATENCIÓN: AYER',
  'BOCINA = TRÁMITE'
];


export function buildRoad(scene: Phaser.Scene, config: MinibusLevelConfig): void {
  const roadLeft = 110;
  const roadRight = 850;
  drawAsphalt(scene, config, roadLeft, roadRight);
  drawDistrictScenery(scene, config, roadLeft, roadRight);
  const g = scene.add.graphics().setDepth(-20);
  for (const y of config.sectors.slice(1).map(s => s.startY)) {
    g.fillStyle(0xf8dfae, 0.3).fillRect(roadLeft, y, 740, 3);
  }
  drawStreetLampGlows(scene, config, roadLeft, roadRight);
  addAmbientDrift(scene, LEVEL_BG_THEMES.minibus, -16, 1.35);
  drawMarkings(scene, config, g, roadLeft, roadRight);
}

function drawStreetLampGlows(
  scene: Phaser.Scene, config: MinibusLevelConfig, roadLeft: number, roadRight: number
): void {
  const glow = scene.add.graphics().setDepth(-19);
  for (let y = 180; y < config.worldHeight; y += 340) {
    for (const x of [roadLeft + 14, roadRight - 14]) {
      glow.fillStyle(0xffc978, 0.035).fillCircle(x, y, 118);
      glow.fillStyle(0xffd28a, 0.055).fillCircle(x, y, 72);
      glow.fillStyle(0xffe1a8, 0.085).fillCircle(x, y, 34);
      glow.fillStyle(0xfff1cc, 0.72).fillCircle(x, y, 4);
    }
  }
}

function drawAsphalt(scene: Phaser.Scene, config: MinibusLevelConfig, roadLeft: number, roadRight: number): void {
  const g = scene.add.graphics().setDepth(-22);
  g.fillStyle(0x151d27, 1);
  g.fillRect(0, 0, roadLeft, config.worldHeight);
  g.fillRect(roadRight, 0, 960 - roadRight, config.worldHeight);
  g.fillStyle(0x222d3c, 1);
  g.fillRect(roadLeft, 0, roadRight - roadLeft, config.worldHeight);
  g.fillStyle(0x2a3646, 0.9);
  g.fillRect(roadLeft - 6, 0, 6, config.worldHeight);
  g.fillRect(roadRight, 0, 6, config.worldHeight);
  // Los adoquines y parches quedan por debajo de los peligros jugables.
  for (let y = 0; y < config.worldHeight; y += 32) {
    for (const side of [0, roadRight]) {
      g.fillStyle(0x354457).fillRect(side, y, 110, 30);
      g.fillStyle(0x46566b).fillRect(side, y, 110, 3);
      g.fillStyle(0x253143).fillRect(side + (y % 64 ? 32 : 74), y, 3, 30);
      const edge = side ? side : roadLeft - 12;
      g.fillStyle(y % 64 ? 0xe4ae4d : 0x111926).fillRect(edge, y, 12, 32);
      g.fillStyle(0xffdf9b, 0.7).fillRect(side ? edge : edge + 10, y, 2, 32);
    }
    const row = y / 32;
    const x = 136 + ((row * row * 73 + row * 31) % 306) * 2;
    g.fillStyle(0x1b2532).fillRect(x, y, 52, 12).fillRect(x + 8, y - 4, 28, 20);
    g.fillStyle(0x384354).fillRect(x + 12, y, 8, 3).fillRect(x + 31, y + 8, 4, 3);
  }
  for (const lane of config.lanes) {
    g.fillStyle(0x121b28, 0.3);
    for (const offset of [-34, 22]) g.fillRect(lane + offset, 0, 12, config.worldHeight);
  }
}
function drawMarkings(
  scene: Phaser.Scene, config: MinibusLevelConfig, g: Phaser.GameObjects.Graphics,
  roadLeft: number, roadRight: number
): void {
  g.fillStyle(0xe5e1c8, 0.65);
  for (let y = 0; y < config.worldHeight; y += 90) {
    g.fillRect(354, y, 5, 46);
    g.fillRect(600, y, 5, 46);
  }

  const cols = 30;
  const cell = (roadRight - roadLeft) / cols;
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      g.fillStyle((col + row) % 2 === 0 ? 0xf0f6fc : 0x0d1117, 0.95);
      g.fillRect(roadLeft + col * cell, config.finishY + row * 10, cell, 10);
    }
  }
  g.fillStyle(0x00f5d4, 0.55);
  g.fillRect(roadLeft, config.startY + 46, roadRight - roadLeft, 6);

  scene.add
    .text(480, config.finishY - 44, 'META: LICENCIA AL DÍA', {
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#00f5d4',
      backgroundColor: '#0d1117',
      padding: { x: 10, y: 4 }
    })
    .setOrigin(0.5)
    .setDepth(5);
  scene.add
    .text(480, config.startY + 80, 'INICIO ▸ MINIBÚS DEL CIUDADANO', {
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#8b949e'
    })
    .setOrigin(0.5)
    .setDepth(5);

  ROADSIDE_SIGNS.forEach((label, idx) => {
    const y = 320 + idx * 400;
    if (y >= config.worldHeight - 60) return;
    const leftSide = idx % 2 === 0;
    const x = leftSide ? 55 : 905;
    scene.add.rectangle(x, y, 102, 54, 0x0d1117, 0.95).setStrokeStyle(1, 0x394453, 0.9).setDepth(-18);
    scene.add
      .text(x, y, label, {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffdb8a',
        align: 'center',
        wordWrap: { width: 92 }
      })
      .setOrigin(0.5)
      .setDepth(-17);
  });
}
