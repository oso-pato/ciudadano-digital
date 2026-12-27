import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { createServer as createViteServer } from 'vite';

const ROOT = resolve('.');
const OUT_DIR = resolve(ROOT, 'sprites_finales');
const DIST_DIR = resolve(ROOT, 'dist');
const SPRITES_DIR = resolve(ROOT, 'public/assets/sprites');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

const GARGOYLE_FRAME_NAMES = [
  'perch_idle', 'perch_wings', 'perch_leap',
  'descent_glide_1', 'descent_glide_2', 'descent_dive',
  'land_impact', 'land_settle', 'land_crouch', 'stand_up',
  'inhale_open', 'inhale_hold', 'inhale_steam',
  'roar_lunge', 'roar_blast_1', 'roar_blast_2', 'roar_blast_3', 'roar_blast_4',
  'recover_steam', 'recover_breath', 'recover_glare', 'recover_glasses',
  'ground_ready_1', 'ground_ready_2',
  'hover_up', 'hover_down',
  'attack_windup', 'attack_throw', 'attack_freeze', 'hurt_recoil'
];

const ACTION_FRAME_NAMES = [
  'land_neutral', 'jump_rise_1', 'jump_rise_2', 'jump_apex',
  'fall_1', 'fall_2', 'land_squash', 'land_recover',
  'dash_0', 'dash_1', 'dash_2', 'dash_3'
];

function sheetFrameName(i) {
  if (i <= 5) return `idle_${String(i).padStart(2, '0')}`;
  if (i <= 14) return `walk_${String(i - 6).padStart(2, '0')}`;
  if (i <= 19) return `shoot_${String(i - 15).padStart(2, '0')}`;
  if (i <= 24) return `hurt_${String(i - 20).padStart(2, '0')}`;
  if (i <= 32) return `run_${String(i - 25).padStart(2, '0')}`;
  return `turn_${String(i - 33).padStart(2, '0')}`;
}

