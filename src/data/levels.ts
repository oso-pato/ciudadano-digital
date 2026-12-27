import type { LevelDefinition, LevelId } from '../types/game';
import { ADUANA_LEVEL } from './levelDefs/aduana';
import { MINIBUS_LEVEL } from './levelDefs/minibus';
import { TRANSITO_LEVEL } from './levelDefs/transito';

export const LEVELS: Record<LevelId, LevelDefinition> = {
  impuestos: {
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
    targetTimes: {
      goldMs: 28000,
      silverMs: 42000,
      bronzeMs: 65000
    },
    copyPuzzle: { source: { x: 122, y: 492 }, target: { x: 340, y: 399 }, bonusMs: 1000 },
    platforms: [
      // Suelo principal y arena del boss
      { x: 450, y: 516, width: 900, height: 48 },
      { x: 1400, y: 516, width: 820, height: 48 },
      { x: 2350, y: 516, width: 900, height: 48 },
      // Plataformas de ruta speedrun (fijas + temporales "Plazo por Vencer")
      { x: 340, y: 410, width: 160, height: 22 },
      { x: 580, y: 345, width: 155, height: 20, temporary: true, label: 'PLAZO POR VENCER', labelOffsetY: -22 },
      { x: 890, y: 405, width: 150, height: 22 },
      { x: 1180, y: 355, width: 165, height: 20, temporary: true, label: 'PLAZO POR VENCER', labelOffsetY: -22 },
      { x: 1480, y: 315, width: 170, height: 22 },
      { x: 1745, y: 390, width: 155, height: 20, temporary: true, label: 'PLAZO POR VENCER', labelOffsetY: -22 },
      // Plataformas dentro de la arena del boss
      { x: 2130, y: 385, width: 150, height: 20 },
      { x: 2430, y: 345, width: 150, height: 20 },
      // "Ventanilla de Turno Extra": repisa elevada de riesgo/recompensa sobre el primer
      // "Trámite Express" (x=478). Solo se alcanza dominando el impulso y derivando al
      // apex hacia la izquierda, o con salto+dash desde la ruta alta de tokens QR.
      { x: 350, y: 250, width: 160, height: 22, tint: 0xd29922, label: 'VENTANILLA TURNO EXTRA' }
    ],
    tokens: [
      { x: 340, y: 365, bonusMs: 500 },
      { x: 580, y: 300, bonusMs: 500 },
      { x: 890, y: 360, bonusMs: 500 },
      { x: 1480, y: 270, bonusMs: 500 },
      { x: 1745, y: 345, bonusMs: 500 },
      // Token dorado protegido en la repisa elevada: recompensa de -1.5s
      { x: 300, y: 205, bonusMs: 1500, golden: true, label: 'TURNO EXTRA -1.5s' }
    ],
    hazards: [
      { x: 470, y: 486, width: 180, height: 14, kind: 'slow_queue', label: 'FILA LENTA' },
      { x: 1706, y: 484, width: 64, height: 18, kind: 'fine_spikes', label: 'MULTAS' },
      { x: 1290, y: 486, width: 210, height: 14, kind: 'slow_queue', label: 'AUDITORÍA' },
      { x: 1640, y: 484, width: 64, height: 18, kind: 'fine_spikes', label: 'RECARGOS' }
    ],
    minions: [
      { x: 640, y: 450, kind: 'inspector_maltratador', patrolMinX: 550, patrolMaxX: 810 },
      { x: 900, y: 450, kind: 'cajero_impaciente', patrolMinX: 820, patrolMaxX: 980 },
      { x: 1140, y: 450, kind: 'inspector_maltratador', patrolMinX: 1030, patrolMaxX: 1250 },
      { x: 1520, y: 260, kind: 'inspector_maltratador', patrolMinX: 1420, patrolMaxX: 1550 }
    ],
    // Impulsores "Trámite Express": columnas libres que conectan con la ruta alta de tokens QR
    boostPads: [
      {
        x: 478,
        floorY: 492,
        launchVelocityY: -900,
        width: 52,
        cooldownMs: 700,
        label: 'TRÁMITE EXPRESS',
        labelOffsetY: -58
      },
      {
        // Separación respecto a RECARGOS (centro 1640, ancho 64).
        x: 1528,
        floorY: 492,
        launchVelocityY: -900,
        width: 48,
        cooldownMs: 700,
        label: 'TRÁMITE EXPRESS',
        labelOffsetY: -58
      }
    ],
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
  },
  derechos_reales: {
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
    targetTimes: {
      goldMs: 32000,
      silverMs: 48000,
      bronzeMs: 75000
    },
    platforms: [
      { x: 400, y: 516, width: 800, height: 48 },
      { x: 1320, y: 516, width: 760, height: 48 },
      { x: 2320, y: 516, width: 960, height: 48 },
      // Plataformas tipo estantería
      { x: 300, y: 415, width: 150, height: 22 },
      { x: 540, y: 345, width: 150, height: 22 },
      { x: 790, y: 290, width: 170, height: 22 },
      { x: 1060, y: 380, width: 180, height: 22 },
      { x: 1370, y: 320, width: 180, height: 22 },
      { x: 1680, y: 390, width: 160, height: 22 },
      // Plataformas de arena del Boss Sello-Tentáculo
      { x: 2080, y: 385, width: 150, height: 20 },
      { x: 2420, y: 385, width: 150, height: 20 }
    ],
    tokens: [
      // Ruta elevada de riesgo/recompensa: tokens situados sobre las estanterías.
      { x: 300, y: 372, bonusMs: 500 },
      { x: 1060, y: 337, bonusMs: 500 },
      { x: 1680, y: 347, bonusMs: 500 },
      {
        x: 540,
        y: 292,
        bonusMs: 1500,
        golden: true,
        label: 'FOLIO EXPRESS -1.5s',
        hudLabel: 'FOLIO EXPRESS'
      }
    ],
    hazards: [
      { x: 520, y: 486, width: 180, height: 14, kind: 'ink_puddle', label: 'TINTA DENSA' },
      { x: 860, y: 484, width: 64, height: 18, kind: 'fine_spikes', label: 'FOLIO ROTO' },
      { x: 1210, y: 486, width: 190, height: 14, kind: 'ink_puddle', label: 'SELLO RECHAZO' },
      { x: 1640, y: 484, width: 64, height: 18, kind: 'fine_spikes', label: 'TIMBRE VENCIDO' }
    ],
    minions: [
      { x: 370, y: 450, kind: 'tramoyista_escudo', patrolMinX: 250, patrolMaxX: 420 },
      { x: 780, y: 235, kind: 'archivador_hostil', patrolMinX: 720, patrolMaxX: 860 },
      { x: 1090, y: 450, kind: 'archivador_hostil', patrolMinX: 980, patrolMaxX: 1180 },
      { x: 1380, y: 450, kind: 'tramoyista_escudo', patrolMinX: 1310, patrolMaxX: 1490 },
      { x: 1420, y: 265, kind: 'inspector_maltratador', patrolMinX: 1300, patrolMaxX: 1440 }
    ],
    // Prensas rítmicas de "Sello Denegado" en el tramo speedrun (desfasadas para no solaparse)
    stampPresses: [
      {
        x: 660,
        floorY: 496,
        periodMs: 2400,
        telegraphMs: 620,
        slamMs: 220,
        offsetMs: 1200,
        plateWidth: 96,
        travel: 130,
        damage: 1,
        label: 'SELLO DENEGADO'
      },
      {
        x: 1530,
        floorY: 496,
        periodMs: 2400,
        telegraphMs: 620,
        slamMs: 220,
        offsetMs: 600,
        plateWidth: 96,
        travel: 130,
        damage: 1,
        label: 'SELLO DENEGADO'
      }
    ],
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
  },
  transito: TRANSITO_LEVEL,
  aduana: ADUANA_LEVEL,
  minibus: MINIBUS_LEVEL
};

export const LEVEL_ORDER: LevelId[] = ['impuestos', 'derechos_reales', 'transito', 'aduana'];
