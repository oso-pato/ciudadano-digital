import { expect, test, type Page } from '@playwright/test';
import type { GameDebugState } from '../src/types/game';

async function enterLevelOne(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () =>
      window.__GAME_DEBUG__?.scene === 'LevelScene' &&
      window.__GAME_DEBUG__?.levelId === 'impuestos'
  );
}

async function readState(page: Page): Promise<GameDebugState> {
  return page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
}

/** Se coloca sobre el primer impulsor (x≈478) sin pasarse de largo. */
async function standOnFirstPad(page: Page): Promise<void> {
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => (window.__GAME_DEBUG__?.playerX ?? 0) >= 470, {
    timeout: 5000
  });
  await page.keyboard.up('ArrowRight');
}

test.describe('Ciudadano Digital — Impulsores Trámite Express (Nivel 1)', () => {
  test('el impulso real eleva al jugador hacia la ruta alta de tokens QR', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.stack || err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await enterLevelOne(page);
    const initial = await readState(page);
    expect(initial.boostPadCount).toBe(2);
    expect(initial.boostPadUses).toBe(0);

    // Aterriza en el suelo del spawn antes de medir el impulso
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.playerY ?? 0) >= 460, {
      timeout: 4000
    });
    const grounded = await readState(page);

    await standOnFirstPad(page);
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.boostPadUses ?? 0) >= 1, {
      timeout: 4000
    });
    const boosted = await readState(page);
    expect(boosted.boostPadUses).toBeGreaterThanOrEqual(1);
    expect(boosted.playerX).toBeGreaterThanOrEqual(440);
    expect(boosted.playerX).toBeLessThanOrEqual(560);
    // El cartel del pad no aplica daño ni cambia el estado de carrera
    expect(boosted.status).toBe('playing');
    expect(boosted.playerHp).toBe(grounded.playerHp);

    // Impulso vertical real: supera la altura de la primera plataforma de tokens (y≈410)
    await page.waitForFunction(
      (baseline) => (window.__GAME_DEBUG__?.playerY ?? 999) <= baseline - 140,
      grounded.playerY,
      { timeout: 3000 }
    );
    const rising = await readState(page);
    expect(rising.playerY).toBeLessThanOrEqual(grounded.playerY - 140);

    // Alcanza la franja de la ruta alta (token QR de x=340 se apoya en y=365)
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.playerY ?? 999) <= 320, {
      timeout: 3000
    });
    const highRoute = await readState(page);
    expect(highRoute.playerY).toBeLessThanOrEqual(320);
    expect(errors).toEqual([]);
  });

  test('reinicio con R limpia los impulsores y vuelven a funcionar', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.stack || err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await enterLevelOne(page);
    expect((await readState(page)).boostPadCount).toBe(2);

    // Primer uso + rebote sobre el propio pad (aire ≈1.5s > cooldown de 700ms)
    await standOnFirstPad(page);
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.boostPadUses ?? 0) >= 1, {
      timeout: 4000
    });
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.boostPadUses ?? 0) >= 2, {
      timeout: 6000
    });

    // Reinicio limpio: la escena se reconstruye sin arrastrar usos ni sprites
    await page.keyboard.press('KeyR');
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.scene === 'LevelScene' &&
        window.__GAME_DEBUG__?.levelId === 'impuestos' &&
        (window.__GAME_DEBUG__?.boostPadUses ?? -1) === 0 &&
        (window.__GAME_DEBUG__?.playerX ?? 999) < 150,
      { timeout: 5000 }
    );
    const restarted = await readState(page);
    expect(restarted.boostPadUses).toBe(0);
    expect(restarted.boostPadCount).toBe(2);
    expect(restarted.playerX).toBeLessThan(150);

    // Tras el reinicio el impulsor sigue lanzando al jugador
    await standOnFirstPad(page);
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.boostPadUses ?? 0) >= 1, {
      timeout: 4000
    });
    const reused = await readState(page);
    expect(reused.boostPadUses).toBeGreaterThanOrEqual(1);
    expect(errors).toEqual([]);
  });
});
