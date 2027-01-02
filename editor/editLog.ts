export type EditKind = 'map' | 'prefs';

const edits: { undo: EditKind[]; redo: EditKind[] } = { undo: [], redo: [] };

export function noteEdit(kind: EditKind) {
  edits.undo.push(kind);
  if (edits.undo.length > 120) edits.undo.shift();
  edits.redo = [];
}

export function popEdit(back: boolean): EditKind | undefined {
  const stack = back ? edits.undo : edits.redo;
  const kind = stack.pop();
  if (kind) (back ? edits.redo : edits.undo).push(kind);
  return kind;
}

export function peekEdit(back: boolean): EditKind | undefined {
  return (back ? edits.undo : edits.redo).at(-1);
}

export function clearEdits() {
  edits.undo = [];
  edits.redo = [];
}

export function hasEdits(back: boolean) {
  return (back ? edits.undo : edits.redo).length > 0;
}
