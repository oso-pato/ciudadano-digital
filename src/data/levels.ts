import { mapSchema } from './levelDefs/mapSchema';
import { applyMapToLevel } from './levelDefs/mapWorld';
import impuestosMap from './levelDefs/maps/impuestos.json' with { type: 'json' };
import derechos_realesMap from './levelDefs/maps/derechos_reales.json' with { type: 'json' };
import type { LevelDefinition, LevelId } from '../types/game';
import { ADUANA_LEVEL } from './levelDefs/aduana';
import { MINIBUS_LEVEL } from './levelDefs/minibus';
import { TRANSITO_LEVEL } from './levelDefs/transito';
import { registerBundledCustomMaps } from './customMaps';

export const LEVELS: Record<string, LevelDefinition> = {
  impuestos: applyMapToLevel({
    id: 'impuestos',
    order: 1,
    title: 'Nivel 1: El Laberinto Fiscal',
    institution: 'Ministerio de Impuestos',
    description: 'Esquiva filas, plazos y multas. Derrota al Funcionario Gárgola.',
    worldWidth: 2800,
    worldHeight: 540,
    backgroundColor: '#101520',
    accentColor: 0xd29922,
    spawnX: 90,
    spawnY: 420,
    platforms: [],
    hazards: [],
    minions: [],
    targetTimes: {
      goldMs: 28000,
      silverMs: 42000,
      bronzeMs: 65000
    },
    copyPuzzle: { source: { x: 122, y: 492 }, target: { x: 340, y: 399 }, bonusMs: 1000 },
    boss: {
      kind: 'tax_monster', counterDamage: 2,
      name: 'FUNCIONARIO GÁRGOLA',
      subtitle: 'Monstruo de Impuestos • Rugido • Citaciones • Congelamiento',
      maxHp: 22,
      spawnX: 2666,
      spawnY: 428,
      triggerX: 1960,
      arenaLeftX: 1900,
      arenaRightX: 2780,
      roar: {
        enabled: true,
        useGargoyleVisual: true,
        entrance: {
          perchMs: 420,
          descentMs: 480,
          landMs: 480,
          inhaleMs: 520,
          roarMs: 1280,
          recoverMs: 520
        },
        inhaleMs: 360,
        roarMs: 1120,
        phaseTwoRoar: true,
        warningLabel: '⚠ FUNCIONARIO GÁRGOLA: ¡RUGE!'
      }
    }
  }, mapSchema.parse(impuestosMap)),
  derechos_reales: applyMapToLevel({
    id: 'derechos_reales',
    order: 2,
    title: 'Nivel 2: La Torre del Folio',
    institution: 'Derechos Reales',
    description: 'Cruza archivos hostiles y enfrenta al Sello-Tentáculo.',
    worldWidth: 2800,
    worldHeight: 540,
    backgroundColor: '#151221',
    accentColor: 0xa371f7,
    spawnX: 90,
    spawnY: 420,
    platforms: [],
    hazards: [],
    minions: [],
    targetTimes: {
      goldMs: 32000,
      silverMs: 48000,
      bronzeMs: 75000
    },
    boss: {
      kind: 'registry_seal', counterDamage: 2,
      name: 'GUARDIÁN DE DERECHOS REALES',
      subtitle: 'Sello-Tentáculo • Barrido • Requisito Faltante',
      maxHp: 26,
      spawnX: 2640,
      spawnY: 436,
      triggerX: 1940,
      arenaLeftX: 1880,
      arenaRightX: 2780,
      registrySeal: {
        telegraphMs: 700,
        sweepTelegraphMs: 560,
        inkPuddleDurationMs: 3000,
        inkPuddleWidth: 104,
        folioMaxHp: 3,
        folioReshieldMs: 11000,
        octopusSpeed: 86,
        octopusStandoff: 168,
        octopusHopMs: 1280,
        folioSpawns: [
          { x: 2080, y: 352 },
          { x: 2420, y: 352 }
        ]
      }
    }
  }, mapSchema.parse(derechos_realesMap)),
  transito: TRANSITO_LEVEL,
  aduana: ADUANA_LEVEL,
  minibus: MINIBUS_LEVEL
};

export const LEVEL_ORDER: LevelId[] = ['impuestos', 'derechos_reales', 'transito', 'aduana'];

registerBundledCustomMaps(LEVELS);

export { CUSTOM_LEVEL_ORDER } from './customMaps';
