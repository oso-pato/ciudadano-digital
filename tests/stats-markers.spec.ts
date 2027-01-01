import { expect, test, type Page } from '@playwright/test';

// Sample the rendered canvas at game resolution so the same assertions cover both viewports.
async function renderedMarkers(page: Page) {
  const screenshot = await page.locator('#game-container canvas').screenshot();
  return page.evaluate(async (base64) => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + base64;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(image, 0, 0, 960, 540);
    const pixels = ctx.getImageData(0, 0, 960, 540).data;
    function count(x: number, y: number, w: number, h: number, color: number[]) {
      let total = 0;
      for (let row = y; row < y + h; row++) {
        for (let col = x; col < x + w; col++) {
          const i = 4 * (row * 960 + col);
          if (color.every((v, channel) => Math.abs(pixels[i + channel] - v) < 24)) total++;
        }
      }
      return total;
    }
    const personal = [104, 238, 212];
    const demo = [255, 206, 112];
    return {
      flag: count(330, 140, 20, 50, personal),
      hudPersonal: count(18 + 14 - 2, 88, 7, 13, personal),
      hudDemo: count(18 + 33 - 2, 92, 7, 10, demo),
      busFlag: count(374, 100, 14, 340, personal)
    };
  }, screenshot.toString('base64'));
}

for (const width of [960, 640]) {
  test('banderas y barra de avance a ' + width + ' px', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', err => errors.push(err.message));
    await page.setViewportSize({ width, height: width * 9 / 16 });
    await page.goto('/');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
    await page.evaluate(() => {
      const repo = window.__STATS__!;
      repo.recordRun({ levelId: 'minibus', difficulty: 'normal', outcome: 'abort', elapsedMs: 1500,
        maxProgressPct: 5, farthestX: 380, farthestY: 4150 });
      for (const [difficulty, pct, x] of [['normal', 10, 340], ['normal', 5, 210], ['experto', 50, 1400]] as const) {
        repo.recordRun({ levelId: 'impuestos', difficulty, outcome: 'abort', elapsedMs: 3500,
          maxProgressPct: pct, farthestX: x, farthestY: 210 });
      }
    });
    await page.keyboard.press('1');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.levelId === 'impuestos');
    for (let attempt = 0; attempt < 2; attempt++) {
      const marks = await renderedMarkers(page);
      expect(marks.flag).toBeGreaterThan(15);
      expect(marks.hudPersonal).toBeGreaterThan(4);
      expect(marks.hudDemo).toBeGreaterThan(4);
      if (attempt === 0) {
        await page.keyboard.press('r');
        await page.waitForFunction(() => window.__GAME_DEBUG__?.statsRunsCount === 5);
      }
    }
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
    await page.keyboard.press('5');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.levelId === 'minibus');
    const bus = await renderedMarkers(page);
    expect(bus.hudPersonal).toBe(0);
    expect(bus.busFlag).toBeGreaterThan(15);
    expect(errors).toEqual([]);
  });
}
