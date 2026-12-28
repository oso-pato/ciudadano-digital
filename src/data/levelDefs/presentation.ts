import { z } from 'zod';
import type { RuleTemplate } from './rules';

export const LAYER_KEYS = [
  '',
  'bg_far_impuestos', 'bg_mid_impuestos', 'bg_near_impuestos',
  'bg_far_derechos_reales', 'bg_mid_derechos_reales', 'bg_near_derechos_reales',
  'bg_far_transito', 'bg_mid_transito', 'bg_near_transito',
  'bg_far_aduana', 'bg_mid_aduana', 'bg_near_aduana',
  'player_sheet', 'player_actions', 'funcionarios', 'jefes', 'gargola', 'boss_shelf',
  'player', 'boss_taxes', 'boss_registry', 'minion_inspector', 'minion_cajero', 'minion_tramoyista'
] as const;

export const PLAYER_KEYS = ['', 'player_sheet', 'player_actions', 'player', 'player_walk_1', 'player_jump', 'player_dash'] as const;
export const MINION_KEYS = ['', 'funcionarios', 'minion_inspector', 'minion_archivador', 'minion_cajero', 'minion_tramoyista'] as const;
export const BOSS_KEYS = ['', 'jefes', 'gargola', 'boss_nivel_2', 'boss_taxes', 'boss_registry', 'boss_traffic_radar', 'boss_customs_holder'] as const;

export const PRESENTATION_KEYS = [
  'farKey', 'midKey', 'nearKey',
  'farParallax', 'midParallax', 'nearParallax',
  'farOpacity', 'midOpacity', 'nearOpacity',
  'farTint', 'midTint', 'nearTint',
  'farDepth', 'midDepth', 'nearDepth',
  'playerKey', 'playerFrame', 'playerScale', 'playerAnchorX', 'playerAnchorY',
  'playerTint', 'playerOpacity', 'playerDepth',
  'minionKey', 'minionFrame', 'minionScale', 'minionAnchorX', 'minionAnchorY',
  'minionTint', 'minionOpacity', 'minionDepth',
  'bossKey', 'bossFrame', 'bossScale', 'bossAnchorX', 'bossAnchorY',
  'bossTint', 'bossOpacity', 'bossDepth'
] as const;

export type PresentationKey = typeof PRESENTATION_KEYS[number];
export type PresentationValue = number | string;
export type PresentationMap = Partial<Record<PresentationKey, PresentationValue>>;
export type PresentationKind = 'int' | 'color' | 'key';

export type ResolvedPresentation = {
  farKey: string; midKey: string; nearKey: string;
  farParallax: number; midParallax: number; nearParallax: number;
  farOpacity: number; midOpacity: number; nearOpacity: number;
  farTint: number; midTint: number; nearTint: number;
  farDepth: number; midDepth: number; nearDepth: number;
  playerKey: string; playerFrame: number; playerScale: number; playerAnchorX: number; playerAnchorY: number;
  playerTint: number; playerOpacity: number; playerDepth: number;
  minionKey: string; minionFrame: number; minionScale: number; minionAnchorX: number; minionAnchorY: number;
  minionTint: number; minionOpacity: number; minionDepth: number;
  bossKey: string; bossFrame: number; bossScale: number; bossAnchorX: number; bossAnchorY: number;
  bossTint: number; bossOpacity: number; bossDepth: number;
};

const key = (values: readonly string[]) => z.enum(values as [string, ...string[]]).optional();
const pct = (min: number, max: number) => z.int().min(min).max(max).optional();
const tint = z.int().min(0).max(0xffffff).optional();
const depth = (min: number, max: number) => z.int().min(min).max(max).optional();

