import {
  RULE_LIMITS, compactRules, resolveRules,
  type RuleKey, type RuleMap, type RuleTemplate
} from '../src/data/levelDefs/rules';
import type { LevelMap } from '../src/data/levelDefs/mapSchema';

export type RuleField = {
  key: RuleKey;
  label: string;
  unit: string;
  min: number;
  max: number;
  kind: 'int' | 'bool';
};

const COMMON: RuleKey[] = [
  'arenaLeftX', 'arenaRightX', 'triggerX', 'spawnX', 'spawnY',
  'maxHp', 'phaseTwoHp', 'counterDamage',
  'goldMs', 'silverMs', 'bronzeMs', 'qrBonusMs', 'goldenBonusMs',
  'copyEnabled', 'copySourceX', 'copySourceY', 'copyTargetX', 'copyTargetY', 'copyBonusMs'
];

const EXTRA: Record<RuleTemplate, RuleKey[]> = {
  impuestos: ['inhaleMs', 'roarMs'],
  derechos_reales: ['telegraphMs', 'sweepTelegraphMs'],
  transito: ['flashTelegraphMs', 'sweepTelegraphMs', 'sweepDamage'],
  aduana: ['slamTelegraphMs', 'slamDamage']
};

export function ruleFields(template: RuleTemplate): RuleField[] {
  return [...COMMON, ...EXTRA[template]].map((key) => ({
    key,
    label: RULE_LIMITS[key].unit ? `${RULE_LIMITS[key].label} (${RULE_LIMITS[key].unit})` : RULE_LIMITS[key].label,
    unit: RULE_LIMITS[key].unit,
    min: RULE_LIMITS[key].min,
    max: RULE_LIMITS[key].max,
    kind: RULE_LIMITS[key].kind
  }));
}

export function ruleOrigin(map: LevelMap, key: RuleKey): 'explicit' | 'inherited' {
  return map.rules && Object.prototype.hasOwnProperty.call(map.rules, key) ? 'explicit' : 'inherited';
}

export function shownRule(template: RuleTemplate, map: LevelMap, key: RuleKey): number | boolean {
  return resolveRules(template, map)[key];
}

export function parseRule(key: RuleKey, raw: string | boolean): number | boolean | string {
  const spec = RULE_LIMITS[key];
  if (spec.kind === 'bool') return Boolean(raw);
  const value = Number(raw);
  if (!Number.isInteger(value)) return `${spec.label} debe ser un entero.`;
  if (value < spec.min) return `${spec.label} debe ser ≥ ${spec.min} ${spec.unit}.`;
  if (value > spec.max) return `${spec.label} debe ser ≤ ${spec.max} ${spec.unit}.`;
  return value;
}

export function writeRule(map: LevelMap, key: RuleKey, value: number | boolean): LevelMap {
  return { ...map, rules: compactRules({ ...map.rules, [key]: value }) };
}

export function inheritRule(map: LevelMap, key: RuleKey): LevelMap {
  const next: RuleMap = { ...map.rules };
  delete next[key];
  const rules = compactRules(next);
  const draft = { ...map };
  if (rules) draft.rules = rules;
  else delete draft.rules;
  return draft;
}

export function restoreRules(map: LevelMap): LevelMap {
  const draft = { ...map };
  delete draft.rules;
  return draft;
}

export function hasCustomRules(map: LevelMap): boolean {
  return Boolean(compactRules(map.rules));
}
