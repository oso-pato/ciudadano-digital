import { create } from 'zustand';
import { hasEdits, noteEdit, peekEdit, popEdit } from './editLog';
import { step, useEditor } from './model';
import {
  DEFAULT_PREFS, clonePrefs, parsePref, parseShortcut, prefsIssue, readPrefs, samePrefs, writePrefs,
  type EditorPrefs, type PrefKey, type ShortcutKey
} from './prefs';

type PrefsState = {
  prefs: EditorPrefs;
  undo: EditorPrefs[];
  redo: EditorPrefs[];
  grid: boolean;
  snap: boolean;
  zoom: number;
};

export const usePrefs = create<PrefsState>(() => {
  const prefs = typeof localStorage === 'undefined' ? clonePrefs(DEFAULT_PREFS) : readPrefs();
  return {
    prefs, undo: [], redo: [],
    grid: prefs.gridOnStart, snap: prefs.snapOnStart, zoom: prefs.zoomDefault / 100
  };
});

const read = usePrefs.getState;
export const updatePrefs = usePrefs.setState;

function clampZoom(prefs: EditorPrefs, zoom: number) {
  return Math.min(prefs.zoomMax / 100, Math.max(prefs.zoomMin / 100, zoom));
}

export function applyPrefs(next: EditorPrefs, record = true) {
  const issue = prefsIssue(next);
  if (issue) {
    useEditor.setState({ error: issue });
    return false;
  }
  const current = read();
  if (samePrefs(current.prefs, next) && current.grid === next.gridOnStart && current.snap === next.snapOnStart) {
    return true;
  }
  writePrefs(next);
  const zoomChanged = next.zoomDefault !== current.prefs.zoomDefault
    || next.zoomMin !== current.prefs.zoomMin || next.zoomMax !== current.prefs.zoomMax;
  updatePrefs({
    prefs: next,
    undo: record ? [...current.undo.slice(-99), current.prefs] : current.undo,
    redo: record ? [] : current.redo,
    grid: next.gridOnStart !== current.prefs.gridOnStart ? next.gridOnStart : current.grid,
    snap: next.snapOnStart !== current.prefs.snapOnStart ? next.snapOnStart : current.snap,
    zoom: clampZoom(next, zoomChanged ? next.zoomDefault / 100 : current.zoom)
  });
  if (record) noteEdit('prefs');
  return true;
}

export function writePref(key: PrefKey, value: number) {
  return applyPrefs({ ...read().prefs, [key]: value });
}

export function writeFlag(key: 'gridOnStart' | 'snapOnStart', value: boolean) {
  return applyPrefs({ ...read().prefs, [key]: value });
}

export function writeShortcut(key: ShortcutKey, value: string) {
  const prefs = read().prefs;
  return applyPrefs({ ...prefs, shortcuts: { ...prefs.shortcuts, [key]: value } });
}

export function restorePrefs() {
  return applyPrefs(clonePrefs(DEFAULT_PREFS));
}

export function hasCustomPrefs() {
  return !samePrefs(read().prefs, DEFAULT_PREFS);
}

export function setGrid(grid: boolean) { updatePrefs({ grid }); }
export function setSnap(snap: boolean) { updatePrefs({ snap }); }
export function setZoom(zoom: number) {
  updatePrefs({ zoom: clampZoom(read().prefs, zoom) });
}

export function stepEdit(back: boolean) {
  const kind = peekEdit(back);
  if (!kind) {
    if (back ? useEditor.getState().undo.length : useEditor.getState().redo.length) step(back);
    else stepPrefs(back);
    return;
  }
  if (kind === 'map' && !(back ? useEditor.getState().undo : useEditor.getState().redo).length) return;
  if (kind === 'prefs' && !(back ? read().undo : read().redo).length) return;
  popEdit(back);
  if (kind === 'map') step(back);
  else stepPrefs(back);
}

function stepPrefs(back: boolean) {
  const current = read();
  const target = (back ? current.undo : current.redo).at(-1);
  if (!target) return;
  writePrefs(target);
  updatePrefs({
    prefs: target,
    undo: back ? current.undo.slice(0, -1) : [...current.undo, current.prefs],
    redo: back ? [...current.redo, current.prefs] : current.redo.slice(0, -1),
    grid: target.gridOnStart !== current.prefs.gridOnStart ? target.gridOnStart : current.grid,
    snap: target.snapOnStart !== current.prefs.snapOnStart ? target.snapOnStart : current.snap,
    zoom: clampZoom(target, current.zoom)
  });
}

export function canUndo() {
  return hasEdits(true) || useEditor.getState().undo.length > 0 || read().undo.length > 0;
}

export function canRedo() {
  return hasEdits(false) || useEditor.getState().redo.length > 0 || read().redo.length > 0;
}

export function tryWritePref(key: PrefKey, raw: string) {
  const parsed = parsePref(key, raw, read().prefs);
  if (typeof parsed === 'string') {
    useEditor.setState({ error: parsed });
    return false;
  }
  return writePref(key, parsed);
}

export function tryWriteShortcut(key: ShortcutKey, raw: string) {
  const parsed = parseShortcut(key, raw, read().prefs);
  if (typeof parsed !== 'string') {
    useEditor.setState({ error: parsed.error });
    return false;
  }
  return writeShortcut(key, parsed);
}
