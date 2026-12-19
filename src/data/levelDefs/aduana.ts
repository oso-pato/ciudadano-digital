import type { LevelDefinition } from '../../types/game';

export const ADUANA_LEVEL: LevelDefinition = {
  id: 'aduana',
  order: 4,
  title: 'Nivel 4: Aduana e Importaciones',
  institution: 'Aduana Nacional',
  description: 'Domina las cintas de carga, declara tu paquete y frena al Retenedor.',
  worldWidth: 2800,
  worldHeight: 540,
  backgroundColor: '#101c24',
  accentColor: 0x2dd4bf,
  spawnX: 90,
  spawnY: 420,
  targetTimes: {
    goldMs: 36000,
    silverMs: 55000,
    bronzeMs: 85000
  },
  platforms: [
    // Muelle principal con dos fosos de inspección
    { x: 450, y: 516, width: 900, height: 48 },
    { x: 1400, y: 516, width: 820, height: 48 },
    { x: 2350, y: 516, width: 900, height: 48 },
    // Pasarelas elevadas del tramo speedrun
    { x: 340, y: 410, width: 160, height: 22 },
    { x: 780, y: 350, width: 160, height: 22 },
    { x: 1180, y: 380, width: 170, height: 22 },
    { x: 1520, y: 320, width: 160, height: 22 },
    // Plataformas de la arena del Retenedor de Carga
    { x: 2080, y: 385, width: 150, height: 20 },
    { x: 2420, y: 385, width: 150, height: 20 }
  ],
  tokens: [
    { x: 340, y: 365, bonusMs: 500 },
    { x: 780, y: 305, bonusMs: 500 },
    { x: 1180, y: 335, bonusMs: 500 },
    { x: 1520, y: 275, bonusMs: 500 }
  ],
  hazards: [
    { x: 330, y: 486, width: 150, height: 14, kind: 'slow_queue', label: 'INSPECCIÓN ADUANERA' },
    { x: 1600, y: 486, width: 160, height: 14, kind: 'slow_queue', label: 'DECLARACIÓN LENTA' },
    { x: 880, y: 484, width: 40, height: 18, kind: 'fine_spikes', label: 'ARANCEL' }
  ],
  minions: [
    { x: 730, y: 450, kind: 'inspector_maltratador', patrolMinX: 650, patrolMaxX: 870 },
    { x: 1050, y: 450, kind: 'archivador_hostil', patrolMinX: 1000, patrolMaxX: 1210 },
    { x: 1560, y: 450, kind: 'inspector_maltratador', patrolMinX: 1450, patrolMaxX: 1690 }
  ],
  // Cintas transportadoras deterministas: arrastran al jugador si se queda de pie encima.
  conveyors: [
    {
      x: 540,
      floorY: 492,
      width: 170,
      speed: 95,
      height: 14,
      label: 'CINTA ADUANERA ▸'
    },
    {
      x: 1280,
      floorY: 492,
      width: 190,
      speed: -95,
      height: 14,
      label: '◂ CINTA RETORNO'
    }
  ],
  boss: {
    kind: 'customs_holder', counterDamage: 2,
    name: 'RETENEDOR DE CARGA',
    subtitle: 'Aranceles • Paquetes • Retención Pesada',
    maxHp: 26,
    spawnX: 2640,
    spawnY: 442,
    triggerX: 1960,
    arenaLeftX: 1900,
    arenaRightX: 2780,
    customsHolder: {
      slamTelegraphMs: 650,
      slamDamage: 1,
      slamWidth: 116,
      burstCount: 3,
      phaseTwoBurstCount: 5
    }
  }
};
