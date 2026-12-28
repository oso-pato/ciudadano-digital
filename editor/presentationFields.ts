import {
  PRESENTATION_KEYS, PRESENTATION_LIMITS, compactPresentation, defaultPresentation,
  resolvePresentation, type PresentationKey, type PresentationKind, type PresentationMap
} from '../src/data/levelDefs/presentation';
import type { RuleTemplate } from '../src/data/levelDefs/rules';
import type { LevelMap } from '../src/data/levelDefs/mapSchema';

export type PresentationField = {
  key: PresentationKey;
  label: string;
  unit: string;
  min: number;
  max: number;
  kind: PresentationKind;
  keys?: readonly string[];
};

export const presentationFields: PresentationField[] = PRESENTATION_KEYS.map((key) => ({
  key,
  label: PRESENTATION_LIMITS[key].unit
    ? `${PRESENTATION_LIMITS[key].label} (${PRESENTATION_LIMITS[key].unit})`
    : PRESENTATION_LIMITS[key].label,
  unit: PRESENTATION_LIMITS[key].unit,
  min: PRESENTATION_LIMITS[key].min,
  max: PRESENTATION_LIMITS[key].max,
  kind: PRESENTATION_LIMITS[key].kind,
  keys: PRESENTATION_LIMITS[key].keys
}));

export function presentationOrigin(map: LevelMap, key: PresentationKey): 'explicit' | 'inherited' {
  return map.presentation && Object.prototype.hasOwnProperty.call(map.presentation, key) ? 'explicit' : 'inherited';
}

export function shownPresentation(template: RuleTemplate, map: LevelMap, key: PresentationKey): number | string {
  return resolvePresentation(template, map)[key];
}

export function parsePresentation(key: PresentationKey, raw: string): number | string {
  const spec = PRESENTATION_LIMITS[key];
  if (spec.kind === 'key') {
    if (!spec.keys?.includes(raw)) return `${spec.label} no admite esa clave.`;
    return raw;
  }
  const value = spec.kind === 'color' && raw.startsWith('#') ? Number.parseInt(raw.slice(1), 16) : Number(raw);
  if (!Number.isInteger(value)) return `${spec.label} debe ser un entero.`;
  if (value < spec.min) return `${spec.label} debe ser ≥ ${spec.min}${spec.unit ? ' ' + spec.unit : ''}.`;
  if (value > spec.max) return `${spec.label} debe ser ≤ ${spec.max}${spec.unit ? ' ' + spec.unit : ''}.`;
  return value;
}

export function writePresentation(map: LevelMap, key: PresentationKey, value: number | string): LevelMap {
  return { ...map, presentation: compactPresentation({ ...map.presentation, [key]: value }) as LevelMap['presentation'] };
}

export function inheritPresentation(map: LevelMap, key: PresentationKey): LevelMap {
  const next: PresentationMap = { ...map.presentation };
  delete next[key];
  const presentation = compactPresentation(next);
  const draft = { ...map };
  if (presentation) draft.presentation = presentation as LevelMap['presentation'];
  else delete draft.presentation;
  return draft;
}

export function restorePresentation(map: LevelMap): LevelMap {
  const draft = { ...map };
  delete draft.presentation;
  return draft;
}

export function hasCustomPresentation(map: LevelMap): boolean {
  return Boolean(compactPresentation(map.presentation));
}

export function inheritedPresentationLabel(template: RuleTemplate, key: PresentationKey): string {
  const value = defaultPresentation(template)[key];
  return value === '' ? 'procedural del escenario' : String(value);
}
