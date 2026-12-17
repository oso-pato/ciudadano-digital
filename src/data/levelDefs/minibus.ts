import type { LevelDefinition } from '../../types/game';
import type { MinibusLevelConfig } from '../../types/minibus';

/**
 * Nivel 5 — Tránsito Vertical: Minibús del Ciudadano Digital.
 * El bus avanza solo hacia arriba (Y menor) por 3 carriles; el jugador solo
 * necesita 3 botones: IZQ, DER y TURBO/BOCINA (Space/Shift).
 */
export const MINIBUS_CONFIG: MinibusLevelConfig = {
  worldHeight: 3600,
  startY: 3440,
  finishY: 520,
  lanes: [235, 480, 725],
  cruiseSpeed: 215,
  turboMultiplier: 1.75,
  turboDurationMs: 650,
  turboCooldownMs: 2000,
  maxHp: 5,
  hitCooldownMs: 700,
  yellowPenaltyMs: 350,
  // Semáforos de carril: rojo = multa, amarillo = +0.35s, verde = seguro.
  signals: [
    { y: 3090, lanes: ['red', 'green', 'yellow'], label: 'CRUCE FISCAL' },
    { y: 2470, lanes: ['yellow', 'red', 'green'], label: 'AV. TRÁMITE' },
    { y: 1930, lanes: ['green', 'yellow', 'red'], label: 'ÓVALO DEL SELLO' },
    { y: 1060, lanes: ['red', 'green', 'yellow'], label: 'ÚLTIMO CRUCE' }
  ],
  // Desvíos engañosos: la señal apunta al carril con obras.
  cones: [
    { y: 2200, lane: 0, signLabel: '◂ VÍA RÁPIDA' },
    { y: 1350, lane: 1, signLabel: 'DESVÍO ▸' },
    { y: 780, lane: 2, signLabel: 'VÍA LIBRE ▸' }
  ],
  // Retenes corruptos: cambia de carril o pulsa BOCINA en zona para pagar coima.
  retenes: [
    { y: 2780, lane: 1, bribeCostMs: 600, label: 'COIMA $50 • BOCINA' },
    { y: 1640, lane: 2, bribeCostMs: 600, label: 'RETÉN • COIMA $50' }
  ],
  tokens: [
    { y: 3220, lane: 0, bonusMs: 400 },
    { y: 2960, lane: 1, bonusMs: 400 },
    { y: 2330, lane: 2, bonusMs: 400 },
    { y: 1780, lane: 0, bonusMs: 400 },
    { y: 1180, lane: 1, bonusMs: 400 },
    { y: 880, lane: 1, bonusMs: 400 }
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
    goldMs: 17000,
    silverMs: 25000,
    bronzeMs: 36000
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
