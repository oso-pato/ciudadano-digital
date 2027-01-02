import type { LevelDefinition } from '../../types/game';

export const SALUD_LEVEL: LevelDefinition = {
  id: 'salud',
  order: 6,
  title: 'Nivel 6: Caja de Salud',
  institution: 'Caja de Salud / Seguro',
  description: 'Recoge fichas antes de que se agoten y descifra a La Receta Ilegible.',
  worldWidth: 2800,
  worldHeight: 540,
  backgroundColor: '#0b1c22',
  accentColor: 0x2dd4bf,
  spawnX: 90,
  spawnY: 420,
  targetTimes: { goldMs: 38000, silverMs: 58000, bronzeMs: 88000 },
  goldenBonusMs: 1500,
  fichaClock: { windowMs: 9000, drainPerSec: 900 },
  platforms: [
    { x: 500, y: 516, width: 1000, height: 48 },
    { x: 1455, y: 516, width: 910, height: 48 },
    { x: 2355, y: 516, width: 910, height: 48 },
    { x: 320, y: 410, width: 150, height: 22 },
    { x: 760, y: 350, width: 160, height: 22 },
    { x: 1160, y: 380, width: 170, height: 22 },
    { x: 1540, y: 320, width: 160, height: 22 },
    { x: 2060, y: 385, width: 150, height: 20 },
    { x: 2420, y: 385, width: 150, height: 20 }
  ],
  tokens: [
    { x: 320, y: 365 },
    { x: 760, y: 305 },
    { x: 1160, y: 335 },
    { x: 1540, y: 275 },
    { x: 520, y: 455, golden: true, label: 'FICHA 1', hudLabel: 'FICHA' },
    { x: 1280, y: 455, golden: true, label: 'FICHA 2', hudLabel: 'FICHA' },
    { x: 1880, y: 455, golden: true, label: 'FICHA 3', hudLabel: 'FICHA' }
  ],
  hazards: [
    { x: 340, y: 486, width: 150, height: 14, label: 'SALA DE ESPERA', kind: 'slow_queue' },
    { x: 980, y: 484, width: 56, height: 18, label: 'RECETA VENCIDA', kind: 'fine_spikes' },
    { x: 1620, y: 486, width: 160, height: 14, label: 'FILA ÚNICA', kind: 'slow_queue' }
  ],
  minions: [
    { x: 700, y: 450, kind: 'recepcionista_ficha', patrolMinX: 620, patrolMaxX: 820 },
    { x: 1240, y: 450, kind: 'recepcionista_ficha', patrolMinX: 1140, patrolMaxX: 1360 },
    { x: 1680, y: 450, kind: 'archivador_hostil', patrolMinX: 1580, patrolMaxX: 1800 }
  ],
  boss: {
    kind: 'receta_ilegible',
    counterDamage: 2,
    name: 'LA RECETA ILEGIBLE',
    subtitle: 'Camillas • Teletransporte • Ondas en espiral',
    maxHp: 26,
    spawnX: 2640,
    spawnY: 442,
    triggerX: 1960,
    arenaLeftX: 1900,
    arenaRightX: 2780,
    recetaIlegible: {
      teleportTelegraphMs: 620,
      spiralCount: 8,
      phaseTwoSpiralCount: 12,
      camillaXs: [2140, 2360, 2580]
    }
  }
};
