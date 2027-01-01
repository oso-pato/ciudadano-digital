import { expect, test, type Page } from '@playwright/test';

async function openMenu(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  await page.goto('/');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  return errors;
}

async function tapGame(page: Page, x: number, y: number): Promise<void> {
  const box = await page.locator('canvas').boundingBox();
  if (!box) throw new Error('canvas missing');
  await page.touchscreen.tap(box.x + (x / 960) * box.width, box.y + (y / 540) * box.height);
}

test.describe('Portrait · Menú y HUD en pantallas verticales pequeñas', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true
  });

  test('agranda tarjetas y tipografía en retrato y entra a un trámite', async ({ page }) => {
    const errors = await openMenu(page);
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.portraitUi)).toBe(true);
    const canvas = await page.locator('canvas').boundingBox();
    expect(canvas?.width ?? 0).toBeGreaterThan(300);
    expect((canvas?.height ?? 0) / (canvas?.width ?? 1)).toBeLessThan(0.7);

    await tapGame(page, 480, 200);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'LevelScene');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.portraitUi === true);
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.mobileControlsVisible)).toBe(true);

    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.portraitUi)).toBe(true);
    expect(errors).toEqual([]);
  });

  test('el menú de escritorio conserva el layout horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 540 });
    const errors = await openMenu(page);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.portraitUi === false);
    await page.keyboard.press('Digit1');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'LevelScene');
    expect(errors).toEqual([]);
  });
});
