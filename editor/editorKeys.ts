import { matchShortcut } from './prefs';
import { setGrid, setSnap, setZoom, stepEdit, usePrefs } from './prefsStore';
import { change, move, replace, save, top, mapWidth, type Piece } from './model';
import type { LevelMap } from '../src/data/levelDefs/mapSchema';

type KeyContext = {
  preview: string;
  busy: boolean;
  map?: LevelMap;
  extendOpen: boolean;
  generateOpen: boolean;
  libraryMode: unknown;
  active?: Piece;
  duplicate: (piece: Piece) => void;
  play: () => void;
  closePreview: () => void;
  closeExtend: () => void;
  closeGenerate: () => void;
  closeLibrary: () => void;
  clearTool: () => void;
  clearSelected: () => void;
};

export function handleEditorKey(e: KeyboardEvent, ctx: KeyContext) {
  const { prefs, grid, snap, zoom } = usePrefs.getState();
  if (e.key === 'Escape') {
    if (ctx.preview) { ctx.closePreview(); return; }
    if (ctx.extendOpen) { ctx.closeExtend(); return; }
    if (ctx.generateOpen) { ctx.closeGenerate(); return; }
    if (ctx.libraryMode) { ctx.closeLibrary(); return; }
    ctx.closePreview(); ctx.clearTool(); ctx.clearSelected(); return;
  }
  if (ctx.preview || ctx.busy || !ctx.map || ctx.extendOpen || ctx.generateOpen || ctx.libraryMode) return;
  if (matchShortcut(e, prefs.shortcuts.save)) {
    e.preventDefault();
    if (e.target instanceof HTMLInputElement) e.target.blur();
    void save();
    return;
  }
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
  if (matchShortcut(e, prefs.shortcuts.undo)) { e.preventDefault(); stepEdit(true); return; }
  if (matchShortcut(e, prefs.shortcuts.redo)) { e.preventDefault(); stepEdit(false); return; }
  if (matchShortcut(e, prefs.shortcuts.duplicate) && ctx.active) { e.preventDefault(); ctx.duplicate(ctx.active); return; }
  if (matchShortcut(e, prefs.shortcuts.delete) && ctx.active && ctx.active.group !== 'spawn') {
    change(replace(ctx.map, ctx.active), '');
    return;
  }
  if (matchShortcut(e, prefs.shortcuts.play)) { e.preventDefault(); ctx.play(); return; }
  if (matchShortcut(e, prefs.shortcuts.grid)) { e.preventDefault(); setGrid(!grid); return; }
  if (matchShortcut(e, prefs.shortcuts.snap)) { e.preventDefault(); setSnap(!snap); return; }
  if (matchShortcut(e, prefs.shortcuts.zoomIn)) { e.preventDefault(); setZoom(zoom * (prefs.zoomStep / 100)); return; }
  if (matchShortcut(e, prefs.shortcuts.zoomOut)) { e.preventDefault(); setZoom(zoom / (prefs.zoomStep / 100)); return; }
  if (matchShortcut(e, prefs.shortcuts.fit)) {
    e.preventDefault();
    const area = document.querySelector('.area');
    if (area && ctx.map) setZoom(Math.min(area.clientWidth / mapWidth(ctx.map), area.clientHeight / 540));
    return;
  }
  if (ctx.active && e.key.toLowerCase().startsWith('arrow')) {
    e.preventDefault();
    const d = e.shiftKey ? prefs.nudgeShiftPx : prefs.nudgePx;
    const item = ctx.active.item;
    const k = e.key.toLowerCase();
    change(replace(ctx.map, ctx.active, move(item, item.x + (k === 'arrowright' ? d : k === 'arrowleft' ? -d : 0),
      top(item) + (k === 'arrowdown' ? d : k === 'arrowup' ? -d : 0), mapWidth(ctx.map))));
  }
}
