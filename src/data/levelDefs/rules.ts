import { z } from 'zod';
import type { BossDef, LevelDefinition, TargetTimes } from '../../types/game';

const DEFAULT_WORLD_WIDTH = 2800;
const MAX_WORLD_WIDTH = 8400;
const arenaShift = (worldWidth: number) => worldWidth - DEFAULT_WORLD_WIDTH;

export const RULE_TEMPLATES = ['impuestos', 'derechos_reales', 'transito', 'aduana'] as const;
export type RuleTemplate = typeof RULE_TEMPLATES[number];

export const RULE_KEYS = [
  'arenaLeftX', 'arenaRightX', 'triggerX', 'spawnX', 'spawnY',
  'maxHp', 'phaseTwoHp', 'counterDamage',
  'goldMs', 'silverMs', 'bronzeMs',
  'qrBonusMs', 'goldenBonusMs',
  'copyEnabled', 'copySourceX', 'copySourceY', 'copyTargetX', 'copyTargetY', 'copyBonusMs',
  'telegraphMs', 'sweepTelegraphMs', 'inhaleMs', 'roarMs',
  'flashTelegraphMs', 'slamTelegraphMs', 'slamDamage', 'sweepDamage'
] as const;

export type RuleKey = typeof RULE_KEYS[number];
export type RuleValue = number | boolean;
export type RuleMap = {
  arenaLeftX?: number; arenaRightX?: number; triggerX?: number; spawnX?: number; spawnY?: number;
  maxHp?: number; phaseTwoHp?: number; counterDamage?: number;
  goldMs?: number; silverMs?: number; bronzeMs?: number;
  qrBonusMs?: number; goldenBonusMs?: number;
  copyEnabled?: boolean; copySourceX?: number; copySourceY?: number;
  copyTargetX?: number; copyTargetY?: number; copyBonusMs?: number;
  telegraphMs?: number; sweepTelegraphMs?: number; inhaleMs?: number; roarMs?: number;
  flashTelegraphMs?: number; slamTelegraphMs?: number; slamDamage?: number; sweepDamage?: number;
};

export type ResolvedRules = {
  arenaLeftX: number; arenaRightX: number; triggerX: number; spawnX: number; spawnY: number;
  maxHp: number; phaseTwoHp: number; counterDamage: number;
  goldMs: number; silverMs: number; bronzeMs: number;
  qrBonusMs: number; goldenBonusMs: number;
  copyEnabled: boolean; copySourceX: number; copySourceY: number;
  copyTargetX: number; copyTargetY: number; copyBonusMs: number;
  telegraphMs: number; sweepTelegraphMs: number; inhaleMs: number; roarMs: number;
  flashTelegraphMs: number; slamTelegraphMs: number; slamDamage: number; sweepDamage: number;
};

const time = z.int().positive().max(600000);
const x = z.int().min(0).max(MAX_WORLD_WIDTH);
const y = z.int().min(0).max(540);

export const rulesSchema = z.strictObject({
  arenaLeftX: x.optional(), arenaRightX: x.optional(), triggerX: x.optional(),
  spawnX: x.optional(), spawnY: y.optional(),
  maxHp: z.int().min(2).max(80).optional(),
  phaseTwoHp: z.int().min(1).max(79).optional(),
  counterDamage: z.int().min(1).max(20).optional(),
  goldMs: time.optional(), silverMs: time.optional(), bronzeMs: time.optional(),
  qrBonusMs: time.optional(), goldenBonusMs: time.optional(),
  copyEnabled: z.boolean().optional(),
  copySourceX: x.optional(), copySourceY: y.optional(),
  copyTargetX: x.optional(), copyTargetY: y.optional(),
  copyBonusMs: time.optional(),
  telegraphMs: time.optional(), sweepTelegraphMs: time.optional(),
  inhaleMs: time.optional(), roarMs: time.optional(),
  flashTelegraphMs: time.optional(), slamTelegraphMs: time.optional(),
  slamDamage: z.int().min(1).max(9).optional(),
  sweepDamage: z.int().min(1).max(9).optional()
});

