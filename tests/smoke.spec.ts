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

  test('Nivel 2 Boss Sello-Tentáculo telegrafía 0.7s y deja charco de tinta por 3s', async ({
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
    await page.keyboard.press('Digit2');
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.scene === 'LevelScene' &&
        window.__GAME_DEBUG__?.levelId === 'derechos_reales'
    );

    // Conduce al jugador hasta la arena del Boss 2 (x >= 1940) saltando huecos y obstáculos
    await page.keyboard.down('ArrowRight');
    const deadline = Date.now() + 18000;
    while (Date.now() < deadline) {
      const st = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
      if (st.bossActive) break;
      if (st.status === 'defeat') {
        await page.keyboard.press('KeyR');
        await page.waitForTimeout(150);
        continue;
      }
      const x = st.playerX;
      if ((x >= 700 && x <= 820) || (x >= 1590 && x <= 1720)) {
        await page.keyboard.press('Space');
        await page.keyboard.press('ShiftLeft');
      } else if ((x >= 440 && x <= 560) || (x >= 1000 && x <= 1220) || (x >= 1470 && x <= 1560)) {
        await page.keyboard.press('Space');
      }
      await page.waitForTimeout(80);
    }
    await page.keyboard.up('ArrowRight');

    const bossStart = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(bossStart.bossActive).toBe(true);
    expect(bossStart.status).toBe('boss');

    // Espera inicio de telegrafiado del Sello-Tentáculo (0.7s)
    await page.waitForFunction(() => window.__GAME_DEBUG__?.bossTelegraphActive === true, {
      timeout: 5000
    });
    const telegraphStart = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(telegraphStart.bossState).toBe('telegraph_slam');

    // Esquiva ligeramente para sobrevivir el impacto mientras el telegrafiado dura ~700ms
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(260);
    await page.keyboard.up('ArrowRight');

    // Verifica que aparece el charco de tinta persistente tras el impacto
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.bossInkPuddles ?? 0) >= 1, {
      timeout: 3000
    });
    const puddleSpawned = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(puddleSpawned.elapsedMs - telegraphStart.elapsedMs).toBeGreaterThanOrEqual(550);

    // El charco debe persistir todavía tras ~1.2s
    await page.waitForTimeout(1200);
    const puddleMid = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(puddleMid.bossInkPuddles).toBeGreaterThanOrEqual(1);

    // El charco debe desaparecer al cumplirse los ~3s
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.bossInkPuddles ?? 0) === 0, {
      timeout: 3000
    });
    const puddleExpired = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    const puddleLifetime = puddleExpired.elapsedMs - puddleSpawned.elapsedMs;
    expect(puddleLifetime).toBeGreaterThanOrEqual(2500);
    expect(puddleLifetime).toBeLessThanOrEqual(3800);
    expect(errors).toEqual([]);
  });
});
