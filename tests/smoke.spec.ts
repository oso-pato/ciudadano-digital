import { expect, test } from '@playwright/test';
import type { GameDebugState } from '../src/types/game';

test.describe('Ciudadano Digital — Smoke E2E', () => {
  test('carga menú, inicia Nivel 1 y Nivel 2, dispara sin congelar y sin errores JS', async ({
    page
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await page.goto('/');

    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThan(300);
    expect(box!.height).toBeGreaterThan(200);

    // Espera a que Phaser termine BootScene y pase a MenuScene
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');

    // Entra al Nivel 1 (Impuestos)
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.scene === 'LevelScene' &&
        window.__GAME_DEBUG__?.levelId === 'impuestos'
    );

    const initialState = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(initialState.playerHp).toBe(5);
    expect(initialState.status).toBe('playing');
    expect(initialState.minionCount).toBeGreaterThanOrEqual(4);

    // Simula movimiento, salto, dash y luego disparos reales (KeyJ) hacia el primer enemigo
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(450);
    await page.keyboard.press('Space');
    await page.waitForTimeout(150);
    await page.keyboard.press('ShiftLeft');
    await page.waitForTimeout(200);
    await page.keyboard.up('ArrowRight');

    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('KeyJ');
      await page.waitForTimeout(210);
    }

    const afterCombat = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(afterCombat.playerX).toBeGreaterThan(initialState.playerX + 60);
    expect(afterCombat.elapsedMs).toBeGreaterThan(500);

    // Asegura que el juego no se congeló tras los disparos/impactos (compensando bonos QR de -500ms)
    await page.waitForTimeout(350);
    const laterState = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    const rawBefore = afterCombat.elapsedMs + (afterCombat.tokensCollected ?? 0) * 500;
    const rawAfter = laterState.elapsedMs + (laterState.tokensCollected ?? 0) * 500;
    expect(rawAfter).toBeGreaterThan(rawBefore + 180);

    // Verifica reinicio rápido con R
    await page.keyboard.press('KeyR');
    await page.waitForTimeout(180);
    const restartedState = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(restartedState.playerX).toBeLessThan(150);

    // Regresa al menú y entra al Nivel 2 (Derechos Reales)
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
    await page.keyboard.press('Digit2');
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.scene === 'LevelScene' &&
        window.__GAME_DEBUG__?.levelId === 'derechos_reales'
    );

    await page.waitForTimeout(250);
    expect(errors).toEqual([]);
  });

  test('disparar e impactar/eliminar un enemigo en Nivel 1 no cuelga ni lanza errores JS', async ({
    page
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.stack || err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await page.goto('/');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.scene === 'LevelScene' &&
        window.__GAME_DEBUG__?.levelId === 'impuestos'
    );

    const start = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    // Camina en suelo firme hacia el primer Inspector (~x=550-640) y dispara repetidamente
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(1150);
    await page.keyboard.up('ArrowRight');

    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('KeyJ');
      await page.waitForTimeout(230);
    }

    const afterKill = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(errors).toEqual([]);
    expect(afterKill.minionCount).toBeLessThan(start.minionCount);

    // Verifica que el juego sigue respondiendo y avanzando tras matar al enemigo
    await page.keyboard.down('ArrowLeft');
    await page.waitForTimeout(300);
    await page.keyboard.up('ArrowLeft');
    const afterMove = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(afterMove.elapsedMs).toBeGreaterThan(afterKill.elapsedMs + 150);
    expect(afterMove.playerX).toBeLessThan(afterKill.playerX - 15);
    expect(errors).toEqual([]);
  });
});