export const RULE_LIMITS: Record<RuleKey, { min: number; max: number; unit: string; label: string; kind: 'int' | 'bool' }> = {
  arenaLeftX: { min: 0, max: MAX_WORLD_WIDTH, unit: 'px', label: 'Arena izquierda', kind: 'int' },
  arenaRightX: { min: 0, max: MAX_WORLD_WIDTH, unit: 'px', label: 'Arena derecha', kind: 'int' },
  triggerX: { min: 0, max: MAX_WORLD_WIDTH, unit: 'px', label: 'Activación', kind: 'int' },
  spawnX: { min: 0, max: MAX_WORLD_WIDTH, unit: 'px', label: 'Jefe X', kind: 'int' },
  spawnY: { min: 0, max: 540, unit: 'px', label: 'Jefe Y', kind: 'int' },
  maxHp: { min: 2, max: 80, unit: 'HP', label: 'Vida del jefe', kind: 'int' },
  phaseTwoHp: { min: 1, max: 79, unit: 'HP', label: 'Fase 2', kind: 'int' },
  counterDamage: { min: 1, max: 20, unit: 'HP', label: 'Daño de copia', kind: 'int' },
  goldMs: { min: 1, max: 600000, unit: 'ms', label: 'Oro', kind: 'int' },
  silverMs: { min: 1, max: 600000, unit: 'ms', label: 'Plata', kind: 'int' },
  bronzeMs: { min: 1, max: 600000, unit: 'ms', label: 'Bronce', kind: 'int' },
  qrBonusMs: { min: 1, max: 600000, unit: 'ms', label: 'Bonus QR', kind: 'int' },
  goldenBonusMs: { min: 1, max: 600000, unit: 'ms', label: 'Bonus dorado', kind: 'int' },
  copyEnabled: { min: 0, max: 1, unit: '', label: 'Copia al carbón', kind: 'bool' },
  copySourceX: { min: 0, max: MAX_WORLD_WIDTH, unit: 'px', label: 'Copia origen X', kind: 'int' },
  copySourceY: { min: 0, max: 540, unit: 'px', label: 'Copia origen Y', kind: 'int' },
  copyTargetX: { min: 0, max: MAX_WORLD_WIDTH, unit: 'px', label: 'Copia destino X', kind: 'int' },
  copyTargetY: { min: 0, max: 540, unit: 'px', label: 'Copia destino Y', kind: 'int' },
  copyBonusMs: { min: 1, max: 600000, unit: 'ms', label: 'Bonus de copia', kind: 'int' },
  telegraphMs: { min: 1, max: 600000, unit: 'ms', label: 'Aviso de sello', kind: 'int' },
  sweepTelegraphMs: { min: 1, max: 600000, unit: 'ms', label: 'Aviso de barrido', kind: 'int' },
  inhaleMs: { min: 1, max: 600000, unit: 'ms', label: 'Inhalación', kind: 'int' },
  roarMs: { min: 1, max: 600000, unit: 'ms', label: 'Rugido', kind: 'int' },
  flashTelegraphMs: { min: 1, max: 600000, unit: 'ms', label: 'Aviso de flash', kind: 'int' },
  slamTelegraphMs: { min: 1, max: 600000, unit: 'ms', label: 'Aviso de impacto', kind: 'int' },
  slamDamage: { min: 1, max: 9, unit: 'HP', label: 'Daño de impacto', kind: 'int' },
  sweepDamage: { min: 1, max: 9, unit: 'HP', label: 'Daño de barrido', kind: 'int' }
};

const ARENA: Record<RuleTemplate, Pick<ResolvedRules, 'arenaLeftX' | 'arenaRightX' | 'triggerX' | 'spawnX' | 'spawnY' | 'maxHp'>> = {
  impuestos: { arenaLeftX: 1900, arenaRightX: 2780, triggerX: 1960, spawnX: 2666, spawnY: 428, maxHp: 22 },
  derechos_reales: { arenaLeftX: 1880, arenaRightX: 2780, triggerX: 1940, spawnX: 2640, spawnY: 436, maxHp: 26 },
  transito: { arenaLeftX: 1900, arenaRightX: 2780, triggerX: 1960, spawnX: 2640, spawnY: 444, maxHp: 24 },
  aduana: { arenaLeftX: 1900, arenaRightX: 2780, triggerX: 1960, spawnX: 2640, spawnY: 442, maxHp: 26 }
};

const MEDALS: Record<RuleTemplate, TargetTimes> = {
  impuestos: { goldMs: 28000, silverMs: 42000, bronzeMs: 65000 },
  derechos_reales: { goldMs: 32000, silverMs: 48000, bronzeMs: 75000 },
  transito: { goldMs: 34000, silverMs: 52000, bronzeMs: 80000 },
  aduana: { goldMs: 36000, silverMs: 55000, bronzeMs: 85000 }
};

export function defaultPhaseTwoHp(template: RuleTemplate, maxHp: number): number {
  return template === 'impuestos' ? Math.floor(maxHp / 2) : Math.ceil(maxHp / 2) - 1;
}

