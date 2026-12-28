import {
  computeFrameRect,
  prepareSourceCanvas,
  type FramePlacement
} from './spriteFramePatch';
import type { SpriteFrameDef } from './spriteFrames';

export interface BatchMatchedEntry {
  frame: SpriteFrameDef;
  file: File;
  filename: string;
}

export interface BatchDuplicateEntry {
  frame: SpriteFrameDef;
  filenames: string[];
}

export interface BatchMatchResult {
  matched: BatchMatchedEntry[];
  missing: SpriteFrameDef[];
  duplicates: BatchDuplicateEntry[];
  unmatched: string[];
}

function stripExtension(name: string): string {
  return name.replace(/\.[^.]+$/, '').trim();
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function findMatchingFrame(
  filename: string,
  frames: SpriteFrameDef[]
): SpriteFrameDef | undefined {
  const stem = stripExtension(filename);
  if (!stem) return undefined;
  const lower = stem.toLowerCase();

  // 1) Exact id match (case-insensitive)
  const byId = frames.find((f) => f.id.toLowerCase() === lower);
  if (byId) return byId;

  // 2) Exact label match (case-insensitive)
  const byLabel = frames.find((f) => f.label.toLowerCase() === lower);
  if (byLabel) return byLabel;

  // 3) Normalized slug match (e.g. "Dash #8" <-> "dash_8.png" or "dash-8.png")
  const stemSlug = slugify(stem);
  if (!stemSlug) return undefined;
  return frames.find(
    (f) => slugify(f.id) === stemSlug || slugify(f.label) === stemSlug
  );
}

export function analyzeBatchFiles(
  files: File[],
  frames: SpriteFrameDef[]
): BatchMatchResult {
  const byFrameId = new Map<string, { frame: SpriteFrameDef; files: File[] }>();
  const unmatched: string[] = [];

  for (const file of files) {
    const match = findMatchingFrame(file.name, frames);
    if (!match) {
      unmatched.push(file.name);
      continue;
    }
    const bucket = byFrameId.get(match.id);
    if (bucket) {
      bucket.files.push(file);
    } else {
      byFrameId.set(match.id, { frame: match, files: [file] });
    }
  }

  const matched: BatchMatchedEntry[] = [];
  const duplicates: BatchDuplicateEntry[] = [];
  const matchedIds = new Set<string>();

  for (const frame of frames) {
    const bucket = byFrameId.get(frame.id);
    if (!bucket) continue;
    matchedIds.add(frame.id);
    matched.push({
      frame,
      file: bucket.files[0],
      filename: bucket.files[0].name
    });
    if (bucket.files.length > 1) {
      duplicates.push({
        frame,
        filenames: bucket.files.map((f) => f.name)
      });
    }
  }

  const missing = frames.filter((f) => !matchedIds.has(f.id));
  return { matched, missing, duplicates, unmatched };
}

export function patchSheetBatchFrames(
  sheetImg: HTMLImageElement,
  entries: Array<{ frame: SpriteFrameDef; image: HTMLImageElement }>,
  placement: FramePlacement
): { dataUrl: string; width: number; height: number; mime: 'image/png' } {
  if (entries.length === 0) {
    throw new Error('No hay cuadros válidos para aplicar en el lote.');
  }

  const width = sheetImg.naturalWidth || sheetImg.width;
  const height = sheetImg.naturalHeight || sheetImg.height;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Preserve the entire original sheet intact first
  ctx.drawImage(sheetImg, 0, 0);

  for (const entry of entries) {
    const { frame, image } = entry;
    const prepared = prepareSourceCanvas(image, placement);
    const rect = computeFrameRect(prepared.sw, prepared.sh, frame, placement);

    ctx.save();
    ctx.beginPath();
    ctx.rect(frame.x, frame.y, frame.w, frame.h);
    ctx.clip();
    ctx.clearRect(frame.x, frame.y, frame.w, frame.h);
    ctx.drawImage(
      prepared.canvas,
      prepared.sx,
      prepared.sy,
      prepared.sw,
      prepared.sh,
      frame.x + rect.dx,
      frame.y + rect.dy,
      rect.dw,
      rect.dh
    );
    ctx.restore();
  }

  return { dataUrl: canvas.toDataURL('image/png'), width, height, mime: 'image/png' };
}
