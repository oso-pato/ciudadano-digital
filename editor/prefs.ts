export const PREFS_KEY = 'ciudadano-digital-editor-prefs';

export const PREF_KEYS = [
  'gridSize', 'snapSize', 'nudgePx', 'nudgeShiftPx',
  'zoomDefault', 'zoomMin', 'zoomMax', 'zoomStep', 'zoomWheel'
] as const;
export type PrefKey = typeof PREF_KEYS[number];

export const SHORTCUT_KEYS = [
  'grid', 'snap', 'save', 'undo', 'redo', 'duplicate', 'delete', 'play', 'zoomIn', 'zoomOut', 'fit'
] as const;
export type ShortcutKey = typeof SHORTCUT_KEYS[number];

export type EditorPrefs = Record<PrefKey, number> & {
  gridOnStart: boolean;
  snapOnStart: boolean;
  shortcuts: Record<ShortcutKey, string>;
};

export const PREF_LIMITS: Record<PrefKey, { min: number; max: number; unit: string; label: string }> = {
  gridSize: { min: 4, max: 64, unit: 'px', label: 'Cuadrícula' },
  snapSize: { min: 1, max: 64, unit: 'px', label: 'Ajuste' },
  nudgePx: { min: 1, max: 32, unit: 'px', label: 'Flecha' },
  nudgeShiftPx: { min: 1, max: 64, unit: 'px', label: 'Mayús + flecha' },
  zoomDefault: { min: 12, max: 300, unit: '%', label: 'Zoom inicial' },
  zoomMin: { min: 5, max: 100, unit: '%', label: 'Zoom mínimo' },
  zoomMax: { min: 100, max: 800, unit: '%', label: 'Zoom máximo' },
  zoomStep: { min: 105, max: 200, unit: '×100', label: 'Paso de zoom' },
  zoomWheel: { min: 102, max: 150, unit: '×100', label: 'Rueda de zoom' }
};

export const SHORTCUT_LABELS: Record<ShortcutKey, string> = {
  grid: 'Cuadrícula', snap: 'Ajuste', save: 'Guardar', undo: 'Deshacer', redo: 'Rehacer',
  duplicate: 'Duplicar', delete: 'Eliminar', play: 'Probar', zoomIn: 'Acercar', zoomOut: 'Alejar', fit: 'Mapa completo'
};

export const DEFAULT_PREFS: EditorPrefs = {
  gridSize: 16, snapSize: 16, nudgePx: 1, nudgeShiftPx: 16,
  zoomDefault: 100, zoomMin: 12, zoomMax: 300, zoomStep: 120, zoomWheel: 110,
  gridOnStart: false, snapOnStart: false,
  shortcuts: {
    grid: 'g', snap: 'm', save: 'ctrl+s', undo: 'ctrl+z', redo: 'ctrl+shift+z',
    duplicate: 'ctrl+d', delete: 'delete', play: 'f5', zoomIn: '+', zoomOut: '-', fit: '0'
  }
};

const KEY_RE = /^(ctrl\+)?(shift\+)?(alt\+)?([a-z0-9]|f[1-9]|f1[0-2]|delete|backspace|\+|-|=|0)$/;

export function clonePrefs(prefs: EditorPrefs): EditorPrefs {
  return { ...prefs, shortcuts: { ...prefs.shortcuts } };
}

export function samePrefs(a: EditorPrefs, b: EditorPrefs): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function parsePref(key: PrefKey, raw: string, current: EditorPrefs): number | string {
  const value = Number(raw);
  const spec = PREF_LIMITS[key];
  if (!Number.isInteger(value)) return `${spec.label} debe ser un entero.`;
  if (value < spec.min) return `${spec.label} debe ser ≥ ${spec.min} ${spec.unit}.`;
  if (value > spec.max) return `${spec.label} debe ser ≤ ${spec.max} ${spec.unit}.`;
  if (key === 'zoomMin' && value > current.zoomMax) return 'El zoom mínimo no puede superar el máximo.';
  if (key === 'zoomMax' && value < current.zoomMin) return 'El zoom máximo no puede ser menor que el mínimo.';
  if (key === 'zoomDefault' && (value < current.zoomMin || value > current.zoomMax)) {
    return `El zoom inicial debe estar entre ${current.zoomMin} % y ${current.zoomMax} %.`;
  }
  return value;
}

