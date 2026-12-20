import { expect, test, type Page } from '@playwright/test';

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  const loaded = new Set<string>();
  page.on('response', r => { if (r.ok()) loaded.add(new URL(r.url()).pathname); });
  await page.goto('/');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  for (const file of ['sprites/player_actions.png',
    'sprites/funcionarios.json', 'sprites/funcionarios.png', 'sprites/jefes.json', 'sprites/jefes.png']) {
    expect(loaded.has('/assets/' + file), file).toBeTruthy();
  }
  for (const removedBg of ['portada.jpg', 'panoramas.jpg', 'avenida.jpg']) {
    expect(loaded.has('/assets/' + removedBg), removedBg).toBeFalsy();
  }
  await page.keyboard.press('Digit1');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.playerAnimation === 'player_idle');
  return errors;
}

test('una copia mantiene I durante el salto a II y R restaura ambos sellos', async ({ page }) => {
  const errors = await open(page);
  await page.keyboard.press('KeyK');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.copyStamped);
  expect(await page.evaluate(() => window.__GAME_DEBUG__?.playerSheet)).toBe('player_actions');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.playerAnimation === 'player_idle');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.playerAnimation === 'player_jump');
  await page.waitForFunction(() => (window.__GAME_DEBUG__?.playerY ?? 540) < 350);
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => (window.__GAME_DEBUG__?.playerX ?? 0) >= 321);
  await page.keyboard.up('ArrowRight');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.copySolved, undefined, { timeout: 3000 });
  expect(await page.evaluate(() => window.__GAME_DEBUG__?.copyActive)).toBe(false);
  await page.keyboard.press('KeyR');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.copySolved === false);
  expect(await page.evaluate(() => window.__GAME_DEBUG__?.copyStamped)).toBe(false);
  expect(errors).toEqual([]);
});

test.describe('Copia táctil', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 640, height: 360 } });

  test('expira sin completar el puzle y la guía registra ambos toques', async ({ page }) => {
    const errors = await open(page);
    await page.touchscreen.tap(590, 335);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.copyStamped && window.__GAME_DEBUG__.tutorialDashUsed);
    await page.waitForFunction(() => !window.__GAME_DEBUG__?.copyActive, undefined, { timeout: 9000 });
    await page.touchscreen.tap(512, 335);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.tutorialJumpUsed);
    const state = await page.evaluate(() => window.__GAME_DEBUG__!);
    expect(state.copySolved).toBe(false);
    expect(state.copyStamped).toBe(false);
    expect(state.tutorialGuideVisible).toBe(false);
    expect(errors).toEqual([]);
  });
});
