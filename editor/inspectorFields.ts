import { MAX_WORLD_WIDTH } from '../src/data/levelDefs/mapWorld';
import { mapWidth, type Piece } from './model';
import type { LevelMap } from '../src/data/levelDefs/mapSchema';

export type Item = Piece['item'];
export type FieldKind = 'int' | 'text' | 'bool' | 'color';
export type FieldValue = string | number | boolean;

export type FieldSpec = {
  key: string;
  label: string;
  kind: FieldKind;
  optional: boolean;
  inherited?: FieldValue;
  min?: number;
  max?: number;
};

const x = (worldWidth: number): FieldSpec =>
  ({ key: 'x', label: 'X', kind: 'int', optional: false, min: 0, max: worldWidth });
const y: FieldSpec = { key: 'y', label: 'Y', kind: 'int', optional: false, min: 0, max: 540 };
const floorY: FieldSpec = { key: 'floorY', label: 'Y del suelo', kind: 'int', optional: false, min: 0, max: 540 };
const width = (worldWidth: number, optional: boolean, inherited?: number): FieldSpec =>
  ({ key: 'width', label: 'Ancho', kind: 'int', optional, inherited, min: 1, max: worldWidth });
const height = (optional: boolean, inherited?: number): FieldSpec =>
  ({ key: 'height', label: 'Alto', kind: 'int', optional, inherited, min: 1, max: 540 });
const label = (inherited = ''): FieldSpec =>
  ({ key: 'label', label: 'Etiqueta', kind: 'text', optional: true, inherited });
const labelOffsetY = (inherited: number): FieldSpec =>
  ({ key: 'labelOffsetY', label: 'Texto Y', kind: 'int', optional: true, inherited, min: -540, max: 540 });
const time = (key: string, labelText: string, optional: boolean, inherited?: number): FieldSpec =>
  ({ key, label: labelText, kind: 'int', optional, inherited, min: optional && inherited === 0 ? 0 : 1, max: 600000 });
const damage: FieldSpec = { key: 'damage', label: 'Daño', kind: 'int', optional: true, inherited: 1, min: 1, max: 100 };

export function fieldsFor(piece: Piece, worldWidth = MAX_WORLD_WIDTH, map?: LevelMap): FieldSpec[] {
  if (piece.group === 'spawn') return [x(worldWidth), y];
  if (piece.group === 'platforms') {
    return [x(worldWidth), y, width(worldWidth, false), height(false), label(), labelOffsetY(18),
      { key: 'temporary', label: 'Temporal', kind: 'bool', optional: true, inherited: false },
      { key: 'tint', label: 'Tinte', kind: 'color', optional: true, min: 0, max: 0xffffff }];
  }
  if (piece.group === 'hazards') {
    return [x(worldWidth), y, width(worldWidth, false), height(false), label(),
      { key: 'labelOffsetX', label: 'Texto X', kind: 'int', optional: true, inherited: 0, min: -540, max: 540 },
      labelOffsetY(-18)];
  }
  if (piece.group === 'tokens') {
    const golden = 'golden' in piece.item && piece.item.golden === true;
    const inheritedBonus = golden ? (map?.rules?.goldenBonusMs ?? 1500) : (map?.rules?.qrBonusMs ?? 500);
    return [x(worldWidth), y, label(),
      { key: 'hudLabel', label: 'Título HUD', kind: 'text', optional: true, inherited: '' },
      { key: 'golden', label: 'Dorado', kind: 'bool', optional: true, inherited: false },
      time('bonusMs', 'Premio (ms)', true, inheritedBonus)];
  }
  if (piece.group === 'minions') {
    return [x(worldWidth), y,
      { key: 'patrolMinX', label: 'Patrulla · inicio', kind: 'int', optional: false, min: 0, max: worldWidth },
      { key: 'patrolMaxX', label: 'Patrulla · fin', kind: 'int', optional: false, min: 0, max: worldWidth }];
  }
  if (piece.group === 'stampPresses') {
    return [x(worldWidth), floorY, time('periodMs', 'Ciclo (ms)', false), time('telegraphMs', 'Aviso (ms)', false),
      time('slamMs', 'Golpe (ms)', false), time('offsetMs', 'Desfase (ms)', true, 0),
      { key: 'plateWidth', label: 'Ancho', kind: 'int', optional: true, inherited: 96, min: 1, max: worldWidth },
      { key: 'travel', label: 'Recorrido', kind: 'int', optional: true, inherited: 130, min: 1, max: 540 },
      damage, label('SELLO DENEGADO')];
  }
  if (piece.group === 'boostPads') {
    return [x(worldWidth), floorY, width(worldWidth, true, 72), height(true, 16),
      { key: 'launchVelocityY', label: 'Impulso Y', kind: 'int', optional: false, min: -5000, max: -1 },
      time('cooldownMs', 'Pausa (ms)', true, 700), label('TRÁMITE EXPRESS'), labelOffsetY(-34)];
  }
  if (piece.group === 'trafficLights') {
    return [x(worldWidth), floorY, time('greenMs', 'Verde (ms)', false), time('yellowMs', 'Ámbar (ms)', false),
      time('redMs', 'Rojo (ms)', false), time('offsetMs', 'Desfase (ms)', true, 0),
      width(worldWidth, true, 220), time('violationCooldownMs', 'Multa (ms)', true, 1700),
      damage, label('SEMÁFORO')];
  }
  return [x(worldWidth), floorY, width(worldWidth, false), height(true, 14),
    { key: 'speed', label: 'Velocidad', kind: 'int', optional: false, min: -5000, max: 5000 },
    label('CINTA DE CARGA')];
}

