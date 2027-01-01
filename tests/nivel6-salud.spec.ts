import { expect, test, type Page } from '@playwright/test';
import type { GameDebugState } from '../src/types/game';

async function readState(page: Page): Promise<GameDebugState> {
  return page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
}

async function enterLevelSix(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  await page.keyboard.press('Digit6');
  await page.waitForFunction(
    () =>
      window.__GAME_DEBUG__?.scene === 'LevelScene' &&
      window.__GAME_DEBUG__?.levelId === 'salud'
  );
}

test.describe('Ciudadano Digital — Nivel 6: Caja de Salud', () => {
  test('se accede con [6], la ficha se agota y un turno reinicia el reloj', async ({ page }) => {
    test.setTimeout(55_000);
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.stack || err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });

    await enterLevelSix(page);
    const initial = await readState(page);
    expect(initial.fichaClockMs ?? 0).toBeGreaterThan(7000);
    expect(initial.fichaDraining).toBe(false);
    expect(initial.minionCount).toBeGreaterThanOrEqual(3);

    await page.waitForFunction(() => window.__GAME_DEBUG__?.fichaDraining === true, undefined, {
      timeout: 20000
    });
    const drained = await readState(page);
    expect(drained.fichaDraining).toBe(true);
    expect(drained.hudStatusNotice).toBe('¡FICHA AGOTADA! RECOGE UN TURNO');

    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(
      () => (window.__GAME_DEBUG__?.goldenTokensCollected ?? 0) >= 1 || (window.__GAME_DEBUG__?.playerX ?? 0) >= 560,
      undefined,
      { timeout: 10000 }
    );
    await page.keyboard.up('ArrowRight');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.fichaDraining === false, undefined, {
      timeout: 4000
    });
    expect((await readState(page)).fichaClockMs ?? 0).toBeGreaterThan(6000);

    await page.keyboard.press('KeyR');
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.levelId === 'salud' &&
        (window.__GAME_DEBUG__?.playerX ?? 999) < 160 &&
        window.__GAME_DEBUG__?.fichaDraining === false,
      undefined,
      { timeout: 6000 }
    );
    expect(errors).toEqual([]);
  });

  test('llega a La Receta Ilegible, ve un teletransporte y reinicia con [R]', async ({ page }) => {
    test.setTimeout(75_000);
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.stack || err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });

    await enterLevelSix(page);
    await page.keyboard.down('KeyJ');
    await page.keyboard.down('ArrowRight');
    const deadline = Date.now() + 40000;
    while (Date.now() < deadline) {
      const st = await readState(page);
      if (st.bossActive) break;
      if (st.status === 'defeat' || st.playerY > 505) {
        await page.keyboard.up('ArrowRight');
        await page.keyboard.up('KeyJ');
        await page.keyboard.press('KeyR');
        await page.waitForTimeout(260);
        await page.keyboard.down('KeyJ');
        await page.keyboard.down('ArrowRight');
        continue;
      }
      if (st.playerX >= 930 && st.playerX <= 1000) {
        await page.keyboard.press('Space');
      }
      if (st.fichaDraining) {
        // Sigue avanzando: las fichas doradas están en el suelo del recorrido.
      }
      await page.waitForTimeout(70);
    }
    await page.keyboard.up('ArrowRight');
    await page.keyboard.up('KeyJ');

    const arena = await readState(page);
    expect(arena.bossActive).toBe(true);
    expect(arena.bossHp).toBeGreaterThan(0);

    await page.keyboard.down('KeyJ');
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.recetaTeleports ?? 0) >= 1, undefined, {
      timeout: 8000
    });
    const hpBefore = (await readState(page)).bossHp;
    await page.waitForFunction(
      (hp) => (window.__GAME_DEBUG__?.bossHp ?? hp) < hp,
      hpBefore,
      { timeout: 10000 }
    );
    await page.keyboard.up('KeyJ');

    await page.keyboard.press('KeyR');
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.levelId === 'salud' &&
        window.__GAME_DEBUG__?.bossActive === false &&
        (window.__GAME_DEBUG__?.recetaTeleports ?? 0) === 0,
      undefined,
      { timeout: 6000 }
    );
    expect(errors).toEqual([]);
  });
});
