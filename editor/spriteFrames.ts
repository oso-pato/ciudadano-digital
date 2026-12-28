export interface SpriteFrameDef {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  anchorX?: number;
  footLineY?: number;
}

interface AtlasJson {
  frames?: Record<string, { frame: { x: number; y: number; w: number; h: number } }>;
}

const SHEET_FRAME_LABELS: Record<string, (index: number) => string> = {
  'player_sheet.png': (i) => {
    if (i === 0 || i === 1 || i === 3 || i === 4) return `Reposo #${i}`;
    if (i >= 6 && i <= 12) return `Caminar #${i}`;
    if (i >= 15 && i <= 18) return `Disparo #${i}`;
    if (i >= 20 && i <= 24) return `Daño #${i}`;
    if (i >= 27 && i <= 32) return `Correr #${i}`;
    if (i >= 33 && i <= 38) return `Giro #${i}`;
    return `Cuadro #${i}`;
  },
  'player_actions.png': (i) => {
    if (i === 0) return `Aterrizaje base #${i}`;
    if (i === 1 || i === 2) return `Salto #${i}`;
    if (i === 3) return `Ápice #${i}`;
    if (i === 4 || i === 5) return `Caída #${i}`;
    if (i === 6 || i === 7) return `Aterrizaje #${i}`;
    if (i >= 8 && i <= 11) return `Dash #${i}`;
    return `Cuadro #${i}`;
  }
};

export function getAtlasJsonFile(spriteFile: string): string | null {
  if (spriteFile === 'funcionarios.png') return 'funcionarios.json';
  if (spriteFile === 'jefes.png') return 'jefes.json';
  return null;
}

export function buildSheetFrames(spriteFile: string): SpriteFrameDef[] {
  if (spriteFile === 'player_sheet.png') {
    const labelOf = SHEET_FRAME_LABELS[spriteFile];
    return Array.from({ length: 39 }, (_, i) => ({
      id: String(i),
      label: labelOf(i),
      x: i * 56,
      y: 0,
      w: 56,
      h: 52,
      anchorX: 26,
      footLineY: 51
    }));
  }
  if (spriteFile === 'player_actions.png') {
    const labelOf = SHEET_FRAME_LABELS[spriteFile];
    return Array.from({ length: 12 }, (_, i) => ({
      id: String(i),
      label: labelOf(i),
      x: i * 56,
      y: 0,
      w: 56,
      h: 52,
      anchorX: 26,
      footLineY: 51
    }));
  }
  return [];
}

export function parseAtlasFrames(json: AtlasJson): SpriteFrameDef[] {
  const entries = Object.entries(json.frames ?? {});
  return entries.map(([id, data]) => ({
    id,
    label: id,
    x: data.frame.x,
    y: data.frame.y,
    w: data.frame.w,
    h: data.frame.h,
    footLineY: data.frame.h - 1
  }));
}

export function supportsSingleFrameEdit(file: string, mime: string, kind: string, readOnly?: boolean): boolean {
  if (readOnly || mime !== 'image/png') return false;
  if (kind === 'sheet') return buildSheetFrames(file).length > 0;
  if (kind === 'atlas') return getAtlasJsonFile(file) !== null;
  return false;
}