export function normalizeShortcut(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, '');
}

export function parseShortcut(key: ShortcutKey, raw: string, current: EditorPrefs): string | { error: string } {
  const value = normalizeShortcut(raw);
  if (!KEY_RE.test(value)) return { error: `${SHORTCUT_LABELS[key]} admite una tecla, con Ctrl, Mayús o Alt.` };
  const clash = SHORTCUT_KEYS.find(other => other !== key && current.shortcuts[other] === value);
  if (clash) return { error: `${SHORTCUT_LABELS[key]} choca con ${SHORTCUT_LABELS[clash]}.` };
  return value;
}

export function eventShortcut(e: KeyboardEvent): string {
  const key = e.key === ' ' ? 'space' : e.key.toLowerCase();
  const parts: string[] = [];
  if (e.ctrlKey || e.metaKey) parts.push('ctrl');
  if (e.shiftKey) parts.push('shift');
  if (e.altKey) parts.push('alt');
  parts.push(key === 'escape' ? 'escape' : key);
  return parts.join('+');
}

export function matchShortcut(e: KeyboardEvent, binding: string): boolean {
  return eventShortcut(e) === binding;
}

export function readPrefs(storage: Pick<Storage, 'getItem'> = localStorage): EditorPrefs {
  try {
    const raw = storage.getItem(PREFS_KEY);
    if (!raw) return clonePrefs(DEFAULT_PREFS);
    return sanitizePrefs(JSON.parse(raw) as unknown);
  } catch {
    return clonePrefs(DEFAULT_PREFS);
  }
}

export function writePrefs(prefs: EditorPrefs, storage: Pick<Storage, 'setItem'> = localStorage) {
  storage.setItem(PREFS_KEY, JSON.stringify(prefs));
}

export function sanitizePrefs(input: unknown): EditorPrefs {
  const next = clonePrefs(DEFAULT_PREFS);
  if (!input || typeof input !== 'object') return next;
  const data = input as Record<string, unknown>;
  for (const key of PREF_KEYS) {
    const parsed = parsePref(key, String(data[key] ?? next[key]), next);
    if (typeof parsed === 'number') next[key] = parsed;
  }
  if (typeof data.gridOnStart === 'boolean') next.gridOnStart = data.gridOnStart;
  if (typeof data.snapOnStart === 'boolean') next.snapOnStart = data.snapOnStart;
  const shortcuts = data.shortcuts;
  if (shortcuts && typeof shortcuts === 'object') {
    for (const key of SHORTCUT_KEYS) {
      const parsed = parseShortcut(key, String((shortcuts as Record<string, unknown>)[key] ?? next.shortcuts[key]), next);
      if (typeof parsed === 'string') next.shortcuts[key] = parsed;
    }
  }
  if (next.zoomDefault < next.zoomMin) next.zoomDefault = next.zoomMin;
  if (next.zoomDefault > next.zoomMax) next.zoomDefault = next.zoomMax;
  return next;
}

export function prefsIssue(prefs: EditorPrefs): string | null {
  for (const key of PREF_KEYS) {
    const parsed = parsePref(key, String(prefs[key]), prefs);
    if (typeof parsed === 'string') return parsed;
  }
  const seen = new Set<string>();
  for (const key of SHORTCUT_KEYS) {
    const parsed = parseShortcut(key, prefs.shortcuts[key], prefs);
    if (typeof parsed !== 'string') return parsed.error;
    if (seen.has(parsed)) return `El atajo ${parsed} está repetido.`;
    seen.add(parsed);
  }
  return null;
}