function startStaticServer(rootDir) {
  return new Promise((resolveServer) => {
    const server = createServer(async (req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      const filePath = join(rootDir, reqPath === '/' ? 'index.html' : reqPath);
      if (!existsSync(filePath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const data = await readFile(filePath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[extname(filePath)] || 'application/octet-stream' });
      res.end(data);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolveServer({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function saveDataUrl(relPath, dataUrl) {
  const full = join(OUT_DIR, relPath);
  await mkdir(resolve(full, '..'), { recursive: true });
  const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
  await writeFile(full, Buffer.from(base64, 'base64'));
}

function safeName(raw) {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_|_$/g, '');
}

const SKIP_KEYS = new Set([
  '__DEFAULT', '__MISSING', '__WHITE', 'boss_nivel_2_src',
  'funcionarios', 'jefes', 'player_sheet', 'player_actions', 'gargola', 'boss_nivel_2'
]);

const SKIP_PREFIXES = ['bg_'];

const MINIBUS_KEYS = new Set([
  'minibus', 'minibus_roll', 'minibus_turbo', 'minibus_hit', 'minibus_skid',
  'cop_corrupt', 'cop_offer', 'minibus_barrier', 'pothole', 'oil', 'calamina', 'asphalt',
  'PACEÑA', 'HUARI', 'taxi', 'trufi_21', 'trufi_42', 'trufi_indicator',
  'pedestrian_red', 'driver_guard', 'driver_punch', 'driver_hurt'
]);

function isMinibusKey(key) {
  return MINIBUS_KEYS.has(key) || key.startsWith('walker_') || key.startsWith('minibus_');
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isProceduralSingle(key) {
  if (UUID_RE.test(key)) return false;
  if (SKIP_KEYS.has(key)) return false;
  if (SKIP_PREFIXES.some((p) => key.startsWith(p))) return false;
  if (['player', 'player_walk_1', 'player_walk_2', 'player_jump', 'player_dash'].includes(key)) return false;
  if (['minion_inspector', 'minion_cajero', 'minion_tramoyista'].includes(key)) return false;
  if (['boss_taxes', 'boss_registry', 'boss_shelf'].includes(key)) return false;
  return true;
}

async function main() {
  if (!existsSync(DIST_DIR)) {
    throw new Error('No existe dist/. Ejecuta primero `npm run build`.');
  }

  await rm(OUT_DIR, { recursive: true, force: true });
  await mkdir(OUT_DIR, { recursive: true });

  const { server, url } = await startStaticServer(DIST_DIR);
  const browser = await chromium.launch({ headless: true });
  const manifest = [];

  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    // Read atlas JSON metadata directly
    const funcionariosJson = JSON.parse(await readFile(join(SPRITES_DIR, 'funcionarios.json'), 'utf8'));
    const jefesJson = JSON.parse(await readFile(join(SPRITES_DIR, 'jefes.json'), 'utf8'));

    // Load game to run BootScene and generate all final textures (including procedural + boss_nivel_2)
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => {
      const g = window.__PHASER_GAME__;
      return Boolean(g && g.textures && g.textures.exists('player_sheet') && g.textures.exists('boss_nivel_2'));
    }, { timeout: 15000 }).catch(async () => {
      // Fallback: grab the Phaser game instance via canvas if not exposed on window
      await page.waitForSelector('canvas', { timeout: 15000 });
      await page.waitForTimeout(1500);
    });

    // Helper in page context to slice an image/sheet from URL into individual PNG data URLs
    const exportedStatic = await page.evaluate(async ({ funcionariosFrames, jefesFrames }) => {
      const loadImg = (src) => new Promise((res, rej) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => res(img);
        img.onerror = () => rej(new Error('Failed to load ' + src));
        img.src = src;
      });

      const cropToPng = (img, sx, sy, sw, sh, outW = sw, outH = sh, dx = 0, dy = 0) => {
        const c = document.createElement('canvas');
        c.width = outW;
        c.height = outH;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, sx, sy, sw, sh, dx, dy, sw, sh);
        return c.toDataURL('image/png');
      };

      const results = [];

      // 1. Ciudadano single sprites
      for (const file of ['player', 'player_walk_1', 'player_walk_2', 'player_jump', 'player_dash']) {
        const img = await loadImg(`/assets/sprites/${file}.png`);
        results.push({
          category: 'ciudadano',
          file: `ciudadano/${file}.png`,
          source: `public/assets/sprites/${file}.png`,
          key: file,
          frame: 0,
          width: img.naturalWidth,
          height: img.naturalHeight,
          dataUrl: cropToPng(img, 0, 0, img.naturalWidth, img.naturalHeight)
        });
      }

      // 2. player_sheet.png (39 frames of 56x52)
      const pSheet = await loadImg('/assets/sprites/player_sheet.png');
      for (let i = 0; i < 39; i++) {
        results.push({
          category: 'ciudadano_sheet',
          file: `ciudadano/sheet_${String(i).padStart(2, '0')}.png`,
          source: 'public/assets/sprites/player_sheet.png',
          key: 'player_sheet',
          frame: i,
          width: 56,
          height: 52,
          dataUrl: cropToPng(pSheet, i * 56, 0, 56, 52)
        });
      }

      // 3. player_actions.png (12 frames of 56x52)
      const pActions = await loadImg('/assets/sprites/player_actions.png');
      for (let i = 0; i < 12; i++) {
        results.push({
          category: 'ciudadano_actions',
          file: `ciudadano/action_${String(i).padStart(2, '0')}.png`,
          source: 'public/assets/sprites/player_actions.png',
          key: 'player_actions',
          frame: i,
          width: 56,
          height: 52,
          dataUrl: cropToPng(pActions, i * 56, 0, 56, 52)
        });
      }

      // 4. funcionarios atlas (16 frames)
      const funcImg = await loadImg('/assets/sprites/funcionarios.png');
      for (const [name, meta] of Object.entries(funcionariosFrames)) {
        const { x, y, w, h } = meta.frame;
        results.push({
          category: 'funcionarios',
          file: `funcionarios/${name}.png`,
          source: 'public/assets/sprites/funcionarios.png',
          key: 'funcionarios',
          frame: name,
          width: w,
          height: h,
          dataUrl: cropToPng(funcImg, x, y, w, h)
        });
      }

      // Fallback individual minions
      for (const file of ['minion_inspector', 'minion_cajero', 'minion_tramoyista']) {
        const img = await loadImg(`/assets/sprites/${file}.png`);
        results.push({
          category: 'funcionarios_respaldo',
          file: `funcionarios/respaldo_${file}.png`,
          source: `public/assets/sprites/${file}.png`,
          key: file,
          frame: 0,
          width: img.naturalWidth,
          height: img.naturalHeight,
          dataUrl: cropToPng(img, 0, 0, img.naturalWidth, img.naturalHeight)
        });
      }

      // 5. jefes atlas (16 frames)
      const jefesImg = await loadImg('/assets/sprites/jefes.png');
      for (const [name, meta] of Object.entries(jefesFrames)) {
        const { x, y, w, h } = meta.frame;
        results.push({
          category: 'jefes_atlas',
          file: `jefes_atlas/${name}.png`,
          source: 'public/assets/sprites/jefes.png',
          key: 'jefes',
          frame: name,
          width: w,
          height: h,
          dataUrl: cropToPng(jefesImg, x, y, w, h)
        });
      }

      // 6. gargola.webp (6x5 = 30 frames of 240x208)
      const gargImg = await loadImg('/assets/sprites/gargola.webp');
      for (let i = 0; i < 30; i++) {
        const col = i % 6;
        const row = Math.floor(i / 6);
        results.push({
          category: 'jefe1_gargola',
          file: `jefe1_gargola/gargola_${String(i).padStart(2, '0')}.png`,
          source: 'public/assets/sprites/gargola.webp',
          key: 'gargola',
          frame: i,
          width: 240,
          height: 208,
          dataUrl: cropToPng(gargImg, col * 240, row * 208, 240, 208)
        });
      }

      // boss_shelf.webp & fallback boss_taxes.png
      const shelfImg = await loadImg('/assets/sprites/boss_shelf.webp');
      results.push({
        category: 'jefe1_gargola',
        file: 'jefe1_gargola/boss_shelf.png',
        source: 'public/assets/sprites/boss_shelf.webp',
        key: 'boss_shelf',
        frame: 0,
        width: shelfImg.naturalWidth,
        height: shelfImg.naturalHeight,
        dataUrl: cropToPng(shelfImg, 0, 0, shelfImg.naturalWidth, shelfImg.naturalHeight)
      });
      const bTaxImg = await loadImg('/assets/sprites/boss_taxes.png');
      results.push({
        category: 'jefe1_gargola_respaldo',
        file: 'jefe1_gargola/respaldo_boss_taxes.png',
        source: 'public/assets/sprites/boss_taxes.png',
        key: 'boss_taxes',
        frame: 0,
        width: bTaxImg.naturalWidth,
        height: bTaxImg.naturalHeight,
        dataUrl: cropToPng(bTaxImg, 0, 0, bTaxImg.naturalWidth, bTaxImg.naturalHeight)
      });

      // 7. boss_nivel_2.png (30 frames with exact RegistrySealSheet.ts rects)
      const FRAME_RECTS = [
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
      const b2Img = await loadImg('/assets/sprites/incoming/boss_nivel_2.png');
      FRAME_RECTS.forEach(([sx, sy, sw, sh], i) => {
        const outW = 184;
        const outH = 164;
        const dx = Math.round((outW - sw) / 2);
        const dy = outH - sh - 4;
        results.push({
          category: 'jefe2_sello',
          file: `jefe2_sello/sello_${String(i).padStart(2, '0')}.png`,
          source: 'public/assets/sprites/incoming/boss_nivel_2.png',
          key: 'boss_nivel_2',
          frame: i,
          width: outW,
          height: outH,
          dataUrl: cropToPng(b2Img, sx, sy, sw, sh, outW, outH, dx, dy)
        });
      });

      const bRegImg = await loadImg('/assets/sprites/boss_registry.png');
      results.push({
        category: 'jefe2_sello_respaldo',
        file: 'jefe2_sello/respaldo_boss_registry.png',
        source: 'public/assets/sprites/boss_registry.png',
        key: 'boss_registry',
        frame: 0,
        width: bRegImg.naturalWidth,
        height: bRegImg.naturalHeight,
        dataUrl: cropToPng(bRegImg, 0, 0, bRegImg.naturalWidth, bRegImg.naturalHeight)
      });

      return results;
    }, {
      funcionariosFrames: funcionariosJson.frames,
      jefesFrames: jefesJson.frames
    });

    // Rename citizen/gargoyle frame files descriptively & save
    for (const item of exportedStatic) {
      let file = item.file;
      if (item.category === 'ciudadano_sheet') {
        file = `ciudadano/sheet_${String(item.frame).padStart(2, '0')}_${sheetFrameName(item.frame)}.png`;
      } else if (item.category === 'ciudadano_actions') {
        file = `ciudadano/action_${String(item.frame).padStart(2, '0')}_${ACTION_FRAME_NAMES[item.frame] || 'frame'}.png`;
      } else if (item.category === 'jefe1_gargola' && item.key === 'gargola') {
        file = `jefe1_gargola/gargola_${String(item.frame).padStart(2, '0')}_${GARGOYLE_FRAME_NAMES[item.frame] || 'frame'}.png`;
      }
      await saveDataUrl(file, item.dataUrl);
      manifest.push({
        file,
        category: item.category,
        key: item.key,
        frame: item.frame,
        width: item.width,
        height: item.height,
        source: item.source
      });
    }

    // Export procedural textures by running the real BootScene inside a local Vite server (zero changes to src/)
    const procCount = await exportProceduralTextures(browser, manifest);

    // Write manifest.json and README.md
    const byCategory = {};
    for (const m of manifest) {
      byCategory[m.category] = (byCategory[m.category] || 0) + 1;
    }

    await writeFile(
      join(OUT_DIR, 'manifest.json'),
      JSON.stringify({ total: manifest.length, byCategory, sprites: manifest }, null, 2) + '\n'
    );

    const lines = [
      '# Sprites Finales — Ciudadano Digital',
      '',
      `Total exportado: **${manifest.length} archivos PNG** (siempre **un archivo por sprite**, sin hojas empaquetadas).`,
      '',
      'Para regenerar esta carpeta desde el estado actual del proyecto:',
      '```bash',
      'npm run build && npm run sprites:export',
      '```',
      '',
      '## Distribución por categoría',
      '',
      '| Categoría | Archivos |',
      '|---|---:|',
      ...Object.entries(byCategory).map(([cat, count]) => `| \`${cat}\` | ${count} |`),
      '',
      `> Texturas procedurales exportadas desde Phaser: **${procCount}**`,
      '',
      'Consulta [`manifest.json`](./manifest.json) para el índice completo con dimensiones, clave de textura, índice de cuadro y origen.'
    ];
    await writeFile(join(OUT_DIR, 'README.md'), lines.join('\n') + '\n');

    console.log(`Exportados ${manifest.length} sprites individuales en ${OUT_DIR}`);
    console.log(byCategory);
  } finally {
    await browser.close();
    server.close();
  }
}

async function exportProceduralTextures(browser, manifest) {
  const vite = await createViteServer({
    configFile: false,
    server: { port: 0, host: '127.0.0.1' },
    logLevel: 'silent',
    plugins: [
      {
        name: 'sprite-exporter-virtual-page',
        resolveId(id) {
          if (id === '/__export_entry__.js') return id;
          return null;
        },
        load(id) {
          if (id === '/__export_entry__.js') {
            return `import Phaser from 'phaser';
import { config } from '/src/gameConfig.ts';
window.__EXPORT_GAME__ = new Phaser.Game(config);`;
          }
          return null;
        },
        configureServer(server) {
          server.middlewares.use('/__export_sprites__.html', async (_req, res) => {
            const html = await server.transformIndexHtml(
              '/__export_sprites__.html',
              `<!doctype html><html><body><div id="game"></div><script type="module" src="/__export_entry__.js"></script></body></html>`
            );
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(html);
          });
        }
      }
    ]
  });

  await vite.listen();
  const exportUrl = vite.resolvedUrls.local[0] + '__export_sprites__.html';
  const procPage = await browser.newPage({ viewport: { width: 960, height: 540 } });
  procPage.on('pageerror', (err) => console.error('[export pageerror]', err.message));
  procPage.on('console', (msg) => {
    if (msg.type() === 'error') console.error('[export console.error]', msg.text());
  });

  try {
    await procPage.goto(exportUrl, { waitUntil: 'domcontentloaded' });
    await procPage.waitForFunction(() => {
      const g = window.__EXPORT_GAME__;
      return Boolean(g && g.textures && g.textures.exists('minibus') && g.textures.exists('qr_token'));
    }, { timeout: 25000 });
    await procPage.waitForTimeout(300);

    const exported = await procPage.evaluate(() => {
      const game = window.__EXPORT_GAME__;
      const keys = game.textures.getTextureKeys();
      const out = [];
      for (const key of keys) {
        const tex = game.textures.get(key);
        const src = tex.getSourceImage();
        if (!src) continue;
        const w = src.width || src.naturalWidth || 0;
        const h = src.height || src.naturalHeight || 0;
        if (w <= 0 || h <= 0) continue;
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(src, 0, 0);
        out.push({ key, width: w, height: h, dataUrl: c.toDataURL('image/png') });
      }
      return out;
    });

    let count = 0;
    for (const item of exported) {
      if (!isProceduralSingle(item.key)) continue;
      const folder = isMinibusKey(item.key) ? 'minibus' : 'procedurales';
      const category = isMinibusKey(item.key) ? 'minibus' : 'procedurales';
      const file = `${folder}/${safeName(item.key)}.png`;
      await saveDataUrl(file, item.dataUrl);
      manifest.push({
        file,
        category,
        key: item.key,
        frame: 0,
        width: item.width,
        height: item.height,
        source: 'procedural (BootScene)'
      });
      count++;
    }
    return count;
  } finally {
    await procPage.close();
    await vite.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
