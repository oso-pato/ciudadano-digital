import { expect, test, type Page } from '@playwright/test';

async function openMenu(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  await page.goto('/');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  await page.waitForFunction(() => window.__STATS__ !== undefined);
  return errors;
}

async function clickGame(page: Page, x: number, y: number): Promise<void> {
  const canvas = page.locator('canvas');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('canvas missing');
  await page.mouse.click(box.x + (x / 960) * box.width, box.y + (y / 540) * box.height);
}

async function seedRuns(page: Page): Promise<void> {
  await page.evaluate(() => {
    const stats = window.__STATS__;
    if (!stats) throw new Error('stats missing');
    stats.setAlias('Ciudadano');
    stats.recordRun({
      levelId: 'impuestos',
      difficulty: 'normal',
      elapsedMs: 25000,
      outcome: 'victory',
      tokens: 3,
      deaths: 0,
      recordedAt: 10
    });
    stats.recordRun({
      levelId: 'impuestos',
      difficulty: 'normal',
      elapsedMs: 31000,
      outcome: 'victory',
      tokens: 1,
      deaths: 1,
      recordedAt: 20
    });
    stats.recordRun({
      levelId: 'impuestos',
      difficulty: 'dificil',
      elapsedMs: 27000,
      outcome: 'victory',
      tokens: 2,
      deaths: 0,
      recordedAt: 30
    });
    stats.recordRun({
      levelId: 'transito',
      difficulty: 'normal',
      elapsedMs: 40000,
      outcome: 'defeat',
      tokens: 0,
      deaths: 2,
      recordedAt: 40
    });
  });
}

test.describe('ST4 · Pantalla de Ranking y Estadísticas', () => {
  test('abre con T o el botón Ranking y vuelve con Esc o Menú', async ({ page }) => {
    const errors = await openMenu(page);
    await page.keyboard.press('KeyT');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'StatsScene');
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.statsLevel)).toBe('impuestos');
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.statsHeadline ?? '')).toContain('Aún no hay');

    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');

    await clickGame(page, 210, 250);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'StatsScene');
    await clickGame(page, 860, 500);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
    expect(errors).toEqual([]);
  });

  test('filtra por nivel y dificultad y muestra el top y la sugerencia', async ({ page }) => {
    const errors = await openMenu(page);
    await seedRuns(page);
    await page.keyboard.press('KeyT');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'StatsScene');
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.statsTopMs)).toBe(25000);
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.statsHeadline ?? '')).toMatch(/récord|Oro|25\.00s|medalla/i);

    await page.keyboard.press('KeyG');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.difficulty === 'dificil');
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.statsTopMs)).toBe(27000);

    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.statsLevel === 'derechos_reales');
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.statsTopMs ?? null)).toBeNull();

    await clickGame(page, 334, 78);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.statsLevel === 'transito');
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.statsHeadline ?? '')).toMatch(/récord|victoria|tiempo/i);
    expect(errors).toEqual([]);
  });

  test('edita el alias, persiste tras recargar y no emite errores', async ({ page }) => {
    const errors = await openMenu(page);
    await seedRuns(page);
    await page.keyboard.press('KeyT');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'StatsScene');

    page.once('dialog', (dialog) => {
      void dialog.accept('Ana Digital');
    });
    await page.keyboard.press('KeyA');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.statsAlias === 'Ana Digital');
    page.once('dialog', (dialog) => {
      void dialog.accept('Ana Toque');
    });
    await clickGame(page, 196, 164);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.statsAlias === 'Ana Toque');
    expect(await page.evaluate(() => window.__STATS__?.getAlias())).toBe('Ana Toque');

    await page.reload();
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
    await page.keyboard.press('KeyT');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'StatsScene');
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.statsAlias)).toBe('Ana Toque');
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.statsTopMs)).toBe(25000);
    expect(errors).toEqual([]);
  });
});
