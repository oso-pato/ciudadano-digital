import type { SpriteFrameDef } from './spriteFrames';

export interface FramePlacement {
  scale: number; // percentage, e.g. 100 = fit inside cell
  offsetX: number; // integer px offset inside cell
  offsetY: number; // integer px offset inside cell
  alignBottom: boolean;
  chromaKey: boolean;
  keyColor: string;
  tolerance: number;
  autoTrim: boolean;
}

export const DEFAULT_FRAME_PLACEMENT: FramePlacement = {
  scale: 100,
  offsetX: 0,
  offsetY: 0,
  alignBottom: true,
  chromaKey: false,
  keyColor: '#ff00ff',
  tolerance: 24,
  autoTrim: false
};

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = Number.parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function prepareSourceCanvas(
  source: HTMLImageElement,
  placement: FramePlacement
): { canvas: HTMLCanvasElement; sx: number; sy: number; sw: number; sh: number } {
  const srcW = source.naturalWidth || source.width;
  const srcH = source.naturalHeight || source.height;
  const work = document.createElement('canvas');
  work.width = srcW;
  work.height = srcH;
  const wctx = work.getContext('2d')!;
  wctx.imageSmoothingEnabled = false;
  wctx.drawImage(source, 0, 0);

  if (placement.chromaKey) {
    const imgData = wctx.getImageData(0, 0, srcW, srcH);
    const px = imgData.data;
    const [kr, kg, kb] = hexToRgb(placement.keyColor);
    const maxDist = placement.tolerance * 2.55;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] === 0) continue;
      if (Math.hypot(px[i] - kr, px[i + 1] - kg, px[i + 2] - kb) <= maxDist) {
        px[i + 3] = 0;
      }
    }
    wctx.putImageData(imgData, 0, 0);
  }

  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;

  if (placement.autoTrim) {
    const px = wctx.getImageData(0, 0, srcW, srcH).data;
    let minX = srcW;
    let minY = srcH;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < srcH; y++) {
      for (let x = 0; x < srcW; x++) {
        if (px[(y * srcW + x) * 4 + 3] > 8) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX >= minX && maxY >= minY) {
      sx = minX;
      sy = minY;
      sw = maxX - minX + 1;
      sh = maxY - minY + 1;
    }
  }

  return { canvas: work, sx, sy, sw, sh };
}

export function computeFrameRect(
  sw: number,
  sh: number,
  frame: SpriteFrameDef,
  placement: FramePlacement
): { dx: number; dy: number; dw: number; dh: number } {
  const fitScale = Math.min(frame.w / sw, frame.h / sh);
  const factor = fitScale * (Math.max(10, placement.scale) / 100);
  const dw = Math.max(1, Math.round(sw * factor));
  const dh = Math.max(1, Math.round(sh * factor));
  const baseX = Math.round((frame.w - dw) / 2);
  const baseY = placement.alignBottom ? frame.h - dh : Math.round((frame.h - dh) / 2);
  return {
    dx: baseX + Math.round(placement.offsetX),
    dy: baseY + Math.round(placement.offsetY),
    dw,
    dh
  };
}

export function renderFrameThumb(sheetImg: HTMLImageElement, frame: SpriteFrameDef): string {
  const canvas = document.createElement('canvas');
  canvas.width = frame.w;
  canvas.height = frame.h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sheetImg, frame.x, frame.y, frame.w, frame.h, 0, 0, frame.w, frame.h);
  return canvas.toDataURL('image/png');
}

export function renderPatchedFramePreview(
  sourceImg: HTMLImageElement,
  frame: SpriteFrameDef,
  placement: FramePlacement
): string {
  const canvas = document.createElement('canvas');
  canvas.width = frame.w;
  canvas.height = frame.h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const prepared = prepareSourceCanvas(sourceImg, placement);
  const rect = computeFrameRect(prepared.sw, prepared.sh, frame, placement);
  ctx.drawImage(
    prepared.canvas,
    prepared.sx,
    prepared.sy,
    prepared.sw,
    prepared.sh,
    rect.dx,
    rect.dy,
    rect.dw,
    rect.dh
  );
  return canvas.toDataURL('image/png');
}

export function patchSheetSingleFrame(
  sheetImg: HTMLImageElement,
  sourceImg: HTMLImageElement,
  frame: SpriteFrameDef,
  placement: FramePlacement
): { dataUrl: string; width: number; height: number; mime: 'image/png' } {
  const width = sheetImg.naturalWidth || sheetImg.width;
  const height = sheetImg.naturalHeight || sheetImg.height;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Draw the entire original sheet intact first
  ctx.drawImage(sheetImg, 0, 0);

  // Clear and draw strictly clipped inside the target cell
  ctx.save();
  ctx.beginPath();
  ctx.rect(frame.x, frame.y, frame.w, frame.h);
  ctx.clip();
  ctx.clearRect(frame.x, frame.y, frame.w, frame.h);

  const prepared = prepareSourceCanvas(sourceImg, placement);
  const rect = computeFrameRect(prepared.sw, prepared.sh, frame, placement);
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

  const dataUrl = canvas.toDataURL('image/png');
  return { dataUrl, width, height, mime: 'image/png' };
}
