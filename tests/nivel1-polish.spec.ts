import { expect, test, type Page } from '@playwright/test';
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

  async function reachGargoyle(page: Page, mobile = false): Promise<string[]> {
    const errors: string[] = [];
    const assets = new Set(['gargola.webp', 'ciudadano-prision.webp', 'prision.webp']);
    page.on('response', response => {
      if (response.ok()) assets.delete(response.url().split('/').pop() ?? '');
    });
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.stack || err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await page.goto(mobile ? '/?mobile=1' : '/');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
    expect([...assets]).toEqual([]);

    await page.keyboard.press('Digit1');
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.scene === 'LevelScene' &&
        window.__GAME_DEBUG__?.levelId === 'impuestos'
    );
    const initialState = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(initialState.bossRoarCount).toBe(0);
    expect(initialState.bossRoarActive).toBe(false);
    expect(initialState.bossRoarPhase).toBe('none');

    // Avanza hacia la arena del Boss 1
    await page.keyboard.down('ArrowRight');
    await page.keyboard.down('KeyJ');
    const reachDeadline = Date.now() + 18000;
    let sawIntroRoar = false;
    while (Date.now() < reachDeadline) {
      const st = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
      if (st.bossActive) {
        sawIntroRoar = (st.bossRoarCount ?? 0) >= 1;
        break;
      }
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
    expect(sawIntroRoar).toBe(true);
    return errors;
  }

  test('cierra la reja, mira, inspira y ruge antes del combate y de la segunda fase', async ({ page }) => {
    const errors = await reachGargoyle(page);
    const atGate = await page.evaluate(() => window.__GAME_DEBUG__!);
    expect(atGate.bossIntroActive).toBe(true);
    expect(atGate.bossRoarPhase).toBe('gate');
    expect(atGate.bossGateClosed).toBe(false);
    expect(atGate.bossIntroFrame).toBe(0);

    // J sigue pulsada. La presentación tampoco debe consumir el tiempo de medalla.
    const sequence = await page.evaluate(() => new Promise<GameDebugState[]>(resolve => {
      const frames: GameDebugState[] = [];
      const poll = () => {
        const state = window.__GAME_DEBUG__!;
        if (!state.bossIntroActive) return resolve(frames);
        if (state.bossIntroFrame !== frames.at(-1)?.bossIntroFrame) frames.push(state);
        requestAnimationFrame(poll);
      };
      poll();
    }));
    expect(sequence.map(s => s.bossIntroFrame)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(sequence.map(s => s.bossRoarPhase)).toEqual([
      'gate', 'stare', 'stare', 'inhale', 'inhale', 'roar', 'roar', 'roar', 'recover'
    ]);
    for (const frame of sequence) {
      expect(frame.elapsedMs).toBe(atGate.elapsedMs);
      expect(frame.playerX).toBe(atGate.playerX);
      expect(frame.playerY).toBe(atGate.playerY);
      expect(frame.playerHp).toBe(atGate.playerHp);
      expect(frame.bossHp).toBe(LEVELS.impuestos.boss.maxHp);
      if (frame.bossIntroFrame) expect(frame.bossGateClosed).toBe(true);
      if (frame.bossRoarPhase === 'roar') expect(frame.bossWarning).toContain('RUGE');
    }

    // Solo salta si no aterrizó ya sobre la plataforma izquierda de la arena al activar el boss
    const onArena = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(onArena.bossRoarPhase).toBe('none');
    expect(onArena.bossGateClosed).toBe(true);
    if (onArena.playerY > 400) {
      await page.keyboard.down('ArrowRight');
      await page.keyboard.press('Space');
      await page.waitForTimeout(360);
      await page.keyboard.up('ArrowRight');
    }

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
    const phaseTwoState = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(phaseTwoState.bossRoarCount).toBeGreaterThanOrEqual(2);
    expect(phaseTwoState.bossIntroActive).toBe(false);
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
    const resetState = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(resetState.bossRoarCount).toBe(0);
    expect(resetState.bossRoarActive).toBe(false);
    expect(resetState.bossRoarPhase).toBe('none');
    expect(errors).toEqual([]);
  });

  test('reinicia durante el rugido y recupera física, reloj y controles móviles', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    const errors = await reachGargoyle(page, true);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.bossIntroFrame === 6);
    expect((await page.evaluate(() => window.__GAME_DEBUG__!)).mobileControlsVisible).toBe(false);
    await page.keyboard.up('KeyJ');
    await page.keyboard.press('KeyR');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.status === 'playing' && window.__GAME_DEBUG__.playerX < 160);
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(() => window.__GAME_DEBUG__!.playerX > 180);
    await page.keyboard.up('ArrowRight');
    const state = await page.evaluate(() => window.__GAME_DEBUG__!);
    expect(state.mobileControlsVisible).toBe(true);
    expect(state.bossIntroActive).toBe(false);
    expect(state.bossIntroFrame).toBeUndefined();
    expect(state.bossGateClosed).toBe(false);
    expect(state.bossRoarCount).toBe(0);
    expect(state.elapsedMs).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });
});
