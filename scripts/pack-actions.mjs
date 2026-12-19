import { chromium } from 'playwright';
import { readFile, writeFile } from 'node:fs/promises';

// Las celdas de destino conservan las dimensiones de los cuerpos de Arcade.
const [actions, people, bosses] = process.argv.slice(2);
if (!bosses) throw Error('Uso: node scripts/pack-actions.mjs acciones.jpg funcionarios.jpg jefes.jpg');
const layout = [
  ['minion_inspector', 42, 46], ['minion_cajero', 46, 46],
  ['minion_archivador', 34, 42], ['minion_tramoyista', 52, 46],
  ['boss_taxes', 104, 104], ['boss_registry', 96, 108],
  ['boss_traffic_radar', 92, 96], ['boss_customs_holder', 104, 100]
];
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const [index, file] of [actions, people, bosses].entries()) {
    const source = (await readFile(file)).toString('base64');
    const png = await page.evaluate(async ({source, index, layout}) => {
      const image = new Image();
      image.src = 'data:image/jpeg;base64,' + source;
      await image.decode();
      const sheet = document.createElement('canvas');
      const w = sheet.width = image.width / 4;
      const h = sheet.height = image.height / (index ? 4 : 3);
      const ctx = sheet.getContext('2d', { willReadFrequently: true });
      const output = document.createElement('canvas');
      output.width = index ? 416 : 56 * 12;
      output.height = index ? 432 : 52;
      const dest = output.getContext('2d');
      dest.imageSmoothingQuality = 'high';
      const heights = [39, 46, 44, 39, 42, 44, 35, 42, 39, 37, 40, 41];
      const lift = [0, 1, 3, 6, 4, 2, 0, 0, 0, 3, 2, 0];
      for (let i = 0; i < (index ? 16 : 12); i++) {
        ctx.drawImage(image, -w * (i % 4), -h * Math.floor(i / 4));
        const frame = ctx.getImageData(0, 0, w, h);
        const d = frame.data;
        let x0 = w, x1 = -1, y0 = h, y1 = -1;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const p = (y * w + x) * 4;
            const other = Math.max(d[p], d[p + 2]);
            if (d[p + 1] > other + 36) { d[p + 3] = 0; continue; }
            d[p + 1] = Math.min(d[p + 1], other);
            x0 = Math.min(x, x0);
            y0 = Math.min(y, y0);
            x1 = Math.max(x, x1);
            y1 = Math.max(y, y1);
          }
        }
        if (x1 < x0 || x0 < 1 || x1 >= w - 1 || y0 < 1 || y1 >= h - 1) throw Error('Revisar celda ' + i);
        ctx.putImageData(frame, 0, 0);
        if (index) {
          const row = Math.floor(i / 4);
          const [key, width, height] = layout[row + (index - 1) * 4];
          const sw = x1 - x0 + 1, sh = y1 - y0 + 1;
          const scale = Math.min((width - 1) / sw, (height - 1) / sh);
          const left = (i % 4) * 104, top = row * 108;
          dest.save();
          dest.translate(left + width / 2, top + height);
          if (key === 'boss_taxes') dest.scale(-1, 1);
          dest.drawImage(sheet, x0, y0, sw, sh, -sw * scale / 2, -sh * scale, sw * scale, sh * scale);
          dest.restore();
          continue;
        }
        const dw = Math.round((x1 - x0 + 1) * heights[i] / (y1 - y0 + 1));
        if (dw > 52) throw Error('Pose fuera del marco ' + i);
        dest.drawImage(sheet, x0, y0, x1 - x0 + 1, y1 - y0 + 1,
          i * 56 + 26 - Math.round(dw / 2), 51 - heights[i] - lift[i], dw, heights[i]);
      }
      return output.toDataURL().split(',')[1];
    }, {source, index, layout});
    const name = ['player_actions', 'funcionarios', 'jefes'][index];
    await writeFile('public/assets/sprites/' + name + '.png', Buffer.from(png, 'base64'));
    if (index) {
      const frames = {};
      layout.slice((index - 1) * 4, index * 4).forEach(([key, w, h], row) => {
        for (let n = 0; n < 4; n++) {
          frames[key + n] = {
            frame: { x: n * 104, y: row * 108, w, h }, trimmed: false, rotated: false,
            spriteSourceSize: { x: 0, y: 0, w, h }, sourceSize: { w, h }
          };
        }
      });
      await writeFile('public/assets/sprites/' + name + '.json', JSON.stringify({ frames }) + '\n');
    }
  }
} finally {
  await browser.close();
}
