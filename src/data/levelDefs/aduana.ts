import { mapSchema } from './mapSchema';
import { applyMapToLevel } from './mapWorld';
import aduanaMap from './maps/aduana.json' with { type: 'json' };
import type { LevelDefinition } from '../../types/game';

export const ADUANA_TEMPLATE: LevelDefinition = {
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
  platforms: [],
  hazards: [],
  minions: [],
  targetTimes: {
    goldMs: 36000,
    silverMs: 55000,
    bronzeMs: 85000
  },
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

export const ADUANA_LEVEL: LevelDefinition = applyMapToLevel(ADUANA_TEMPLATE, mapSchema.parse(aduanaMap));
