import { expect, test, type Page } from '@playwright/test';
import type { GameDebugState, TrafficLightState } from '../src/types/game';

const LIGHT_XS = [420, 1260, 1620];

async function readState(page: Page): Promise<GameDebugState> {
  return page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
}

async function enterLevelThree(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  await page.keyboard.press('Digit3');
  await page.waitForFunction(
    () =>
      window.__GAME_DEBUG__?.scene === 'LevelScene' &&
      window.__GAME_DEBUG__?.levelId === 'transito'
  );
}

/** Espera a que el semáforo más cercano arranque un ciclo verde recién iniciado. */
async function waitForFreshGreen(page: Page): Promise<void> {
  let previous: TrafficLightState | undefined = (await readState(page)).trafficLightState;
  const deadline = Date.now() + 14000;
  while (Date.now() < deadline) {
    const st = await readState(page);
    if (previous !== undefined && previous !== 'green' && st.trafficLightState === 'green') return;
    previous = st.trafficLightState;
    await page.waitForTimeout(55);
  }
  throw new Error('No se observó un ciclo verde nuevo en el semáforo');
}

/** Camina respetando los semáforos (espera el verde antes de cruzar) y dispara. */
async function advanceToRadarBoss(page: Page): Promise<void> {
  await page.keyboard.down('KeyJ');
  let moving = false;
  const deadline = Date.now() + 42000;

  while (Date.now() < deadline) {
    const st = await readState(page);
    if (st.bossActive) break;
    if (st.status === 'defeat') {
      if (moving) {
        await page.keyboard.up('ArrowRight');
        moving = false;
      }
      await page.keyboard.press('KeyR');
      await page.waitForTimeout(260);
      continue;
    }

    const x = st.playerX;
    if (st.playerY > 500) {
      // Cayó al fondo de un foso de obras: reinicia en lugar de quedarse atascado.
      if (moving) {
        await page.keyboard.up('ArrowRight');
        moving = false;
      }
      await page.keyboard.press('KeyR');
      await page.waitForTimeout(260);
      continue;
    }

    if ((x >= 810 && x <= 895) || (x >= 1700 && x <= 1805)) {
      await page.keyboard.press('Space');
    }

    const overGap = (x > 890 && x < 1000) || (x > 1795 && x < 1905);
    const nearLight = LIGHT_XS.some((lx) => x >= lx - 200 && x <= lx + 110);
    const mustStop = !overGap && nearLight && st.trafficLightState !== 'green';

    if (mustStop) {
      if (moving) {
        await page.keyboard.up('ArrowRight');
        moving = false;
      }
      await page.waitForTimeout(80);
      continue;
    }

    if (!moving) {
      await page.keyboard.down('ArrowRight');
      moving = true;
    }
    await page.waitForTimeout(70);
  }

  if (moving) await page.keyboard.up('ArrowRight');
  await page.keyboard.up('KeyJ');
}

