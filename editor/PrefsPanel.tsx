import { PREF_KEYS, PREF_LIMITS, SHORTCUT_KEYS, SHORTCUT_LABELS, type PrefKey, type ShortcutKey } from './prefs';
import {
  hasCustomPrefs, restorePrefs, tryWritePref, tryWriteShortcut, usePrefs, writeFlag
} from './prefsStore';

function PrefField({ pref }: { pref: PrefKey }) {
  const { prefs } = usePrefs();
  const spec = PREF_LIMITS[pref];
  const value = prefs[pref];
  return <label data-pref={pref}>
    <span>{spec.label} ({spec.unit})</span>
    <input aria-label={`${spec.label} (${spec.unit})`} key={value} type="number" defaultValue={value}
      min={spec.min} max={spec.max}
      onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      onBlur={e => {
        const input = e.currentTarget;
        if (!tryWritePref(pref, input.value)) input.value = String(value);
      }}/>
  </label>;
}

function ShortcutField({ shortcut }: { shortcut: ShortcutKey }) {
  const { prefs } = usePrefs();
  const value = prefs.shortcuts[shortcut];
  return <label className="wide" data-shortcut={shortcut}>
    <span>{SHORTCUT_LABELS[shortcut]}</span>
    <input aria-label={`Atajo ${SHORTCUT_LABELS[shortcut]}`} key={value} defaultValue={value}
      onKeyDown={e => {
        if (e.key === 'Enter') e.currentTarget.blur();
        if (e.key === 'Tab' || e.key === 'Escape') return;
        e.preventDefault();
        const parts: string[] = [];
        if (e.ctrlKey || e.metaKey) parts.push('ctrl');
        if (e.shiftKey) parts.push('shift');
        if (e.altKey) parts.push('alt');
        const key = e.key.toLowerCase();
        if (['control', 'shift', 'alt', 'meta'].includes(key)) return;
        parts.push(key);
        e.currentTarget.value = parts.join('+');
      }}
      onBlur={e => {
        const input = e.currentTarget;
        if (!tryWriteShortcut(shortcut, input.value)) input.value = value;
      }}/>
  </label>;
}

export function PrefsPanel() {
  const { prefs } = usePrefs();
  return <div className="summary actors">
    <h3>Preferencias</h3>
    <p>Cuadrícula, zoom, ajuste y atajos del editor. Se guardan en este navegador y no alteran el JSON del nivel.</p>
    <div className="fields">
      {PREF_KEYS.map(pref => <PrefField key={pref} pref={pref}/>)}
      <label className="wide" data-pref="gridOnStart">
        <span>Cuadrícula al abrir</span>
        <input aria-label="Cuadrícula al abrir" type="checkbox" checked={prefs.gridOnStart}
          onChange={e => writeFlag('gridOnStart', e.target.checked)}/>
      </label>
      <label className="wide" data-pref="snapOnStart">
        <span>Ajuste al abrir</span>
        <input aria-label="Ajuste al abrir" type="checkbox" checked={prefs.snapOnStart}
          onChange={e => writeFlag('snapOnStart', e.target.checked)}/>
      </label>
      {SHORTCUT_KEYS.map(shortcut => <ShortcutField key={shortcut} shortcut={shortcut}/>)}
    </div>
    <div className="actions">
      <button disabled={!hasCustomPrefs()} onClick={() => restorePrefs()}>
        Restaurar preferencias originales
      </button>
    </div>
  </div>;
}
