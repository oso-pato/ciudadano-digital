export type SpriteMime = 'image/png' | 'image/webp';

export interface ProcessOptions {
  chromaKey: boolean;
  keyColor: string;
  tolerance: number;
  autoTrim: boolean;
  resize: boolean;
  targetWidth: number;
  targetHeight: number;
  alignBottom: boolean;
  outputMime?: SpriteMime;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    img.src = src;
  });
}

export function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No se pudo leer el archivo local.'));
    reader.readAsDataURL(file);
  });
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = Number.parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

export function detectCornerColor(img: HTMLImageElement): string {
  const c = document.createElement('canvas');
  c.width = Math.max(1, img.naturalWidth);
  c.height = Math.max(1, img.naturalHeight);
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return d[3] < 20 ? '#ff00ff' : rgbToHex(d[0], d[1], d[2]);
}

export function processSprite(
  img: HTMLImageElement,
  options: ProcessOptions
): { dataUrl: string; width: number; height: number; mime: SpriteMime } {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const work = document.createElement('canvas');
  work.width = srcW;
  work.height = srcH;
  const wctx = work.getContext('2d')!;
  wctx.imageSmoothingEnabled = false;
  wctx.drawImage(img, 0, 0);

  if (options.chromaKey) {
    const imageData = wctx.getImageData(0, 0, srcW, srcH);
    const px = imageData.data;
    const [kr, kg, kb] = hexToRgb(options.keyColor);
    const maxDist = options.tolerance * 2.55;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] === 0) continue;
      const dr = px[i] - kr;
      const dg = px[i + 1] - kg;
      const db = px[i + 2] - kb;
      if (Math.hypot(dr, dg, db) <= maxDist) {
        px[i + 3] = 0;
      }
    }
    wctx.putImageData(imageData, 0, 0);
  }

  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;

  if (options.autoTrim) {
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

  const outW = options.resize ? Math.max(1, options.targetWidth) : sw;
  const outH = options.resize ? Math.max(1, options.targetHeight) : sh;
  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const octx = out.getContext('2d')!;
  octx.imageSmoothingEnabled = false;

  if (options.resize) {
    const scale = Math.min(outW / sw, outH / sh);
    const dw = Math.max(1, Math.round(sw * scale));
    const dh = Math.max(1, Math.round(sh * scale));
    const dx = Math.round((outW - dw) / 2);
    const dy = options.alignBottom ? outH - dh : Math.round((outH - dh) / 2);
    octx.drawImage(work, sx, sy, sw, sh, dx, dy, dw, dh);
  } else {
    octx.drawImage(work, sx, sy, sw, sh, 0, 0, sw, sh);
  }

  const mime: SpriteMime = options.outputMime ?? 'image/png';
  const dataUrl = mime === 'image/webp' ? out.toDataURL('image/webp', 1) : out.toDataURL('image/png');
  if (!dataUrl.startsWith(`data:${mime};`)) {
    throw new Error(`El navegador no pudo exportar la imagen en formato ${mime === 'image/webp' ? 'WebP' : 'PNG'}.`);
  }
  return { dataUrl, width: outW, height: outH, mime };
}
