import type { LevelDefinition } from '../../types/game';

export const TRANSITO_LEVEL: LevelDefinition = {
  id: 'transito',
  order: 3,
  title: 'Nivel 3: Vía de Tránsito',
  institution: 'Secretaría de Tránsito',
  description: 'Respeta semáforos, esquiva conos y clausura al Radar Blindado.',
  worldWidth: 2800,
  worldHeight: 540,
  backgroundColor: '#0f1a16',
  accentColor: 0xf0883e,
  spawnX: 90,
  spawnY: 420,
  targetTimes: {
    goldMs: 34000,
    silverMs: 52000,
    bronzeMs: 80000
  },
  platforms: [
    // Calzada principal con dos fosos de obras (saltables, como en Impuestos)
    { x: 450, y: 516, width: 900, height: 48 },
    { x: 1400, y: 516, width: 820, height: 48 },
    { x: 2350, y: 516, width: 900, height: 48 },
    // Pasarelas elevadas del tramo speedrun
    { x: 340, y: 410, width: 160, height: 22 },
    { x: 700, y: 350, width: 160, height: 22 },
    { x: 1180, y: 380, width: 170, height: 22 },
    { x: 1500, y: 320, width: 160, height: 22 },
    // Plataformas de la arena del Radar Blindado
    { x: 2080, y: 385, width: 150, height: 20 },
    { x: 2420, y: 385, width: 150, height: 20 }
  ],
  tokens: [
    { x: 340, y: 365, bonusMs: 500 },
    { x: 700, y: 305, bonusMs: 500 },
    { x: 1180, y: 335, bonusMs: 500 },
    { x: 1500, y: 275, bonusMs: 500 }
  ],
  hazards: [
    { x: 1060, y: 486, width: 180, height: 14, kind: 'slow_queue', label: 'CONGESTIÓN' },
    { x: 1500, y: 486, width: 160, height: 14, kind: 'slow_queue', label: 'PEAJE LENTO' }
  ],
  minions: [
    { x: 860, y: 450, kind: 'inspector_maltratador', patrolMinX: 800, patrolMaxX: 940 },
    { x: 1500, y: 450, kind: 'inspector_maltratador', patrolMinX: 1420, patrolMaxX: 1580 },
    { x: 1180, y: 330, kind: 'archivador_hostil', patrolMinX: 1140, patrolMaxX: 1220 }
  ],
  // Semáforos: el ciclo es determinista y en rojo castiga moverse dentro de la zona.
  trafficLights: [
    {
      x: 420,
      floorY: 492,
      greenMs: 2400,
      yellowMs: 800,
      redMs: 1400,
      offsetMs: 0,
      width: 220,
      violationCooldownMs: 1900,
      damage: 1,
      label: 'PASO PEATONAL'
    },
    {
      x: 1260,
      floorY: 492,
      greenMs: 2400,
      yellowMs: 800,
      redMs: 1400,
      offsetMs: 900,
      width: 220,
      violationCooldownMs: 1900,
      damage: 1,
      label: 'ZONA ESCOLAR'
    },
    {
      x: 1620,
      floorY: 492,
      greenMs: 2400,
      yellowMs: 800,
      redMs: 1400,
      offsetMs: 1800,
      width: 220,
      violationCooldownMs: 1900,
      damage: 1,
      label: 'PEAJE'
    }
  ],
  boss: {
    kind: 'traffic_radar', counterDamage: 2,
    name: 'RADAR BLINDADO',
    subtitle: 'Fotomultas • Conos • Barrido de Radar',
    maxHp: 24,
    spawnX: 2640,
    spawnY: 444,
    triggerX: 1960,
    arenaLeftX: 1900,
    arenaRightX: 2780,
    trafficRadar: {
      flashTelegraphMs: 620,
      flashMs: 240,
      flashRange: 300,
      coneCount: 3,
      sweepTelegraphMs: 720,
      sweepMs: 1200,
      sweepDamage: 1
    }
  }
};
