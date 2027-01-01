import { expect, test, type Page } from '@playwright/test';

async function enterMinibus(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  await page.goto('/');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  await page.keyboard.press('Digit5');
  await page.waitForFunction(
    () => window.__GAME_DEBUG__?.scene === 'MinibusScene' && window.__GAME_DEBUG__?.levelId === 'minibus'
  );
  return errors;
}

test.describe('5F · Arte de los tres barrios', () => {
  test('carga fachadas y paradas, se lee en móvil y reinicia con R', async ({ page }) => {
    const errors = await enterMinibus(page);
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.minibusDistrictArt)).toBe(true);
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.minibusSector)).toBe('Avenida Fiscal');

    for (const viewport of [
      { width: 960, height: 540 },
      { width: 640, height: 360 }
    ]) {
      await page.setViewportSize(viewport);
      await page.waitForTimeout(150);
      const box = await page.locator('canvas').boundingBox();
      expect(box?.width ?? 0).toBeGreaterThan(300);
      expect(box?.height ?? 0).toBeGreaterThan(180);
    }

    await page.keyboard.press('KeyR');
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.status === 'playing' &&
        window.__GAME_DEBUG__?.minibusSector === 'Avenida Fiscal'
    );
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.minibusDistrictArt)).toBe(true);
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.playerHp)).toBe(5);
    expect(errors).toEqual([]);
  });
});
