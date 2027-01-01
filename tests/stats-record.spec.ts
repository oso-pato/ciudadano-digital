import { expect, test, type Page } from '@playwright/test';
import { DIFFICULTY_STORAGE_KEY } from '../src/stats/difficultyStore';
import { STATS_STORAGE_KEY } from '../src/stats/statsTypes';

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

test.describe('ST3 · Registro automático y dificultad seleccionable', () => {
  test('el menú cicla dificultad con G, acepta toque y persiste al recargar', async ({ page }) => {
    const errors = await openMenu(page);
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.difficulty)).toBe('normal');

    await page.keyboard.press('KeyG');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.difficulty === 'dificil');

    await clickGame(page, 820, 418);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.difficulty === 'experto');
    expect(await page.evaluate((key) => window.localStorage.getItem(key), DIFFICULTY_STORAGE_KEY)).toBe('experto');

    await page.reload();
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.difficulty)).toBe('experto');
    expect(errors).toEqual([]);
  });

  test('registra el intento al reiniciar con R y conserva la migración', async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem('ciudadano_digital_best_impuestos', '15000');
    });
    const errors = await openMenu(page);
    const migrated = await page.evaluate(() => window.__STATS__?.getTopTimes('impuestos', 'normal')[0]?.elapsedMs);
    expect(migrated).toBe(15000);

    await page.keyboard.press('Digit1');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'LevelScene');
    const normalGold = await page.evaluate(() => window.__GAME_DEBUG__?.medalGoldMs ?? 0);
    expect(normalGold).toBeGreaterThan(0);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');

    await page.keyboard.press('KeyG');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.difficulty === 'dificil');
    await page.keyboard.press('Digit1');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'LevelScene');
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.difficulty)).toBe('dificil');
    const hardGold = await page.evaluate(() => window.__GAME_DEBUG__?.medalGoldMs ?? 0);
    expect(hardGold).toBe(Math.round(normalGold * 0.9));

    await page.keyboard.press('KeyR');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'LevelScene');
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.statsRunsCount ?? 0) >= 1);
    const afterRestart = await page.evaluate(() => ({
      difficulty: window.__GAME_DEBUG__?.difficulty,
      runs: window.__STATS__?.load().runs.filter((run) => run.levelId === 'impuestos' && !run.migrated) ?? [],
      legacy: window.localStorage.getItem('ciudadano_digital_best_impuestos'),
      raw: window.localStorage.getItem('ciudadano_digital_stats_v1')
    }));
    expect(afterRestart.difficulty).toBe('dificil');
    expect(afterRestart.runs.some((run) => run.outcome === 'abort' && run.difficulty === 'dificil')).toBe(true);
    expect(afterRestart.legacy).toBe('15000');
    expect(afterRestart.raw).toContain('"version":1');

    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
    const afterMenu = await page.evaluate(() => window.__STATS__?.getSummary({ levelId: 'impuestos' }).attempts ?? 0);
    expect(afterMenu).toBeGreaterThanOrEqual(3);
    expect(errors).toEqual([]);
  });

  test('el minibús registra el aborto al pulsar R y no emite errores', async ({ page }) => {
    const errors = await openMenu(page);
    await page.keyboard.press('Digit5');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MinibusScene');
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.difficulty)).toBe('normal');
    await page.keyboard.press('KeyR');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MinibusScene');
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.statsRunsCount ?? 0) >= 1);
    const recorded = await page.evaluate(() =>
      window.__STATS__?.load().runs.some((run) => run.levelId === 'minibus' && run.outcome === 'abort')
    );
    expect(recorded).toBe(true);
    expect(await page.evaluate((key) => window.localStorage.getItem(key), STATS_STORAGE_KEY)).toContain('minibus');
    expect(errors).toEqual([]);
  });
});