export const presentationSchema = z.strictObject({
  farKey: key(LAYER_KEYS), midKey: key(LAYER_KEYS), nearKey: key(LAYER_KEYS),
  farParallax: pct(0, 100), midParallax: pct(0, 100), nearParallax: pct(0, 100),
  farOpacity: pct(0, 100), midOpacity: pct(0, 100), nearOpacity: pct(0, 100),
  farTint: tint, midTint: tint, nearTint: tint,
  farDepth: depth(-50, -21), midDepth: depth(-32, -15), nearDepth: depth(-24, -1),
  playerKey: key(PLAYER_KEYS), playerFrame: pct(0, 39), playerScale: pct(50, 200),
  playerAnchorX: pct(0, 100), playerAnchorY: pct(0, 100), playerTint: tint,
  playerOpacity: pct(0, 100), playerDepth: depth(1, 40),
  minionKey: key(MINION_KEYS), minionFrame: pct(0, 39), minionScale: pct(50, 200),
  minionAnchorX: pct(0, 100), minionAnchorY: pct(0, 100), minionTint: tint,
  minionOpacity: pct(0, 100), minionDepth: depth(1, 40),
  bossKey: key(BOSS_KEYS), bossFrame: pct(0, 39), bossScale: pct(50, 200),
  bossAnchorX: pct(0, 100), bossAnchorY: pct(0, 100), bossTint: tint,
  bossOpacity: pct(0, 100), bossDepth: depth(1, 40)
});

export const PRESENTATION_LIMITS: Record<PresentationKey, {
  min: number; max: number; unit: string; label: string; kind: PresentationKind; keys?: readonly string[];
}> = {
  farKey: { min: 0, max: 0, unit: '', label: 'Capa lejana', kind: 'key', keys: LAYER_KEYS },
  midKey: { min: 0, max: 0, unit: '', label: 'Capa media', kind: 'key', keys: LAYER_KEYS },
  nearKey: { min: 0, max: 0, unit: '', label: 'Capa cercana', kind: 'key', keys: LAYER_KEYS },
  farParallax: { min: 0, max: 100, unit: '%', label: 'Paralaje lejano', kind: 'int' },
  midParallax: { min: 0, max: 100, unit: '%', label: 'Paralaje medio', kind: 'int' },
  nearParallax: { min: 0, max: 100, unit: '%', label: 'Paralaje cercano', kind: 'int' },
  farOpacity: { min: 0, max: 100, unit: '%', label: 'Opacidad lejana', kind: 'int' },
  midOpacity: { min: 0, max: 100, unit: '%', label: 'Opacidad media', kind: 'int' },
  nearOpacity: { min: 0, max: 100, unit: '%', label: 'Opacidad cercana', kind: 'int' },
  farTint: { min: 0, max: 0xffffff, unit: '', label: 'Tinte lejano', kind: 'color' },
  midTint: { min: 0, max: 0xffffff, unit: '', label: 'Tinte medio', kind: 'color' },
  nearTint: { min: 0, max: 0xffffff, unit: '', label: 'Tinte cercano', kind: 'color' },
  farDepth: { min: -50, max: -21, unit: '', label: 'Capa lejana · profundidad', kind: 'int' },
  midDepth: { min: -32, max: -15, unit: '', label: 'Capa media · profundidad', kind: 'int' },
  nearDepth: { min: -24, max: -1, unit: '', label: 'Capa cercana · profundidad', kind: 'int' },
  playerKey: { min: 0, max: 0, unit: '', label: 'Ciudadano · recurso', kind: 'key', keys: PLAYER_KEYS },
  playerFrame: { min: 0, max: 39, unit: '', label: 'Ciudadano · cuadro', kind: 'int' },
  playerScale: { min: 50, max: 200, unit: '%', label: 'Ciudadano · escala', kind: 'int' },
  playerAnchorX: { min: 0, max: 100, unit: '%', label: 'Ciudadano · ancla X', kind: 'int' },
  playerAnchorY: { min: 0, max: 100, unit: '%', label: 'Ciudadano · ancla Y', kind: 'int' },
  playerTint: { min: 0, max: 0xffffff, unit: '', label: 'Ciudadano · tinte', kind: 'color' },
  playerOpacity: { min: 0, max: 100, unit: '%', label: 'Ciudadano · opacidad', kind: 'int' },
  playerDepth: { min: 1, max: 40, unit: '', label: 'Ciudadano · capa', kind: 'int' },
  minionKey: { min: 0, max: 0, unit: '', label: 'Funcionario · recurso', kind: 'key', keys: MINION_KEYS },
  minionFrame: { min: 0, max: 39, unit: '', label: 'Funcionario · cuadro', kind: 'int' },
  minionScale: { min: 50, max: 200, unit: '%', label: 'Funcionario · escala', kind: 'int' },
  minionAnchorX: { min: 0, max: 100, unit: '%', label: 'Funcionario · ancla X', kind: 'int' },
  minionAnchorY: { min: 0, max: 100, unit: '%', label: 'Funcionario · ancla Y', kind: 'int' },
  minionTint: { min: 0, max: 0xffffff, unit: '', label: 'Funcionario · tinte', kind: 'color' },
  minionOpacity: { min: 0, max: 100, unit: '%', label: 'Funcionario · opacidad', kind: 'int' },
  minionDepth: { min: 1, max: 40, unit: '', label: 'Funcionario · capa', kind: 'int' },
  bossKey: { min: 0, max: 0, unit: '', label: 'Jefe · recurso', kind: 'key', keys: BOSS_KEYS },
  bossFrame: { min: 0, max: 39, unit: '', label: 'Jefe · cuadro', kind: 'int' },
  bossScale: { min: 50, max: 200, unit: '%', label: 'Jefe · escala', kind: 'int' },
  bossAnchorX: { min: 0, max: 100, unit: '%', label: 'Jefe · ancla X', kind: 'int' },
  bossAnchorY: { min: 0, max: 100, unit: '%', label: 'Jefe · ancla Y', kind: 'int' },
  bossTint: { min: 0, max: 0xffffff, unit: '', label: 'Jefe · tinte', kind: 'color' },
  bossOpacity: { min: 0, max: 100, unit: '%', label: 'Jefe · opacidad', kind: 'int' },
  bossDepth: { min: 1, max: 40, unit: '', label: 'Jefe · capa', kind: 'int' }
};