export function defaultRules(template: RuleTemplate, worldWidth = DEFAULT_WORLD_WIDTH, maxHp?: number): ResolvedRules {
  const dx = arenaShift(worldWidth);
  const arena = ARENA[template];
  const hp = maxHp ?? arena.maxHp;
  const medals = MEDALS[template];
  return {
    arenaLeftX: arena.arenaLeftX + dx, arenaRightX: arena.arenaRightX + dx,
    triggerX: arena.triggerX + dx, spawnX: arena.spawnX + dx, spawnY: arena.spawnY,
    maxHp: hp, phaseTwoHp: defaultPhaseTwoHp(template, hp), counterDamage: 2,
    goldMs: medals.goldMs, silverMs: medals.silverMs, bronzeMs: medals.bronzeMs,
    qrBonusMs: 500, goldenBonusMs: 1500,
    copyEnabled: template === 'impuestos',
    copySourceX: 122, copySourceY: 492, copyTargetX: 340, copyTargetY: 399, copyBonusMs: 1000,
    telegraphMs: 700, sweepTelegraphMs: template === 'transito' ? 720 : 560,
    inhaleMs: 360, roarMs: 1120, flashTelegraphMs: 620, slamTelegraphMs: 650,
    slamDamage: 1, sweepDamage: 1
  };
}

function readInt(rules: RuleMap | undefined, key: RuleKey, fallback: number): number {
  const value = rules?.[key];
  return typeof value === 'number' ? value : fallback;
}

export function resolveRules(template: RuleTemplate, map: { worldWidth?: number; rules?: RuleMap }): ResolvedRules {
  const width = map.worldWidth ?? DEFAULT_WORLD_WIDTH;
  const inherited = defaultRules(template, width, readInt(map.rules, 'maxHp', ARENA[template].maxHp));
  const rules = map.rules;
  const copy = rules?.copyEnabled;
  return {
    arenaLeftX: readInt(rules, 'arenaLeftX', inherited.arenaLeftX),
    arenaRightX: readInt(rules, 'arenaRightX', inherited.arenaRightX),
    triggerX: readInt(rules, 'triggerX', inherited.triggerX),
    spawnX: readInt(rules, 'spawnX', inherited.spawnX),
    spawnY: readInt(rules, 'spawnY', inherited.spawnY),
    maxHp: inherited.maxHp,
    phaseTwoHp: readInt(rules, 'phaseTwoHp', inherited.phaseTwoHp),
    counterDamage: readInt(rules, 'counterDamage', inherited.counterDamage),
    goldMs: readInt(rules, 'goldMs', inherited.goldMs),
    silverMs: readInt(rules, 'silverMs', inherited.silverMs),
    bronzeMs: readInt(rules, 'bronzeMs', inherited.bronzeMs),
    qrBonusMs: readInt(rules, 'qrBonusMs', inherited.qrBonusMs),
    goldenBonusMs: readInt(rules, 'goldenBonusMs', inherited.goldenBonusMs),
    copyEnabled: typeof copy === 'boolean' ? copy : inherited.copyEnabled,
    copySourceX: readInt(rules, 'copySourceX', inherited.copySourceX),
    copySourceY: readInt(rules, 'copySourceY', inherited.copySourceY),
    copyTargetX: readInt(rules, 'copyTargetX', inherited.copyTargetX),
    copyTargetY: readInt(rules, 'copyTargetY', inherited.copyTargetY),
    copyBonusMs: readInt(rules, 'copyBonusMs', inherited.copyBonusMs),
    telegraphMs: readInt(rules, 'telegraphMs', inherited.telegraphMs),
    sweepTelegraphMs: readInt(rules, 'sweepTelegraphMs', inherited.sweepTelegraphMs),
    inhaleMs: readInt(rules, 'inhaleMs', inherited.inhaleMs),
    roarMs: readInt(rules, 'roarMs', inherited.roarMs),
    flashTelegraphMs: readInt(rules, 'flashTelegraphMs', inherited.flashTelegraphMs),
    slamTelegraphMs: readInt(rules, 'slamTelegraphMs', inherited.slamTelegraphMs),
    slamDamage: readInt(rules, 'slamDamage', inherited.slamDamage),
    sweepDamage: readInt(rules, 'sweepDamage', inherited.sweepDamage)
  };
}

export function compactRules(rules?: RuleMap): RuleMap | undefined {
  if (!rules) return undefined;
  const next: RuleMap = {};
  for (const key of RULE_KEYS) {
    const value = rules[key];
    if (value === undefined) continue;
    Object.assign(next, { [key]: value });
  }
  return Object.keys(next).length ? next : undefined;
}

