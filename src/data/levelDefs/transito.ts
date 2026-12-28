import { mapSchema } from './mapSchema';
import { applyMapToLevel } from './mapWorld';
import transitoMap from './maps/transito.json' with { type: 'json' };
import type { LevelDefinition } from '../../types/game';

export const TRANSITO_TEMPLATE: LevelDefinition = {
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
  platforms: [],
  hazards: [],
  minions: [],
  targetTimes: {
    goldMs: 34000,
    silverMs: 52000,
    bronzeMs: 80000
  },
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

export const TRANSITO_LEVEL: LevelDefinition = applyMapToLevel(TRANSITO_TEMPLATE, mapSchema.parse(transitoMap));