export function isExplicit(item: Item, spec: FieldSpec): boolean {
  return !spec.optional || Object.prototype.hasOwnProperty.call(item, spec.key);
}

export function shownValue(item: Item, spec: FieldSpec): FieldValue | undefined {
  if (isExplicit(item, spec)) {
    const value = (item as Record<string, FieldValue | undefined>)[spec.key];
    return value;
  }
  return spec.inherited;
}

export function toHex(value: number): string {
  return '#' + value.toString(16).padStart(6, '0');
}

export function parseField(spec: FieldSpec, raw: string | boolean, worldWidth: number): FieldValue | string {
  if (spec.kind === 'bool') return Boolean(raw);
  if (spec.kind === 'text') {
    const text = String(raw);
    if (text.length > 100) return `${spec.label} admite hasta 100 caracteres.`;
    return text;
  }
  if (spec.kind === 'color') {
    const text = String(raw).trim();
    const value = text.startsWith('#') ? Number.parseInt(text.slice(1), 16) : Number(text);
    if (!Number.isInteger(value) || value < 0 || value > 0xffffff) return 'El tinte debe ser un color de 0 a 16777215.';
    return value;
  }
  const value = typeof raw === 'boolean' ? Number.NaN : Number(raw);
  const min = spec.key === 'x' || spec.key === 'patrolMinX' || spec.key === 'patrolMaxX' || spec.key === 'width' || spec.key === 'plateWidth'
    ? spec.min ?? 0
    : spec.min;
  const max = spec.key === 'x' || spec.key === 'patrolMinX' || spec.key === 'patrolMaxX' || spec.key === 'width' || spec.key === 'plateWidth'
    ? Math.min(spec.max ?? worldWidth, worldWidth)
    : spec.max;
  if (!Number.isInteger(value)) return `${spec.label} debe ser un entero.`;
  if (min !== undefined && value < min) return `${spec.label} debe ser ≥ ${min}.`;
  if (max !== undefined && value > max) return `${spec.label} debe ser ≤ ${max}.`;
  return value;
}

export function writeField(item: Item, key: string, value: FieldValue): Item {
  return { ...item, [key]: value };
}

export function inheritField(item: Item, key: string): Item {
  const next = { ...item } as Item & Record<string, FieldValue | undefined>;
  delete next[key];
  return next;
}

export function fieldOrigin(item: Item, spec: FieldSpec): 'required' | 'explicit' | 'inherited' {
  if (!spec.optional) return 'required';
  return isExplicit(item, spec) ? 'explicit' : 'inherited';
}

export function specsFor(piece: Piece, map: LevelMap): FieldSpec[] {
  return fieldsFor(piece, mapWidth(map), map);
}
