import type { LevelDefinition } from '../../types/game';
import type { MinibusLevelConfig } from '../../types/minibus';

/**
 * Nivel 5 — Tránsito Vertical: Minibús del Ciudadano Digital.
 * El bus avanza solo hacia arriba (Y menor) por 3 carriles; el jugador solo
 * necesita 3 botones: IZQ, DER y TURBO/BOCINA (Space/Shift).
 */
export const MINIBUS_CONFIG: MinibusLevelConfig = {
  worldHeight: 4500,
  startY: 4340,
  finishY: 520,
  lanes: [235, 480, 725],
  sectors: [
    { name: 'Avenida Fiscal', startY: 4340, speedFactor: 1 },
    { name: 'Zona de Obras', startY: 2660, speedFactor: 1.2 },
    { name: 'Hora Pico', startY: 1500, speedFactor: 1.4 }
  ],
  streakRechargeMs: 600,
  streakBonusMs: 500,
  cruiseSpeed: 215,
  turboMultiplier: 1.75,
  turboDurationMs: 650,
  turboCooldownMs: 2000,
  maxHp: 5,
  hitCooldownMs: 700,
  yellowPenaltyMs: 350,
  drinks: [
    { brand: 'pacena', y: 3330, lane: 2, bonusMs: 800, durationMs: 2400, driftPx: 52, skidDirection: 1, warningPx: 340 },
    { brand: 'huari', y: 2960, lane: 0, bonusMs: 1100, durationMs: 3000, driftPx: 68, skidDirection: -1, warningPx: 340 }
  ],
  duel: {
    y: 1280, dodges: [-1, 1], readyMs: 1050, dodgeMs: 1550,
    counterMs: 1350, reactionMs: 500, maxMisses: 2
  },
  crossings: [
    { y: 3180, lane: 2, warningPx: 300, stopPx: 70, brakeMs: 500, penaltyMs: 600 },
    { y: 2540, lane: 0, warningPx: 300, stopPx: 70, brakeMs: 500, penaltyMs: 600 }
  ],
  trafficStartPx: 430,
  vehicles: [
    { kind: 'taxi', y: 3810, speed: 54, lane: 1, toLane: 2, warningPx: 300, warningMs: 720, slideMs: 440 },
    { kind: 'trufi', route: '21', y: 2900, speed: 45, lane: 1, toLane: 0, warningPx: 300, warningMs: 680, slideMs: 420 },
    { kind: 'taxi', y: 1990, speed: 60, lane: 2, toLane: 1, warningPx: 300, warningMs: 660, slideMs: 400 },
    { kind: 'trufi', route: '42', y: 953, speed: 48, lane: 1, toLane: 2, warningPx: 310, warningMs: 540, slideMs: 360 }
  ],
  slowFactor: 0.48,
  potholes: [
    { kind: 'pothole', y: 4130, lane: 0, slowMs: 750 },
    { kind: 'calamina', y: 4120, lane: 2, lengthPx: 128, slowMs: 1000 },
    { kind: 'oil', y: 3780, lane: 1, slowMs: 1500 },
    { kind: 'pothole', y: 2890, lane: 2, slowMs: 900 },
    { kind: 'asphalt', y: 2330, lane: 0, lengthPx: 128, slowMs: 1200 },
    { kind: 'pothole', y: 1810, lane: 2, slowMs: 1200 },
    { kind: 'calamina', y: 820, lane: 2, lengthPx: 160, slowMs: 1100 }
  ],
  signals: [
    { y: 3970, lanes: ['red', 'green', 'yellow'], label: 'AV. FISCAL' },
    { y: 3530, cycleMs: 1100, phaseOffsetMs: 150, lanes: ['green', 'yellow', 'red'], label: 'ADUANA' },
    { y: 3090, lanes: ['red', 'green', 'yellow'], label: 'CRUCE FISCAL' },
    { y: 2470, lanes: ['yellow', 'red', 'green'], label: 'AV. TRÁMITE' },
    { y: 1930, lanes: ['green', 'yellow', 'red'], label: 'ÓVALO DEL SELLO' },
    { y: 1060, lanes: ['red', 'green', 'yellow'], label: 'ÚLTIMO CRUCE' }
  ],
  barriers: [
    { y: 3390, lane: 0, label: 'FALTA SOAT', penaltyMs: 700 },
    { y: 2620, lane: 0, label: 'VENTANILLA CERRADA', penaltyMs: 800 },
    { y: 2070, lane: 2, label: 'SISTEMA CAÍDO', penaltyMs: 900 },
    { y: 1490, lane: 2, label: 'INSPECCIÓN TÉCNICA', penaltyMs: 1000 }
  ],
  // Desvíos engañosos: la señal apunta al carril con obras.
  cones: [
    { y: 2200, lane: 0, signLabel: '◂ VÍA RÁPIDA' },
    { y: 1350, lane: 1, signLabel: 'DESVÍO ▸' },
    { y: 860, lane: 1, signLabel: 'ATAJO ▸' },
    { y: 650, lane: 2, signLabel: 'VÍA LIBRE ▸' }
  ],
  // Retenes corruptos: cambia de carril o pulsa BOCINA en zona para pagar coima.
  retenes: [
    { y: 2780, lane: 1, bribeCostMs: 600, label: '¿NO QUIERE ARREGLAR?' },
    { y: 1640, lane: 2, bribeCostMs: 600, label: 'FALTA TRIÁNGULO: Bs 50' },
    { y: 1200, lane: 0, secondLane: 1, sirenRange: 365, bribeCostMs: 900, label: 'PATRULLA CORRUPTA' }
  ],
  tokens: [
    { y: 3220, lane: 0, bonusMs: 400 },
    { y: 2960, lane: 1, bonusMs: 400 },
    { y: 2330, lane: 2, bonusMs: 400 },
    { y: 1780, lane: 0, bonusMs: 400 },
    { y: 1450, lane: 1, bonusMs: 800, express: true },
    { y: 960, lane: 1, bonusMs: 800, express: true },
    { y: 760, lane: 0, bonusMs: 400 }
  ]
};

export const MINIBUS_LEVEL: LevelDefinition = {
  id: 'minibus',
  order: 5,
  title: 'Nivel 5: Minibús',
  institution: 'Tránsito Vertical',
  description: 'Conduce el minibús: esquiva semáforos, desvíos y retenes corruptos.',
  worldWidth: 960,
  worldHeight: MINIBUS_CONFIG.worldHeight,
  backgroundColor: '#0e1a24',
  accentColor: 0x38bdf8,
  spawnX: MINIBUS_CONFIG.lanes[1] ?? 480,
  spawnY: MINIBUS_CONFIG.startY,
  targetTimes: {
    goldMs: 12500,
    silverMs: 14500,
    bronzeMs: 17000
  },
  platforms: [],
  hazards: [],
  minions: [],
  boss: {
    kind: 'minibus_road',
    name: 'RETENES Y SEMÁFOROS',
    subtitle: 'Carriles • Coimas • Desvíos engañosos',
    maxHp: 1,
    spawnX: 480,
    spawnY: MINIBUS_CONFIG.finishY,
    triggerX: 9999,
    arenaLeftX: 0,
    arenaRightX: 960
  }
};
