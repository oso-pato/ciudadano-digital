import Phaser from 'phaser';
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
  const g = scene.add.graphics().setDepth(-20);
  g.fillStyle(0x151d27, 1);
  g.fillRect(0, 0, roadLeft, config.worldHeight);
  g.fillRect(roadRight, 0, 960 - roadRight, config.worldHeight);
  g.fillStyle(0x11161d, 1);
  g.fillRect(roadLeft, 0, roadRight - roadLeft, config.worldHeight);
  g.fillStyle(0x2a3646, 0.9);
  g.fillRect(roadLeft - 6, 0, 6, config.worldHeight);
  g.fillRect(roadRight, 0, 6, config.worldHeight);
  g.fillStyle(0x3b4655, 0.85);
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
    scene.add.rectangle(x, y, 102, 28, 0x0d1117, 0.85).setStrokeStyle(1, 0x394453, 0.9).setDepth(-18);
    scene.add
      .text(x, y, label, {
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#8b949e',
        align: 'center',
        wordWrap: { width: 92 }
      })
      .setOrigin(0.5)
      .setDepth(-17);
  });
}
