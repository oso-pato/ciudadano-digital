import { expect, test, type Page } from '@playwright/test';
import type { GameDebugState } from '../src/types/game';

async function reachBossTwoArena(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  await page.keyboard.press('Digit2');
  await page.waitForFunction(
    () =>
      window.__GAME_DEBUG__?.scene === 'LevelScene' &&
      window.__GAME_DEBUG__?.levelId === 'derechos_reales'
  );

  // La ruta alta tiene suelo a ambos lados de las prensas. Saltar una sola vez
  // por estantería evita el dash bajo la repisa que acababa en el segundo hueco.
  const jumps = [144, 370, 594, 825, 1142, 1410, 1720];
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('KeyJ');
  try {
    for (const x of jumps) {
      await page.waitForFunction(target => (window.__GAME_DEBUG__?.playerX ?? 0) >= target,
        x, { timeout: 5000 });
      await page.keyboard.press('Space');
    }
    await page.keyboard.up('KeyJ');
    await page.waitForTimeout(260);
    await page.keyboard.press('ShiftLeft');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.bossActive, undefined, { timeout: 5000 });
  } finally {
    await page.keyboard.up('KeyJ');
    await page.keyboard.up('ArrowRight');
  }
}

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

    // Asegura que el juego no se congeló tras los disparos/impactos (compensando bonos QR de -500ms).
    // Espera al reloj del juego (no al de pared) para ser estable bajo carga de CPU.
    const rawBefore = afterCombat.elapsedMs + (afterCombat.tokensCollected ?? 0) * 500;
    await page.waitForFunction(
      (baseline) => {
        const state = window.__GAME_DEBUG__;
        const raw = (state?.elapsedMs ?? 0) + (state?.tokensCollected ?? 0) * 500;
        return raw > baseline + 180;
      },
      rawBefore,
      { timeout: 6000 }
    );
    const laterState = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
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
    // Camina en suelo firme hacia el primer Inspector (~x=550-640) y dispara repetidamente.
    // Espera por posición real (no por tiempo de pared) para tolerar carga de CPU.
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.playerX ?? 0) >= 400, {
      timeout: 8000
    });
    await page.keyboard.up('ArrowRight');

    await page.keyboard.down('KeyJ');
    await page.waitForFunction(
      (initial) => (window.__GAME_DEBUG__?.minionCount ?? 99) < initial,
      start.minionCount,
      { timeout: 8000 }
    );
    await page.keyboard.up('KeyJ');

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

  test('la copia recibe el sello y devuelve daño sin disparar de nuevo', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    await reachBossTwoArena(page);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.bossTelegraphActive);
    const before = await page.evaluate(() => window.__GAME_DEBUG__!.bossHp);
    await page.keyboard.press('KeyK');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.copyCounters === 1, undefined, { timeout: 4500 });
    const state = await page.evaluate(() => window.__GAME_DEBUG__!);
    expect(state.bossHp).toBeLessThanOrEqual(before - 2);
    expect(state.copyActive).toBe(false);
    await page.keyboard.press('KeyR');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.copyCounters === 0);
    expect(errors).toEqual([]);
  });

  test('Nivel 2 Boss Sello-Tentáculo telegrafía 0.7s y deja charco de tinta por 3s', async ({
    page
  }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.stack || err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await reachBossTwoArena(page);

    const bossStart = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(bossStart.bossActive, JSON.stringify({ ...bossStart, errors })).toBe(true);
    expect(bossStart.status).toBe('boss');

    // Espera inicio de telegrafiado del Sello-Tentáculo (0.7s)
    await page.waitForFunction(() => window.__GAME_DEBUG__?.bossTelegraphActive === true, {
      timeout: 5000
    });
    const telegraphStart = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(telegraphStart.bossState).toBe('telegraph_slam');
    expect(telegraphStart.bossWarning).toBe('⚠ ¡SELLO INMINENTE!');
    expect(telegraphStart.hudNoticeText).toBe('⚠ ¡SELLO INMINENTE!');

    // Esquiva ligeramente para sobrevivir el impacto mientras el telegrafiado dura ~700ms
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(260);
    await page.keyboard.up('ArrowRight');

    // Verifica que aparece el charco de tinta persistente tras el impacto
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.bossInkPuddles ?? 0) >= 1, {
      timeout: 6000
    });
    const puddleSpawned = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(puddleSpawned.elapsedMs - telegraphStart.elapsedMs).toBeGreaterThanOrEqual(550);

    // El charco debe persistir todavía tras ~1.2s
    await page.waitForTimeout(1200);
    const puddleMid = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(puddleMid.bossInkPuddles).toBeGreaterThanOrEqual(1);

    // El charco debe desaparecer al cumplirse los ~3s
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.bossInkPuddles ?? 0) === 0, {
      timeout: 7000
    });
    const puddleExpired = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    const puddleLifetime = puddleExpired.elapsedMs - puddleSpawned.elapsedMs;
    expect(puddleLifetime).toBeGreaterThanOrEqual(2500);
    expect(puddleLifetime).toBeLessThanOrEqual(3800);
    expect(errors).toEqual([]);
  });

  test('Nivel 2 Boss Fase 2 activa escudo invulnerable hasta destruir el Folio Verde', async ({
    page
  }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.stack || err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await reachBossTwoArena(page);
    const bossReady = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(bossReady.bossActive, JSON.stringify({ ...bossReady, errors })).toBe(true);

    // Esquiva ataques del Boss 2: en telegraph_slam corre ~80px fuera de targetX; en sweep_floor salta
    let dodgedSlam = false;
    await page.keyboard.down('KeyJ');
    const phaseTwoDeadline = Date.now() + 18000;
    while (Date.now() < phaseTwoDeadline) {
      const st = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
      expect(st.status).not.toBe('defeat');
      if (st.bossShielded) break;
      if (st.bossState === 'telegraph_slam' && !dodgedSlam) {
        dodgedSlam = true;
        const moveKey = st.playerX > 1955 ? 'ArrowLeft' : 'ArrowRight';
        await page.keyboard.down(moveKey);
        await page.waitForTimeout(300);
        await page.keyboard.up(moveKey);
        if (moveKey === 'ArrowLeft') {
          await page.keyboard.down('ArrowRight');
          await page.waitForTimeout(45);
          await page.keyboard.up('ArrowRight');
        }
      } else if (st.bossState !== 'telegraph_slam' && st.bossState !== 'slamming') {
        dodgedSlam = false;
      }
      if (st.bossState === 'sweep_floor' && st.playerY >= 460) {
        await page.keyboard.press('Space');
      }
      await page.waitForTimeout(100);
    }
    await page.keyboard.up('KeyJ');

    const shieldedState = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(shieldedState.bossShielded).toBe(true);
    expect(shieldedState.bossFolioActive).toBe(true);
    expect(shieldedState.bossFolioHp).toBeGreaterThanOrEqual(1);
    expect(shieldedState.bossFolioHp).toBeLessThanOrEqual(3);
    expect(shieldedState.bossHp).toBeLessThan(13);
    expect(shieldedState.bossWarning).toBe('⚠ DESTRUYE EL FOLIO VERDE');
    expect(shieldedState.hudNoticeText).toBe('⚠ DESTRUYE EL FOLIO VERDE');

    // Asegura estar en suelo firme (y>=460, debajo del Folio Verde en y=352) antes de disparar al Boss
    const groundDeadline = Date.now() + 3000;
    while (Date.now() < groundDeadline) {
      const gState = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
      if (gState.playerY >= 460) break;
      await page.keyboard.down('ArrowLeft');
      await page.waitForTimeout(120);
      await page.keyboard.up('ArrowLeft');
    }
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(45);
    await page.keyboard.up('ArrowRight');

    // Dispara directo al Boss desde el suelo mientras el escudo está activo: su HP no debe bajar
    const preBlockedState = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    const hpWhileShielded = preBlockedState.bossHp;
    await page.keyboard.down('KeyJ');
    await page.waitForTimeout(420);
    await page.keyboard.up('KeyJ');
    await page.waitForTimeout(600);
    const afterBlockedShots = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(afterBlockedShots.bossShielded).toBe(true);
    expect(afterBlockedShots.bossHp).toBe(hpWhileShielded);

    // Salta con cielo despejado a la izquierda de la plataforma (x<=1975) esquivando slams hasta romper el Folio Verde
    let dodgedBreakSlam = false;
    await page.keyboard.down('KeyJ');
    const breakDeadline = Date.now() + 18000;
    while (Date.now() < breakDeadline) {
      const st = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
      expect(st.status).not.toBe('defeat');
      if (!st.bossShielded) break;
      if (st.bossState === 'telegraph_slam' && !dodgedBreakSlam) {
        dodgedBreakSlam = true;
        const moveKey = st.playerX > 1950 ? 'ArrowLeft' : 'ArrowRight';
        await page.keyboard.down(moveKey);
        await page.waitForTimeout(280);
        await page.keyboard.up(moveKey);
        if (moveKey === 'ArrowLeft') {
          await page.keyboard.down('ArrowRight');
          await page.waitForTimeout(45);
          await page.keyboard.up('ArrowRight');
        }
      } else if (st.bossState !== 'telegraph_slam' && st.bossState !== 'slamming') {
        dodgedBreakSlam = false;
      }
      if (st.playerX > 1975) {
        await page.keyboard.down('ArrowLeft');
        await page.waitForTimeout(140);
        await page.keyboard.up('ArrowLeft');
        await page.keyboard.down('ArrowRight');
        await page.waitForTimeout(40);
        await page.keyboard.up('ArrowRight');
      }
      if (st.playerY >= 460) {
        await page.keyboard.press('Space');
      }
      await page.waitForTimeout(130);
    }
    await page.keyboard.up('KeyJ');

    const afterBreak = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(afterBreak.bossShielded).toBe(false);
    expect(afterBreak.bossFolioActive).toBe(false);
    expect(afterBreak.bossFolioHp).toBe(0);

    // Tras romper el escudo, asegura orientación a la derecha en suelo y confirma que el Boss vuelve a recibir daño
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(60);
    await page.keyboard.up('ArrowRight');
    await page.keyboard.down('KeyJ');
    const damageDeadline = Date.now() + 5000;
    while (Date.now() < damageDeadline) {
      const st = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
      if (st.bossHp < hpWhileShielded || st.status === 'victory') break;
      if (st.bossState === 'sweep_floor') await page.keyboard.press('Space');
      await page.waitForTimeout(140);
    }
    await page.keyboard.up('KeyJ');
    const afterVulnerable = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(afterVulnerable.bossHp).toBeLessThan(hpWhileShielded);

    await page.keyboard.press('KeyR');
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.levelId === 'derechos_reales' &&
        window.__GAME_DEBUG__?.playerX === 90 &&
        window.__GAME_DEBUG__?.bossWarning === '',
      undefined,
      { timeout: 5000 }
    );
    const restarted = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(restarted.bossShielded).toBe(false);
    expect(restarted.bossTelegraphActive).toBe(false);
    expect(restarted.bossInkPuddles).toBe(0);
    expect(errors).toEqual([]);
  });

  test('Nivel 2 Tramoyista bloquea disparos frontales y cae tras atravesarlo con Dash', async ({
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

    const initial = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(initial.tramoyistaCount).toBe(2);
    expect(initial.frontShieldBlocks).toBe(0);

    // Acércate un poco y dispara de frente al primer Tramoyista (x~370): el escudo debe bloquear
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(350);
    await page.keyboard.up('ArrowRight');

    await page.keyboard.down('KeyJ');
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.frontShieldBlocks ?? 0) >= 2, {
      timeout: 4000
    });
    await page.keyboard.up('KeyJ');

    const afterFrontal = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(afterFrontal.frontShieldBlocks).toBeGreaterThanOrEqual(2);
    expect(afterFrontal.tramoyistaCount).toBe(2);

    // Avanza y atraviesa al Tramoyista con Dash (ShiftLeft), luego gira a la izquierda y dispárale
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.playerX ?? 0) >= 210, undefined, {
      timeout: 5000
    });
    await page.keyboard.press('ShiftLeft');
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.playerX ?? 0) >= 355, undefined, {
      timeout: 4000
    });
    await page.keyboard.up('ArrowRight');

    await page.keyboard.down('ArrowLeft');
    await page.waitForTimeout(120);
    await page.keyboard.up('ArrowLeft');

    await page.keyboard.down('KeyJ');
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.tramoyistaCount ?? 99) < 2, undefined, {
      timeout: 6000
    });
    await page.keyboard.up('KeyJ');

    const afterFlank = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(afterFlank.tramoyistaCount).toBe(1);
    expect(errors).toEqual([]);
  });
});
