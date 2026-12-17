import { expect, test } from '@playwright/test';
import type { GameDebugState } from '../src/types/game';
import { LEVELS } from '../src/data/levels';

test.describe('Nivel 1 — Pulido Visual y Boss Monstruo de Impuestos', () => {
  test('mantiene separados el impulsor y RECARGOS, y aparta etiquetas de peligro', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.goto('/');
    const level = LEVELS.impuestos;
    const pad = level.boostPads?.[1];
    const recargos = level.hazards.find((hazard) => hazard.label === 'RECARGOS');
    expect(pad).toBeDefined();
    expect(recargos).toBeDefined();
    expect(Math.abs(pad!.x - recargos!.x)).toBeGreaterThan((pad!.width ?? 72) / 2 + recargos!.width / 2);
    expect(level.boostPads?.[0].labelOffsetY).toBeLessThan(-34);
    expect(level.platforms.filter((platform) => platform.temporary).every((platform) => platform.labelOffsetY === -22)).toBe(true);
    expect(errors).toEqual([]);
  });

  test('entra a Fase 2 del Monstruo de Impuestos con telegrafiado y reinicia limpio sin errores JS', async ({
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

    await page.goto('/');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');

    await page.keyboard.press('Digit1');
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.scene === 'LevelScene' &&
        window.__GAME_DEBUG__?.levelId === 'impuestos'
    );

    // Avanza hacia la arena del Boss 1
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
        await page.waitForTimeout(200);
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

    // Salta a la plataforma de la arena y baja al Boss 1 por debajo del 50% (<= 11 HP) para activar Fase 2
    await page.keyboard.down('ArrowRight');
    await page.keyboard.press('Space');
    await page.waitForTimeout(360);
    await page.keyboard.up('ArrowRight');

    const phaseTwoDeadline = Date.now() + 20000;
    let reachedPhaseTwo = false;
    let tick = 0;
    while (Date.now() < phaseTwoDeadline) {
      const st = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
      if (st.bossHp <= 11 || st.status === 'victory') {
        reachedPhaseTwo = true;
        break;
      }
      if (st.status === 'defeat') break;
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
      } else if (tick % 12 === 0) {
        await page.keyboard.press('Space');
      }
      tick += 1;
      await page.waitForTimeout(105);
    }
    await page.keyboard.up('KeyJ');

    expect(reachedPhaseTwo).toBe(true);
    // Deja correr el aura de Fase 2 + ciclo de telegrafiado unos frames
    await page.waitForTimeout(600);

    // Verifica limpieza en SHUTDOWN al reiniciar Nivel 1 con [R]
    await page.keyboard.press('KeyR');
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.scene === 'LevelScene' &&
        window.__GAME_DEBUG__?.levelId === 'impuestos' &&
        (window.__GAME_DEBUG__?.playerX ?? 999) < 160,
      undefined,
      { timeout: 4000 }
    );
    await page.waitForTimeout(250);
    expect(errors).toEqual([]);
  });
});
