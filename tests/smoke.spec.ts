import { expect, test } from '@playwright/test';
import type { GameDebugState } from '../src/types/game';

test.describe('Ciudadano Digital — Smoke E2E', () => {
  test('carga menú, inicia Nivel 1 y Nivel 2, responde controles y no tiene errores JS', async ({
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

    // Simula movimiento, salto, dash y disparo
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(450);
    await page.keyboard.press('Space');
    await page.waitForTimeout(150);
    await page.keyboard.press('KeyJ');
    await page.keyboard.press('ShiftLeft');
    await page.waitForTimeout(250);
    await page.keyboard.up('ArrowRight');

    // Verifica que el juego no se congela tras impacto
    await page.waitForTimeout(300); // Espera a que se procesen posibles impactos

    const movedState = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(movedState.playerX).toBeGreaterThan(initialState.playerX + 40);
    expect(movedState.elapsedMs).toBeGreaterThan(200);

    // Verifica reinicio rápido con R
    await page.keyboard.press('KeyR');
    await page.waitForTimeout(150);
    const restartedState = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(restartedState.playerX).toBeLessThan(150);

    // Dispara al enemigo para verificar que no se congela el juego
    await page.keyboard.press('KeyK');
    await page.waitForTimeout(200); // Espera a que el disparo impacte

    // Verifica que el juego no se haya congelado tras el impacto
    await page.waitForTimeout(300); // Espera para asegurar que el juego sigue avanzando
    
    // Dispara nuevamente para verificar múltiples impactos
    await page.keyboard.press('KeyK');
    await page.waitForTimeout(200);
    
    // Verifica que el juego no se haya congelado tras el segundo impacto
    await page.waitForTimeout(300);
    
    // Dispara una tercera vez para verificar manejo de múltiples hitstops consecutivos
    await page.keyboard.press('KeyK');
    await page.waitForTimeout(200);
    
    // Verifica que el juego no se haya congelado tras el tercer impacto
    await page.waitForTimeout(300);
    
    // Dispara nuevamente para verificar múltiples impactos
    await page.keyboard.press('KeyK');
    await page.waitForTimeout(200);
    
    // Verifica que el juego no se haya congelado tras el segundo impacto
    await page.waitForTimeout(300);
    
    // Dispara una tercera vez para verificar manejo de múltiples hitstops consecutivos
    await page.keyboard.press('KeyK');
    await page.waitForTimeout(200);
    
    // Verifica que el juego no se haya congelado tras el tercer impacto
    await page.waitForTimeout(300);
    
    // Verifica que el juego no se haya congelado tras múltiples impactos
    const finalState = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(finalState.elapsedMs).toBeGreaterThan(movedState.elapsedMs + 100); // Asegura progreso
    
    // Test para verificar efecto visual de hitstop en impactos
    await page.keyboard.press('KeyK');
    await page.waitForTimeout(200);
    
    // Verifica que el juego no se haya congelado tras el impacto
    await page.waitForTimeout(300);
    
    const postHitstopState = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(postHitstopState.elapsedMs).toBeGreaterThan(finalState.elapsedMs + 100); // Asegura progreso tras hitstop
    
    // Test adicional: disparar varias veces seguidas para verificar manejo de múltiples hitstops
    await page.keyboard.press('KeyK');
    await page.waitForTimeout(200);
    await page.keyboard.press('KeyK');
    await page.waitForTimeout(200);
    await page.keyboard.press('KeyK');
    await page.waitForTimeout(200);
    
    // Verifica que el juego siga avanzando después de múltiples hitstops
    const afterMultipleHitsState = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(afterMultipleHitsState.elapsedMs).toBeGreaterThan(postHitstopState.elapsedMs + 100); // Asegura progreso tras múltiples hitstops
    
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
});
