import Phaser from 'phaser';

export const REGISTRY_SHEET_KEY = 'boss_nivel_2';
export const REGISTRY_FRAME_W = 184;
export const REGISTRY_FRAME_H = 164;
export const REGISTRY_FRAME_COUNT = 30;
/** Escala para que el sello nuevo ocupe un alto parecido al sprite anterior. */
export const REGISTRY_DISPLAY_SCALE = 0.74;

/** Recortes medidos sobre `incoming/boss_nivel_2.png` (6×5, celdas desiguales). */
const FRAME_RECTS: ReadonlyArray<readonly [number, number, number, number]> = [
  [44, 26, 103, 128], [236, 17, 103, 128], [430, 23, 102, 128],
  [618, 18, 107, 145], [783, 26, 138, 137], [971, 19, 145, 136],
  [30, 198, 127, 129], [219, 196, 131, 137], [410, 194, 145, 143],
  [594, 193, 158, 145], [782, 190, 154, 148], [974, 190, 159, 148],
  [19, 356, 156, 155], [213, 392, 150, 117], [394, 377, 165, 133],
  [586, 370, 168, 140], [785, 371, 162, 140], [984, 375, 147, 133],
  [24, 548, 146, 132], [215, 533, 151, 148], [405, 530, 149, 151],
  [586, 553, 164, 129], [778, 557, 166, 127], [984, 548, 146, 133],
  [11, 702, 172, 151], [200, 716, 174, 135], [394, 721, 172, 133],
  [595, 709, 154, 140], [788, 725, 150, 127], [981, 741, 150, 111]
];

/**
 * Empaqueta la hoja irregular en cuadros uniformes, centrados y apoyados abajo,
 * para que el cambio de pose no desplace al jefe.
 */
export function packRegistrySealSheet(scene: Phaser.Scene): boolean {
  if (scene.textures.exists(REGISTRY_SHEET_KEY)) return true;
  if (!scene.textures.exists('boss_nivel_2_src')) return false;
  const source = scene.textures.get('boss_nivel_2_src').getSourceImage() as CanvasImageSource;
  const canvas = scene.textures.createCanvas(
    REGISTRY_SHEET_KEY,
    REGISTRY_FRAME_W * 6,
    REGISTRY_FRAME_H * 5
  );
  if (!canvas) return false;
  const ctx = canvas.getContext();
  FRAME_RECTS.forEach(([sx, sy, sw, sh], index) => {
    const col = index % 6;
    const row = Math.floor(index / 6);
    const dx = col * REGISTRY_FRAME_W + Math.round((REGISTRY_FRAME_W - sw) / 2);
    const dy = row * REGISTRY_FRAME_H + (REGISTRY_FRAME_H - sh - 4);
    ctx.drawImage(source, sx, sy, sw, sh, dx, dy, sw, sh);
  });
  canvas.refresh();
  const texture = scene.textures.get(REGISTRY_SHEET_KEY);
  for (let index = 0; index < REGISTRY_FRAME_COUNT; index += 1) {
    const col = index % 6;
    const row = Math.floor(index / 6);
    texture.add(String(index), 0, col * REGISTRY_FRAME_W, row * REGISTRY_FRAME_H, REGISTRY_FRAME_W, REGISTRY_FRAME_H);
  }
  texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return true;
}

export function registrySheetReady(scene: Phaser.Scene): boolean {
  return scene.textures.exists(REGISTRY_SHEET_KEY) && scene.textures.get(REGISTRY_SHEET_KEY).has('0');
}
