import { expect, test, type Page } from '@playwright/test';
import type { GameDebugState } from '../src/types/game';

interface TokenLogEntry {
  elapsedMs: number;
  tokens: number;
  golden: number;
}

interface TokenLogWindow extends Window {
  __TOKEN_LOG__?: TokenLogEntry[];
}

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

/** Muestrea `window.__GAME_DEBUG__` cada frame para medir el salto exacto del cronómetro. */
async function startTokenLog(page: Page): Promise<void> {
  await page.evaluate(() => {
    const target = window as TokenLogWindow;
    target.__TOKEN_LOG__ = [];
    const sample = (): void => {
      const state = window.__GAME_DEBUG__;
      if (state) {
        target.__TOKEN_LOG__!.push({
          elapsedMs: state.elapsedMs,
          tokens: state.tokensCollected ?? 0,
          golden: state.goldenTokensCollected ?? 0
        });
      }
      window.requestAnimationFrame(sample);
    };
    window.requestAnimationFrame(sample);
  });
}

/**
 * Ruta real a la "Ventanilla de Turno Extra": camina hasta el primer "Trámite
 * Express" (x≈478), deja que el impulsor lance al jugador, y ya pasado el apex
 * deriva a la izquierda para aterrizar en la repisa dorada (x=270..430, y=250).
 */
async function rideBoostToGoldenLedge(page: Page): Promise<void> {
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => (window.__GAME_DEBUG__?.playerX ?? 0) >= 468, {
    timeout: 8000
  });
  await page.keyboard.up('ArrowRight');

  await page.waitForFunction(() => (window.__GAME_DEBUG__?.boostPadUses ?? 0) >= 1, {
    timeout: 4000
  });
  await page.waitForFunction(() => (window.__GAME_DEBUG__?.playerY ?? 999) <= 140, {
    timeout: 3000
  });

  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => (window.__GAME_DEBUG__?.goldenTokensCollected ?? 0) >= 1, {
    timeout: 6000
  });
  await page.keyboard.up('ArrowLeft');
}

test.describe('Nivel 1 — Ventanilla de Turno Extra (token dorado)', () => {
  test('el token dorado descuenta ~1.5s al cronómetro y suma tokens dorados', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.stack || err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await enterLevelOne(page);
    const initial = await readState(page);
    expect(initial.goldenTokensCollected ?? 0).toBe(0);
    expect(initial.tokensCollected ?? 0).toBe(0);
    expect(initial.hudGoldenText ?? '').toContain('TURNO EXTRA 0/1');

    await startTokenLog(page);
    await rideBoostToGoldenLedge(page);

    const collected = await readState(page);
    expect(collected.goldenTokensCollected).toBe(1);
    expect(collected.goldenTokensTotal).toBe(1);
    expect(collected.hudGoldenText ?? '').toContain('TURNO EXTRA 1/1');
    expect(collected.tokensCollected).toBeGreaterThanOrEqual(1);
    expect(collected.playerHp).toBeGreaterThan(0);

    // El salto real del cronómetro en el frame de la recogida debe ser ~-1500ms
    const log = await page.evaluate(
      () => (window as TokenLogWindow).__TOKEN_LOG__?.slice() ?? []
    );
    const goldenIndex = log.findIndex((entry) => entry.golden >= 1);
    expect(goldenIndex).toBeGreaterThan(0);
    const before = log[goldenIndex - 1];
    const after = log[goldenIndex];
    expect(after.tokens).toBeGreaterThanOrEqual(before.tokens + 1);
    const elapsedDelta = after.elapsedMs - before.elapsedMs;
    expect(elapsedDelta).toBeLessThanOrEqual(-1250);
    expect(elapsedDelta).toBeGreaterThanOrEqual(-1650);
    expect(errors).toEqual([]);
  });

  test('el reinicio con R reconstruye la repisa dorada sin arrastrar estado ni errores JS', async ({
    page
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.stack || err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await enterLevelOne(page);
    await rideBoostToGoldenLedge(page);

    const collected = await readState(page);
    expect(collected.goldenTokensCollected).toBe(1);
    expect(collected.boostPadUses).toBeGreaterThanOrEqual(1);

    await page.keyboard.press('KeyR');
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.scene === 'LevelScene' &&
        window.__GAME_DEBUG__?.levelId === 'impuestos' &&
        (window.__GAME_DEBUG__?.goldenTokensCollected ?? -1) === 0 &&
        (window.__GAME_DEBUG__?.playerX ?? 999) < 150,
      undefined,
      { timeout: 5000 }
    );

    // El HUD se detiene y se relanza al reiniciar: esperar su primer frame.
    await page.waitForFunction(
      () => (window.__GAME_DEBUG__?.hudGoldenText ?? '').includes('TURNO EXTRA 0/1'),
      undefined,
      { timeout: 3000 }
    );
    const restarted = await readState(page);
    expect(restarted.goldenTokensCollected).toBe(0);
    expect(restarted.goldenTokensTotal).toBe(1);
    expect(restarted.hudGoldenText ?? '').toContain('TURNO EXTRA 0/1');
    expect(restarted.tokensCollected).toBe(0);
    expect(restarted.boostPadUses).toBe(0);
    expect(restarted.elapsedMs).toBeLessThan(1500);

    // Tras el reinicio la repisa y su token vuelven a estar disponibles
    await rideBoostToGoldenLedge(page);
    const replayed = await readState(page);
    expect(replayed.goldenTokensCollected).toBe(1);
    expect(errors).toEqual([]);
  });
});