test.describe('Ciudadano Digital — Nivel 3: Tránsito y Licencias', () => {
  test('se accede con [3], el semáforo cicla y sólo multa al moverse en luz roja', async ({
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

    await enterLevelThree(page);

    const initial = await readState(page);
    expect(initial.trafficLightViolations).toBe(0);
    expect(initial.trafficLightState).toBeTruthy();
    expect(initial.minionCount).toBeGreaterThanOrEqual(3);
    expect(initial.playerHp).toBe(5);

    // Observa el ciclo completo y valida el orden determinista green -> yellow -> red.
    const sequence: TrafficLightState[] = [];
    const cycleDeadline = Date.now() + 14000;
    while (Date.now() < cycleDeadline && sequence.length < 4) {
      const st = await readState(page);
      const state = st.trafficLightState;
      expect(state).toBeTruthy();
      if (state && sequence[sequence.length - 1] !== state) sequence.push(state);
      if (sequence.length >= 4) break;
      await page.waitForTimeout(50);
    }
    expect(sequence.length).toBeGreaterThanOrEqual(4);
    const allowed: Record<TrafficLightState, TrafficLightState> = {
      green: 'yellow',
      yellow: 'red',
      red: 'green'
    };
    for (let i = 1; i < sequence.length; i++) {
      expect(allowed[sequence[i - 1]]).toBe(sequence[i]);
    }

    // Cruza hacia la zona del primer semáforo aprovechando un verde recién iniciado.
    await waitForFreshGreen(page);
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.playerX ?? 0) >= 390, {
      timeout: 6000
    });
    await page.keyboard.up('ArrowRight');
    await page.waitForTimeout(180);

    const insideZone = await readState(page);
    expect(insideZone.playerX).toBeGreaterThanOrEqual(310);
    expect(insideZone.playerX).toBeLessThanOrEqual(530);
    const violationsBeforeRed = insideZone.trafficLightViolations ?? 0;
    const hpBeforeRed = insideZone.playerHp;

    // Quedarse quieto durante el rojo NO debe castigar.
    await page.waitForFunction(() => window.__GAME_DEBUG__?.trafficLightState === 'red', {
      timeout: 8000
    });
    await page.waitForTimeout(420);
    const standingOnRed = await readState(page);
    expect(standingOnRed.trafficLightState).toBe('red');
    expect(standingOnRed.trafficLightViolations).toBe(violationsBeforeRed);
    expect(standingOnRed.playerHp).toBe(hpBeforeRed);

    // Moverse en rojo sí castiga: sube trafficLightViolations y baja el HP.
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(
      (baseline) => (window.__GAME_DEBUG__?.trafficLightViolations ?? 0) > baseline,
      violationsBeforeRed,
      { timeout: 4000 }
    );
    await page.keyboard.up('ArrowRight');

    const fined = await readState(page);
    expect(fined.trafficLightViolations).toBeGreaterThan(violationsBeforeRed);
    expect(fined.playerHp).toBeLessThan(hpBeforeRed);
    expect(errors).toEqual([]);
  });

  test('llega al Boss Radar Blindado, lo daña y reinicia con [R] sin errores JS', async ({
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

    await enterLevelThree(page);
    await advanceToRadarBoss(page);

    const bossReady = await readState(page);
    expect(bossReady.status, JSON.stringify(bossReady)).toBe('boss');
    expect(bossReady.bossActive).toBe(true);
    expect(bossReady.bossHp).toBeGreaterThan(0);

    // Primer ataque del Radar: fotomulta con el cono de degradado.
    await page.waitForFunction(
      () => window.__GAME_DEBUG__?.bossState === 'flash_telegraph',
      undefined,
      { timeout: 8000 }
    );
    // El estado cambia en el frame en que el boss empieza el atormentado; el
    // cono se pinta en el frame siguiente, así que se espera a que sea visible.
    await page.waitForFunction(
      () => window.__GAME_DEBUG__?.bossFlashConeVisible === true,
      undefined,
      { timeout: 2000 }
    );
    const telegraph = await readState(page);
    expect(telegraph.bossFlashConeVisible).toBe(true);
    expect(telegraph.bossFlashAlpha ?? 0).toBeGreaterThan(0);

    await page.waitForFunction(
      () => window.__GAME_DEBUG__?.bossState === 'flashing',
      undefined,
      { timeout: 4000 }
    );
    await page.waitForFunction(
      () => (window.__GAME_DEBUG__?.bossFlashAlpha ?? 0) > 0.5,
      undefined,
      { timeout: 2000 }
    );
    const flashing = await readState(page);
    expect(flashing.bossFlashConeVisible).toBe(true);
    expect(flashing.bossFlashAlpha ?? 0).toBeGreaterThan(0.5);

    // Al cerrar el flash el cono vuelve a ocultarse (limpieza visual por estado).
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.bossState === 'idle' &&
        window.__GAME_DEBUG__?.bossFlashConeVisible === false,
      undefined,
      { timeout: 4000 }
    );
    const idle = await readState(page);
    expect(idle.bossFlashConeVisible).toBe(false);
    expect(idle.bossFlashAlpha ?? 0).toBe(0);

    // Disparar de frente desde la entrada de la arena debe dañar al boss.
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

    // Reinicio rápido con [R]: nivel limpio, sin violaciones acumuladas.
    await page.keyboard.press('KeyR');
    await page.waitForFunction(
      () => {
        const st = window.__GAME_DEBUG__;
        return (
          st?.scene === 'LevelScene' &&
          st?.levelId === 'transito' &&
          st?.bossActive === false &&
          (st?.playerX ?? 999) < 160
        );
      },
      undefined,
      { timeout: 6000 }
    );

    const restarted = await readState(page);
    expect(restarted.trafficLightViolations).toBe(0);
    expect(restarted.trafficLightState).toBeTruthy();
    expect(restarted.bossFlashConeVisible).toBe(false);
    expect(restarted.bossFlashAlpha ?? 0).toBe(0);
    expect(restarted.elapsedMs).toBeLessThan(2500);
    expect(errors).toEqual([]);
  });

  test('el HUD avisa del ataque telegrafiado del Radar y se limpia al reiniciar', async ({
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

    await enterLevelThree(page);
    await advanceToRadarBoss(page);

    // Aviso durante el telegrafiado del cono.
    await page.waitForFunction(
      () => window.__GAME_DEBUG__?.bossState === 'flash_telegraph',
      undefined,
      { timeout: 8000 }
    );
    await page.waitForFunction(
      () => window.__GAME_DEBUG__?.bossFlashConeVisible === true,
      undefined,
      { timeout: 2000 }
    );
    const telegraph = await readState(page);
    expect(telegraph.bossWarning).toBe('⚠ FOTOMULTA: PREPARATE');
    expect(telegraph.hudNoticeText).toContain('FOTOMULTA');

    // Durante el flash activo el aviso se refuerza.
    await page.waitForFunction(
      () => window.__GAME_DEBUG__?.bossState === 'flashing',
      undefined,
      { timeout: 4000 }
    );
    await page.waitForFunction(
      () => (window.__GAME_DEBUG__?.bossFlashAlpha ?? 0) > 0.5,
      undefined,
      { timeout: 2000 }
    );
    const flashing = await readState(page);
    expect(flashing.bossWarning).toBe('⚠ FOTOMULTA: ¡YA!');
    expect(flashing.hudNoticeText).toContain('FOTOMULTA');

    // Al cerrar el flash el aviso desaparece.
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.bossState === 'idle' &&
        window.__GAME_DEBUG__?.bossFlashConeVisible === false,
      undefined,
      { timeout: 4000 }
    );
    const idle = await readState(page);
    expect(idle.bossWarning).toBe('');
    expect(idle.hudNoticeText ?? '').not.toContain('FOTOMULTA');

    // Reinicio limpio: sin aviso y sin errores JS.
    await page.keyboard.press('KeyR');
    await page.waitForFunction(
      () => {
        const st = window.__GAME_DEBUG__;
        return (
          st?.scene === 'LevelScene' &&
          st?.levelId === 'transito' &&
          st?.bossActive === false &&
          (st?.playerX ?? 999) < 160
        );
      },
      undefined,
      { timeout: 6000 }
    );
    await page.waitForFunction(
      () => window.__GAME_DEBUG__?.hudNoticeText === '',
      undefined,
      { timeout: 3000 }
    );
    const restarted = await readState(page);
    expect(restarted.bossWarning).toBe('');
    expect(restarted.hudNoticeText).toBe('');
    expect(errors).toEqual([]);
  });

  test('Nivel 3 — guía de semáforo: se completa al detenerse en luz roja y reinicia con R', async ({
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

    await enterLevelThree(page);
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.tutorialGuideVisible === true &&
        (window.__GAME_DEBUG__?.tutorialSteps?.length ?? 0) === 1,
      undefined,
      { timeout: 5000 }
    );

    let st = await readState(page);
    expect(st.tutorialSteps?.map((s) => s.id)).toEqual(['red_light']);
    expect(st.tutorialSteps?.[0]?.done).toBe(false);

    // Se detiene antes de la zona, espera rojo y entra para completar el paso.
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(
      () => {
        const st = window.__GAME_DEBUG__;
        return st?.playerX !== undefined && st.playerX >= 280 && st.playerX <= 320;
      },
      undefined,
      { timeout: 8000 }
    );
    await page.keyboard.up('ArrowRight');
    await page.waitForFunction(
      () => window.__GAME_DEBUG__?.trafficLightState === 'red',
      undefined,
      { timeout: 10000 }
    );
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(
      () => {
        const st = window.__GAME_DEBUG__;
        return st?.playerX !== undefined && st.playerX >= 390 && st.playerX <= 470;
      },
      undefined,
      { timeout: 5000 }
    );
    await page.keyboard.up('ArrowRight');
    await page.waitForFunction(
      () => window.__GAME_DEBUG__?.tutorialSteps?.some((s) => s.id === 'red_light' && s.done) === true,
      undefined,
      { timeout: 5000 }
    );

    await page.keyboard.press('KeyR');
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.tutorialGuideVisible === true &&
        window.__GAME_DEBUG__?.tutorialSteps?.[0]?.done === false,
      undefined,
      { timeout: 5000 }
    );
    st = await readState(page);
    expect(st.tutorialGuideVisible).toBe(true);
    expect(st.tutorialSteps?.[0]?.done).toBe(false);
    expect(errors).toEqual([]);
  });
});