const BOSS_DEFAULT_KEY: Record<RuleTemplate, string> = {
  impuestos: 'gargola',
  derechos_reales: 'boss_nivel_2',
  transito: 'jefes',
  aduana: 'jefes'
};

export function defaultPresentation(template: RuleTemplate): ResolvedPresentation {
  return {
    farKey: '', midKey: '', nearKey: '',
    farParallax: 8, midParallax: 22, nearParallax: 42,
    farOpacity: 100, midOpacity: 100, nearOpacity: 100,
    farTint: 0xffffff, midTint: 0xffffff, nearTint: 0xffffff,
    farDepth: -33, midDepth: -26, nearDepth: -20,
    playerKey: 'player_sheet', playerFrame: 0, playerScale: 100, playerAnchorX: 50, playerAnchorY: 50,
    playerTint: 0xffffff, playerOpacity: 100, playerDepth: 20,
    minionKey: 'funcionarios', minionFrame: 0, minionScale: 100, minionAnchorX: 50, minionAnchorY: 50,
    minionTint: 0xffffff, minionOpacity: 100, minionDepth: 18,
    bossKey: BOSS_DEFAULT_KEY[template], bossFrame: 0, bossScale: 100, bossAnchorX: 50, bossAnchorY: 50,
    bossTint: 0xffffff, bossOpacity: 100, bossDepth: 19
  };
}

function readValue(map: PresentationMap | undefined, keyName: PresentationKey, fallback: PresentationValue): PresentationValue {
  const value = map?.[keyName];
  return value === undefined ? fallback : value;
}

export function resolvePresentation(template: RuleTemplate, map?: { presentation?: PresentationMap }): ResolvedPresentation {
  const inherited = defaultPresentation(template);
  const src = map?.presentation;
  const next = { ...inherited };
  for (const keyName of PRESENTATION_KEYS) {
    const value = readValue(src, keyName, inherited[keyName]);
    (next as Record<PresentationKey, PresentationValue>)[keyName] = value;
  }
  return next;
}

export function compactPresentation(presentation?: PresentationMap): PresentationMap | undefined {
  if (!presentation) return undefined;
  const next: PresentationMap = {};
  for (const keyName of PRESENTATION_KEYS) {
    const value = presentation[keyName];
    if (value === undefined || value === '') continue;
    next[keyName] = value;
  }
  return Object.keys(next).length ? next : undefined;
}

export function isPresentationKey(value: string): value is PresentationKey {
  return (PRESENTATION_KEYS as readonly string[]).includes(value);
}
