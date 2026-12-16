import { expect, test, type Page } from '@playwright/test';
import type { GameDebugState } from '../src/types/game';

async function readState(page: Page): Promise<GameDebugState> {
  return page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
}

async function enterLevelFour(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  await page.keyboard.press('Digit4');
  await page.waitForFunction(
    () =>
      window.__GAME_DEBUG__?.scene === 'LevelScene' &&
      window.__GAME_DEBUG__?.levelId === 'aduana'
  );
}

async function advanceToCustomsBoss(page: Page): Promise<void> {
  await page.keyboard.down('KeyJ');
  await page.keyboard.down('ArrowRight');
  const deadline = Date.now() + 34000;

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
    const x = st.playerX;
    if ((x >= 815 && x <= 895) || (x >= 1705 && x <= 1800)) {
      await page.keyboard.press('Space');
      await page.waitForTimeout(60);
    }
    await page.waitForTimeout(70);
  }

  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('KeyJ');
}

test.describe('Ciudadano Digital — Nivel 4: Aduana e Importaciones', () => {
  test('se accede con [4] y la cinta transportadora arrastra al jugador en reposo', async ({
    page
  }) => {
    test.setTimeout(45_000);
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.stack || err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await enterLevelFour(page);

    const initial = await readState(page);
    expect(initial.conveyorBeltCount).toBe(2);
    expect(initial.conveyorBeltPushes).toBe(0);
    expect(initial.playerHp).toBe(5);
    expect(initial.minionCount).toBeGreaterThanOrEqual(3);

    // Camina hasta la primera cinta (centro x=540, ancho 170) y suelta el control.
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.playerX ?? 0) >= 505, {
      timeout: 7000
    });
    await page.keyboard.up('ArrowRight');

    const onBelt = await readState(page);
    await page.waitForFunction(
      (startX) => {
        const st = window.__GAME_DEBUG__;
        return (
          (st?.conveyorBeltPushes ?? 0) > 0 &&
          (st?.playerX ?? startX) >= startX + 35
        );
      },
      onBelt.playerX,
      { timeout: 4000 }
    );

    const pushed = await readState(page);
    expect(pushed.conveyorBeltPushes).toBeGreaterThan(0);
    expect(pushed.playerX).toBeGreaterThanOrEqual(onBelt.playerX + 35);
    expect(pushed.playerY).toBeLessThan(510);

    // Reinicio limpio con [R]: contadores de cinta a cero y sin errores JS.
    await page.keyboard.press('KeyR');
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.scene === 'LevelScene' &&
        window.__GAME_DEBUG__?.levelId === 'aduana' &&
        (window.__GAME_DEBUG__?.playerX ?? 999) < 160,
      undefined,
      { timeout: 6000 }
    );
    const restarted = await readState(page);
    expect(restarted.conveyorBeltPushes).toBe(0);
    expect(restarted.conveyorBeltCount).toBe(2);
    expect(restarted.playerHp).toBe(5);
    expect(errors).toEqual([]);
  });

  test('llega al Boss Retenedor de Carga, lo daña y reinicia con [R] sin errores JS', async ({
    page
  }) => {
    test.setTimeout(75_000);
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.stack || err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await enterLevelFour(page);
    await advanceToCustomsBoss(page);

    const bossReady = await readState(page);
    expect(bossReady.status, JSON.stringify(bossReady)).toBe('boss');
    expect(bossReady.bossActive).toBe(true);
    expect(bossReady.bossHp).toBeGreaterThan(0);

    // El Retenedor alterna descargas telegrafiadas y ráfagas de paquetes.
    await page.waitForFunction(
      () => {
        const state = window.__GAME_DEBUG__?.bossState;
        return state === 'slam_telegraph' || state === 'slamming' || state === 'burst';
      },
      undefined,
      { timeout: 9000 }
    );

    const hpBefore = bossReady.bossHp;
    await page.keyboard.down('KeyJ');
    await page.waitForFunction(
      (initialHp) => (window.__GAME_DEBUG__?.bossHp ?? initialHp) < initialHp,
      hpBefore,
      { timeout: 14000 }
    );
    await page.keyboard.up('KeyJ');

    const afterDamage = await readState(page);
    expect(afterDamage.bossHp).toBeLessThan(hpBefore);
    expect(afterDamage.status).not.toBe('defeat');

    // Reinicio rápido con [R]: nivel limpio y telemetría de cintas en cero.
    await page.keyboard.press('KeyR');
    await page.waitForFunction(
      () => {
        const st = window.__GAME_DEBUG__;
        return (
          st?.scene === 'LevelScene' &&
          st?.levelId === 'aduana' &&
          st?.bossActive === false &&
          (st?.playerX ?? 999) < 160
        );
      },
      undefined,
      { timeout: 6000 }
    );

    const restarted = await readState(page);
    expect(restarted.conveyorBeltPushes).toBe(0);
    expect(restarted.conveyorBeltCount).toBe(2);
    expect(restarted.elapsedMs).toBeLessThan(2500);
    expect(errors).toEqual([]);
  });
});
