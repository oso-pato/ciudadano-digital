import { expect, test, type Page } from '@playwright/test';
import type { GameDebugState } from '../src/types/game';

async function defeatBossOneInFullRun(page: Page): Promise<GameDebugState> {
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('KeyJ');
  const reachDeadline = Date.now() + 18000;
  while (Date.now() < reachDeadline) {
    const st = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    if (st.bossActive) break;
    if (st.status === 'defeat') {
      await page.keyboard.up('ArrowRight');
      await page.keyboard.up('KeyJ');
      await page.keyboard.press('KeyR');
      await page.waitForTimeout(220);
      await page.keyboard.down('ArrowRight');
      await page.keyboard.down('KeyJ');
      continue;
    }
    const x = st.playerX;
    if ((x >= 820 && x <= 915) || (x >= 1740 && x <= 1835)) {
      await page.keyboard.press('Space');
      await page.waitForTimeout(80);
      await page.keyboard.press('ShiftLeft');
    } else if (
      (x >= 220 && x <= 310) ||
      (x >= 440 && x <= 530) ||
      (x >= 680 && x <= 780) ||
      (x >= 1020 && x <= 1120) ||
      (x >= 1540 && x <= 1655)
    ) {
      await page.keyboard.press('Space');
    }
    await page.waitForTimeout(75);
  }
  await page.keyboard.up('ArrowRight');

  // La entrada congela el mundo. Inicia la maniobra al recuperar el control.
  await page.waitForFunction(() => window.__GAME_DEBUG__?.bossIntroActive === false && window.__GAME_DEBUG__.bossActive);
  await page.keyboard.down('ArrowRight');
  await page.keyboard.press('Space');
  await page.waitForTimeout(380);
  await page.keyboard.up('ArrowRight');

  const bossDeadline = Date.now() + 34000;
  let tick = 0;
  while (Date.now() < bossDeadline) {
    const st = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    if (st.status === 'victory') {
      await page.keyboard.up('KeyJ');
      return st;
    }
    if (st.status === 'defeat') {
      await page.keyboard.up('KeyJ');
      await page.keyboard.press('KeyR');
      await page.waitForTimeout(220);
      return defeatBossOneInFullRun(page);
    }
    if (st.playerY > 400) {
      if (st.playerX >= 2015) {
        await page.keyboard.down('ArrowLeft');
        await page.waitForTimeout(220);
        await page.keyboard.up('ArrowLeft');
        await page.keyboard.down('ArrowRight');
        await page.waitForTimeout(30);
        await page.keyboard.up('ArrowRight');
      } else {
        await page.keyboard.down('ArrowRight');
        await page.keyboard.press('Space');
        await page.waitForTimeout(420);
        await page.keyboard.up('ArrowRight');
      }
    } else if (st.playerX > 2180) {
      await page.keyboard.down('ArrowLeft');
      await page.waitForTimeout(90);
      await page.keyboard.up('ArrowLeft');
      await page.keyboard.down('ArrowRight');
      await page.waitForTimeout(35);
      await page.keyboard.up('ArrowRight');
    } else if (tick % 14 === 0) {
      await page.keyboard.press('Space');
    }
    tick += 1;
    await page.waitForTimeout(105);
  }
  await page.keyboard.up('KeyJ');
  return page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
}

test.describe('Modo Run Completo (Nivel 1 → Nivel 2)', () => {
  test('inicia Run Completo desde Menú, reinicia limpio y acumula tiempo al pasar a Nivel 2', async ({
    page
  }) => {
    test.setTimeout(55_000);
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.stack || err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await page.goto('/');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');

    // Inicia Modo Run Completo con tecla [F]
    await page.keyboard.press('KeyF');
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.scene === 'LevelScene' &&
        window.__GAME_DEBUG__?.levelId === 'impuestos' &&
        window.__GAME_DEBUG__?.fullRun === true
    );

    const startState = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(startState.fullRun).toBe(true);
    expect(startState.fullRunStageIndex).toBe(0);
    expect(startState.fullRunCompleted).toBe(false);

    // Avanza unos instantes y verifica que [R] reinicia el Run Completo desde 0
    await page.waitForTimeout(450);
    await page.keyboard.press('KeyR');
    await page.waitForTimeout(160);
    const afterReset = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(afterReset.fullRun).toBe(true);
    expect(afterReset.levelId).toBe('impuestos');
    expect(afterReset.fullRunTotalMs ?? 99999).toBeLessThan(600);

    // Supera Nivel 1 y verifica transición acumulada hacia Nivel 2
    const stageOneVictory = await defeatBossOneInFullRun(page);
    expect(stageOneVictory.status, JSON.stringify(stageOneVictory)).toBe('victory');
    expect(stageOneVictory.fullRun).toBe(true);
    expect(stageOneVictory.fullRunCompleted).toBe(false);
    const stageOneTotalMs = stageOneVictory.fullRunTotalMs ?? 0;
    expect(stageOneTotalMs).toBeGreaterThan(2000);

    // Pulsa [Enter] para continuar al Nivel 2 conservando el tiempo acumulado total
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.scene === 'LevelScene' &&
        window.__GAME_DEBUG__?.levelId === 'derechos_reales' &&
        window.__GAME_DEBUG__?.fullRun === true,
      undefined,
      { timeout: 5000 }
    );

    await page.waitForTimeout(250);
    const stageTwoState = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(stageTwoState.fullRun).toBe(true);
    expect(stageTwoState.fullRunStageIndex).toBe(1);
    expect(stageTwoState.fullRunTotalMs ?? 0).toBeGreaterThanOrEqual(stageOneTotalMs);
    expect(stageTwoState.elapsedMs).toBeLessThan(stageTwoState.fullRunTotalMs ?? 0);

    // Verifica que [R] en Nivel 2 durante Run Completo vuelve al inicio del Run (Nivel 1)
    await page.keyboard.press('KeyR');
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.scene === 'LevelScene' &&
        window.__GAME_DEBUG__?.levelId === 'impuestos' &&
        window.__GAME_DEBUG__?.fullRun === true,
      undefined,
      { timeout: 4000 }
    );
    const fullResetState = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(fullResetState.fullRunStageIndex).toBe(0);
    expect(fullResetState.fullRunTotalMs ?? 99999).toBeLessThan(800);
    expect(errors).toEqual([]);
  });
});