export function rulesIssue(template: RuleTemplate, map: { worldWidth?: number; rules?: RuleMap }): string | null {
  const width = map.worldWidth ?? DEFAULT_WORLD_WIDTH;
  const rules = resolveRules(template, map);
  if (rules.arenaLeftX >= rules.arenaRightX) return 'La arena izquierda debe quedar antes que la derecha.';
  if (rules.arenaRightX > width) return 'La arena derecha queda fuera del ancho del nivel.';
  if (rules.triggerX < rules.arenaLeftX || rules.triggerX >= rules.arenaRightX) {
    return 'La activación debe quedar dentro de la arena.';
  }
  if (rules.spawnX <= rules.arenaLeftX || rules.spawnX >= rules.arenaRightX) {
    return 'El jefe debe aparecer dentro de la arena.';
  }
  if (rules.phaseTwoHp >= rules.maxHp) return 'La fase 2 debe empezar con menos vida que el máximo del jefe.';
  if (!(rules.goldMs < rules.silverMs && rules.silverMs < rules.bronzeMs)) {
    return 'Las medallas deben cumplir oro < plata < bronce.';
  }
  if (rules.copyEnabled) {
    const inside = (value: number) => value >= 0 && value <= width;
    if (![rules.copySourceX, rules.copyTargetX].every(inside)) return 'La copia al carbón queda fuera del ancho del nivel.';
  }
  if (template === 'impuestos' && rules.inhaleMs >= rules.roarMs) {
    return 'La inhalación debe durar menos que el rugido.';
  }
  return null;
}

export function shiftRuleCoords(rules: RuleMap | undefined, cutX: number, dx: number): RuleMap | undefined {
  if (!rules || dx === 0) return rules;
  const next: RuleMap = { ...rules };
  for (const key of ['arenaLeftX', 'arenaRightX', 'triggerX', 'spawnX'] as const) {
    const value = next[key];
    if (typeof value === 'number') next[key] = value + dx;
  }
  for (const key of ['copySourceX', 'copyTargetX'] as const) {
    const value = next[key];
    if (typeof value === 'number' && value >= cutX) next[key] = value + dx;
  }
  return compactRules(next);
}

export function applyRulesToLevel(level: LevelDefinition, template: RuleTemplate, map: { worldWidth?: number; rules?: RuleMap }): LevelDefinition {
  const worldWidth = map.worldWidth ?? DEFAULT_WORLD_WIDTH;
  const rules = resolveRules(template, { ...map, worldWidth });
  const dx = rules.arenaLeftX - defaultRules(template, worldWidth).arenaLeftX;
  const boss: BossDef = {
    ...level.boss,
    maxHp: rules.maxHp,
    phaseTwoHp: rules.phaseTwoHp,
    counterDamage: rules.counterDamage,
    spawnX: rules.spawnX,
    spawnY: rules.spawnY,
    triggerX: rules.triggerX,
    arenaLeftX: rules.arenaLeftX,
    arenaRightX: rules.arenaRightX,
    roar: level.boss.roar && { ...level.boss.roar, inhaleMs: rules.inhaleMs, roarMs: rules.roarMs },
    registrySeal: level.boss.registrySeal && {
      ...level.boss.registrySeal,
      telegraphMs: rules.telegraphMs,
      sweepTelegraphMs: rules.sweepTelegraphMs,
      folioSpawns: level.boss.registrySeal.folioSpawns.map((spawn) => ({ ...spawn, x: spawn.x + dx }))
    },
    trafficRadar: level.boss.trafficRadar && {
      ...level.boss.trafficRadar,
      flashTelegraphMs: rules.flashTelegraphMs,
      sweepTelegraphMs: rules.sweepTelegraphMs,
      sweepDamage: rules.sweepDamage
    },
    customsHolder: level.boss.customsHolder && {
      ...level.boss.customsHolder,
      slamTelegraphMs: rules.slamTelegraphMs,
      slamDamage: rules.slamDamage
    }
  };
  return {
    ...level,
    worldWidth,
    qrBonusMs: rules.qrBonusMs,
    goldenBonusMs: rules.goldenBonusMs,
    targetTimes: { goldMs: rules.goldMs, silverMs: rules.silverMs, bronzeMs: rules.bronzeMs },
    copyPuzzle: rules.copyEnabled ? {
      source: { x: rules.copySourceX, y: rules.copySourceY },
      target: { x: rules.copyTargetX, y: rules.copyTargetY },
      bonusMs: rules.copyBonusMs
    } : undefined,
    boss
  };
}

export function isRuleTemplate(value: string): value is RuleTemplate {
  return (RULE_TEMPLATES as readonly string[]).includes(value);
}
