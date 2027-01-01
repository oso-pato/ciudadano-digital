import { expect, test, type Page } from '@playwright/test';
import { MinibusRun } from '../src/entities/MinibusRun';
import { signalPhase } from '../src/entities/MinibusTraffic';
import { MINIBUS_CONFIG, MINIBUS_LEVEL } from '../src/data/levelDefs/minibus';
import type { GameDebugState } from '../src/types/game';

async function readState(page: Page): Promise<GameDebugState> {
  return page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
}

async function enterMinibus(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  await page.keyboard.press('Digit5');
  await page.waitForFunction(
    () =>
      window.__GAME_DEBUG__?.scene === 'MinibusScene' &&
      window.__GAME_DEBUG__?.levelId === 'minibus'
  );
}

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.stack || err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`console.error: ${msg.text()}`);
    }
  });
  return errors;
}

interface RowGoal {
  y: number;
  kind: 'signal' | 'cone' | 'reten' | 'express';
  safeLane: number;
  bribe?: boolean;
}

const ROW_GOALS: RowGoal[] = [
  ...MINIBUS_CONFIG.tokens.filter(t => t.express && t.y < 1060).map<RowGoal>(t => ({
    y: t.y, kind: 'express', safeLane: t.lane
  })),
  ...MINIBUS_CONFIG.signals.map<RowGoal>((signal) => ({
    y: signal.y,
    kind: 'signal',
    safeLane: signal.lanes.indexOf('green')
  })),
  ...MINIBUS_CONFIG.cones.map<RowGoal>((cone) => ({
    y: cone.y,
    kind: 'cone',
    safeLane: cone.lane === 0 ? 2 : 0
  })),
  ...MINIBUS_CONFIG.retenes.map<RowGoal>((reten, index) => ({
    y: reten.y,
    kind: 'reten',
    safeLane: index === 0 ? reten.lane : reten.secondLane === undefined ? 0 : 2,
    bribe: index === 0
  }))
].sort((a, b) => b.y - a.y);

test.describe('Ciudadano Digital — Nivel 5: Tránsito Vertical (Minibús)', () => {
  test('se accede con [5], cambia de carril, activa TURBO/BOCINA y reinicia con [R]', async ({
    page
  }) => {
    test.setTimeout(30_000);
    const errors = trackErrors(page);
    await enterMinibus(page);

    const initial = await readState(page);
    expect(initial.hudStatusNotice).toBe('PRÓXIMO: SEMÁFORO • CARRIL 2');
    expect(initial.minibusSector).toBe('Avenida Fiscal');
    expect(['minibus', 'minibus_roll']).toContain(initial.minibusSprite);
    expect(initial.scene).toBe('MinibusScene');
    expect(initial.levelId).toBe('minibus');
    expect(initial.status).toBe('playing');
    expect(initial.playerHp).toBe(5);
    expect(initial.minibusLane).toBe(2);
    expect(initial.minibusLanes).toBe(3);
    expect(initial.minibusTickets).toBe(0);
    expect(initial.minibusBribes).toBe(0);
    expect(initial.minibusConesHit).toBe(0);
    expect(initial.minibusTurboActive).toBe(false);
    expect(initial.minibusSpeed).toBe(MINIBUS_CONFIG.cruiseSpeed);

    // Carril izquierdo con flecha y vuelta con A/D.
    await page.keyboard.press('ArrowLeft');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 1);
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.playerX ?? 999) < 400);
    await page.keyboard.press('KeyD');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 2);
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 3);
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.playerX ?? 0) > 600);
    await page.keyboard.press('ArrowLeft');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 2);

    // TURBO/BOCINA: acelera por encima de la velocidad de crucero y entra en cooldown.
    await page.keyboard.press('Space');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusTurboActive === true, {
      timeout: 1500
    });
    const boosting = await readState(page);
    expect(boosting.minibusSprite).toBe('minibus_turbo');
    expect(boosting.minibusSpeed ?? 0).toBeGreaterThan(MINIBUS_CONFIG.cruiseSpeed);
    expect(boosting.minibusTurboReady).toBe(false);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusTurboActive === false, {
      timeout: 2500
    });

    // Reinicio rápido con [R]: estado limpio y sin listeners duplicados.
    await page.keyboard.press('KeyR');
    await page.waitForFunction(
      () => {
        const st = window.__GAME_DEBUG__;
        return (
          st?.scene === 'MinibusScene' &&
          st?.levelId === 'minibus' &&
          st?.minibusLane === 2 &&
          st?.playerHp === 5 &&
          st?.minibusTickets === 0 &&
          (st?.playerY ?? 0) > 3300 &&
          (st?.elapsedMs ?? 99999) < 1500 &&
          st?.minibusTurboActive === false
        );
      },
      undefined,
      { timeout: 5000 }
    );
    const restarted = await readState(page);
    expect(['minibus', 'minibus_roll']).toContain(restarted.minibusSprite);
    expect(restarted.minibusGreenStreak).toBe(0);
    expect(restarted.minibusBribes).toBe(0);
    expect(restarted.minibusConesHit).toBe(0);
    expect(restarted.minibusSignalsPassed).toBe(0);
    expect(restarted.minibusTurboReady).toBe(true);
    expect(errors).toEqual([]);
  });

  test('cruzar en luz roja genera multa y daño; [R] limpia contadores', async ({ page }) => {
    test.setTimeout(30_000);
    const errors = trackErrors(page);
    await enterMinibus(page);

    // Primer semáforo: carril 0 (izquierdo) está en rojo.
    await page.keyboard.press('ArrowLeft');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 1);
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.minibusTickets ?? 0) >= 1, {
      timeout: 9000
    });

    const fined = await readState(page);
    expect(fined.minibusSprite).toBe('minibus_hit');
    expect(fined.status).toBe('playing');
    expect(fined.minibusTickets).toBeGreaterThanOrEqual(1);
    expect(fined.playerHp).toBeLessThanOrEqual(4);
    expect(fined.playerHp).toBeGreaterThan(0);

    await page.keyboard.press('KeyR');
    await page.waitForFunction(
      () => {
        const st = window.__GAME_DEBUG__;
        return (
          st?.scene === 'MinibusScene' &&
          st?.minibusTickets === 0 &&
          st?.playerHp === 5 &&
          st?.minibusLane === 2 &&
          (st?.playerY ?? 0) > 3300
        );
      },
      undefined,
      { timeout: 5000 }
    );
    expect(errors).toEqual([]);
  });

  test('completa el viaje esquivando semáforos/desvíos y pagando coima con BOCINA sin errores JS', async ({
    page
  }) => {
    test.setTimeout(120_000);
    const epoch = new Date(2026, 0, 1);
    await page.clock.install({ time: epoch });
    const errors = trackErrors(page);
    await enterMinibus(page);

    await page.clock.pauseAt(new Date(epoch.getTime() + 60_000));
    const sectors = new Set<string>();
    const warnings = new Set<string>();
    const routes = new Set<string>();
    let paid = false;
    let siren = false;
    let finished = false;
    for (let step = 0; step < 1600; step++) {
      const st = await readState(page);
      for (const car of st.minibusTraffic ?? []) {
        if (car.warning && car.route) routes.add(car.route);
      }
      if (st.minibusCheckpointResult === 'paid') paid = true;
      if (st.minibusSiren) siren = true;
      if (st.minibusSector) sectors.add(st.minibusSector);
      if (st.hudStatusNotice) warnings.add(st.hudStatusNotice.split(' • ')[0]);
      if (st.status === 'victory') {
        finished = true;
        break;
      }
      if (st.status === 'defeat' || st.scene !== 'MinibusScene') break;

      if (st.minibusDuelPhase === 'dodge') {
        await page.keyboard.press(st.minibusDodgeSide === -1 ? 'ArrowLeft' : 'ArrowRight');
        await page.clock.runFor(32);
        expect((await readState(page)).minibusDuelPhase).toBe('counter');
        await page.keyboard.press('Space');
        await page.clock.runFor(32);
        expect((await readState(page)).minibusDuelPhase).toBe('hit');
        continue;
      }
      if (st.minibusDuelPhase !== 'road' && st.minibusDuelPhase !== 'done') {
        await page.clock.runFor(25);
        continue;
      }
      const py = st.playerY;
      const currentLane = (st.minibusLane ?? 2) - 1;
      const upcoming = ROW_GOALS.filter((row) => row.y <= py + 30);
      const row = upcoming.length > 0
        ? upcoming.reduce((bestRow, candidate) => (candidate.y > bestRow.y ? candidate : bestRow))
        : null;
      const desiredLane = row ? row.safeLane : 1;

      if (desiredLane !== currentLane) {
        await page.keyboard.press(desiredLane < currentLane ? 'ArrowLeft' : 'ArrowRight');
        await page.clock.runFor(35);
        continue;
      }
      if (
        row &&
        row.kind === 'reten' &&
        row.bribe &&
        (st.minibusBribes ?? 0) === 0 &&
        py <= row.y + 145
      ) {
        await page.keyboard.press('Space');
        await page.clock.runFor(45);
        continue;
      }
      await page.clock.runFor(25);
    }

    const finalState = await readState(page);
    expect(finalState.status, JSON.stringify(finalState)).toBe('victory');
    expect(await page.evaluate(() => window.__STATS__!.load().runs)).toMatchObject([{
      outcome: 'victory', levelId: 'minibus', maxProgressPct: 100, tokens: finalState.tokensCollected,
      elapsedMs: finalState.elapsedMs, deaths: 0
    }]);
    expect(finished).toBe(true);
    expect([...sectors]).toEqual(['Avenida Fiscal', 'Zona de Obras', 'Hora Pico']);
    expect([...warnings]).toEqual([
      'PRÓXIMO: SEMÁFORO', 'PRÓXIMO: TRANCA', 'PRÓXIMO: RETÉN', 'PRÓXIMO: OBRA', 'RETÉN DOBLE'
    ]);
    expect(finalState.minibusDuelHits).toBe(2);
    expect(finalState.minibusDuelMisses).toBe(0);
    expect(finalState.minibusDuelPhase).toBe('done');
    expect(finalState.minibusBarriersHit).toBe(0);
    expect(siren).toBe(true);
    expect(paid).toBe(true);
    expect(finalState.minibusSiren).toBe(false);
    expect(finalState.minibusExpress).toBe(1);
    expect(finalState.minibusGreenStreak).toBe(6);
    expect(finalState.minibusDrinks).toBe(0);
    expect([...routes]).toEqual(['21', '42']);
    expect(finalState.minibusVehiclesDodged).toBe(MINIBUS_CONFIG.vehicles.length);
    expect(finalState.minibusVehicleHits).toBe(0);
    expect(finalState.playerHp).toBe(5);
    expect(finalState.minibusTickets).toBe(0);
    expect(finalState.minibusBribes).toBe(1);
    expect(finalState.minibusConesHit).toBe(0);
    expect(finalState.minibusSignalsPassed).toBe(MINIBUS_CONFIG.signals.length);
    expect(finalState.minibusDistancePct).toBe(100);
    expect(finalState.elapsedMs).toBeGreaterThan(5000);
    expect(finalState.elapsedMs).toBeLessThanOrEqual(MINIBUS_LEVEL.targetTimes.goldMs);
    await page.keyboard.press('KeyR');
    await page.clock.runFor(48);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.status === 'playing');
    expect((await readState(page)).minibusVehiclesDodged).toBe(0);
    expect(errors).toEqual([]);
  });
});

test('el trufi 21 avisa a la vista, disputa el carril una sola vez y se restablece con R', async ({ page }, info) => {
  const errors = trackErrors(page);
  await enterMinibus(page);
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusTraffic?.some(c => c.route === '21' && c.warning));
  const before = await readState(page);
  const rival = before.minibusTraffic!.find(c => c.route === '21')!;
  expect(rival.kind).toBe('trufi');
  expect(rival.x).toBe(480);
  expect(rival.toLane).toBe(1);
  expect(before.playerY - rival.y).toBeLessThan(320);
  const [turningFrame] = await Promise.all([
    page.waitForFunction(() => {
      const state = window.__GAME_DEBUG__;
      return state?.minibusTraffic?.some(c => c.route === '21' && c.turning) ? state : null;
    }),
    page.locator('canvas').first().screenshot({ path: info.outputPath('trufi-21.png') })
  ]);
  const turning = (await turningFrame.jsonValue())!;
  expect(turning.minibusVehicleHits).toBe(0);
  await page.waitForFunction(() => (window.__GAME_DEBUG__?.playerY ?? Infinity) < 2660);
  const after = await readState(page);
  expect(after.minibusVehicleHits).toBe(1);
  expect(after.playerHp).toBe(turning.playerHp - 1);
  expect(after.minibusVehiclesDodged).toBe(1);
  await page.keyboard.press('KeyR');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusVehicleHits === 0);
  expect((await readState(page)).minibusTraffic?.every(c => !c.warning && !c.turning)).toBe(true);
  expect(errors).toEqual([]);
});

test('el tercer verde descuenta medio segundo y recarga turbo, amarillo corta la racha', () => {
  const run = new MinibusRun(MINIBUS_CONFIG);
  function cross(index: number, lane: number) {
    const signal = MINIBUS_CONFIG.signals[index]!;
    run.laneIndex = lane;
    for (let frame = 0; frame < 500; frame++) {
      if (run.y <= signal.y + 80 && index === 2 && run.turboReadyRatio === 1) run.pressHorn();
      const time = run.elapsedMs;
      const charge = run.turboReadyRatio;
      run.update(10);
      if (!run.signals[index]!.resolved) continue;
      if (index === 2) {
        expect(run.elapsedMs).toBe(time + 10 - 500);
        expect(run.turboReadyRatio - charge).toBeCloseTo(610 / MINIBUS_CONFIG.turboCooldownMs);
        expect(run.consumeEvents().some(event => event.type === 'streak')).toBe(true);
      }
      return;
    }
    throw new Error('No se alcanzó el cruce');
  }
  cross(0, 1);
  cross(1, 0);
  cross(2, 1);
  expect(run.greenStreak).toBe(3);
  cross(3, 0);
  expect(run.greenStreak).toBe(0);
});

test('el taxi avisa y cambia, la bocina rompe el aceite y R restaura el tráfico', async ({ page }) => {
  const errors = trackErrors(page);
  await enterMinibus(page);
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusTraffic?.[0].warning);
  const taxi = (await readState(page)).minibusTraffic![0];
  expect(taxi.x).toBe(480);
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusSlowed);
  const slow = await readState(page);
  expect(slow.minibusSurface).toBe('oil');
  expect(slow.minibusHazardNotice).toBe('¡ACEITE EN LA VÍA!');
  expect(slow.minibusTraffic![0].x).toBe(725);
  expect(slow.minibusTraffic![0].y).toBeLessThan(taxi.y);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusPotholesBroken === 1);
  expect((await readState(page)).minibusSlowed).toBe(false);
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusVehiclesDodged === 1);
  await page.keyboard.press('KeyR');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusPotholesBroken === 0);
  const reset = await readState(page);
  expect(reset.minibusVehiclesDodged).toBe(0);
  expect(reset.minibusTraffic![0].x).toBe(480);
  expect(reset.minibusSlowed).toBe(false);
  expect(errors).toEqual([]);
});

test('el semáforo avisa, rota y vuelve al estado inicial con el reloj de tráfico', () => {
  const signal = MINIBUS_CONFIG.signals[1];
  expect(signalPhase(signal, 0).warning).toBe(false);
  expect(signalPhase(signal, 949).warning).toBe(true);
  expect(signalPhase(signal, 950).lanes.indexOf('green')).toBe(2);
  expect(signalPhase(signal, 3300).lanes).toEqual(signal.lanes);
});

test('Hora Pico termina en derrota sin maniobras y R limpia sirena, recibos y daños', async ({ page }) => {
  const errors = trackErrors(page);
  await enterMinibus(page);
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusSiren);
  await page.waitForFunction(() => window.__GAME_DEBUG__?.status === 'defeat');
  const lost = await readState(page);
  expect(await page.evaluate(() => window.__STATS__!.load().runs)).toMatchObject([{
    outcome: 'defeat', levelId: 'minibus', deaths: 1, elapsedMs: lost.elapsedMs,
    tokens: lost.tokensCollected, maxProgressPct: lost.maxProgressPct
  }]);
  expect(lost.playerHp).toBe(0);
  expect(lost.minibusPhase).toBe('Hora Pico');
  expect(lost.minibusExpress).toBeGreaterThan(0);
  await page.keyboard.press('KeyR');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.status === 'playing' &&
    window.__GAME_DEBUG__.minibusPhase === 'Avenida Fiscal');
  const start = await readState(page);
  expect(start.minibusSiren).toBe(false);
  expect(start.minibusExpress).toBe(0);
  expect(start.playerHp).toBe(5);
  expect(start.minibusVehicleHits).toBe(0);
  expect(errors).toEqual([]);
});

test('el retén doble cobra una sola vez en cualquiera de los carriles cerrados', () => {
  const patrol = MINIBUS_CONFIG.retenes.find(row => row.secondLane !== undefined)!;
  for (const lane of [patrol.lane, patrol.secondLane!]) {
    const run = new MinibusRun({ ...MINIBUS_CONFIG, startY: patrol.y + 120,
      barriers: [], retenes: [patrol], signals: [], cones: [], tokens: [], vehicles: [], potholes: [] });
    run.laneIndex = lane;
    expect(run.siren).toBe(patrol);
    run.pressHorn();
    run.pressHorn();
    expect(run.elapsedMs).toBe(patrol.bribeCostMs);
    expect(run.siren).toBeUndefined();
    run.update(300);
    expect(run.retenes[0].resolved).toBe(true);
    expect(run.tickets).toBe(0);
    expect(run.bribes).toBe(1);
  }
});

test('la hoja del Ciudadano carga y el bache de la avenida frena solo temporalmente', async ({ page }, info) => {
  const errors = trackErrors(page);
  const sheet = page.waitForResponse(r => r.url().endsWith('/assets/sprites/player_sheet.png'));
  await enterMinibus(page);
  expect((await sheet).ok()).toBe(true);
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusSurface === 'pothole' &&
    window.__GAME_DEBUG__.minibusSpeed! < 200);
  const hit = await readState(page);
  expect(hit.minibusSlowed).toBe(true);
  expect(hit.minibusHazardNotice).toBe('¡MALA CARRETERA / BACHE!');
  expect(hit.playerHp).toBe(MINIBUS_CONFIG.maxHp);
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusSpeed === 215);
  expect((await readState(page)).minibusSlowed).toBe(false);
  await page.keyboard.press('KeyR');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 2);
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusHudActive, undefined, { timeout: 2000 });
  await page.locator('canvas').first().screenshot({ path: info.outputPath('avenida.png') });
  expect((await readState(page)).minibusSurface).toBeUndefined();
  expect(errors).toEqual([]);
});

test('Paceña y Huari avisan, invierten una vez, permiten bocina y se limpian con R', async ({ page }, info) => {
  const errors = trackErrors(page);
  await enterMinibus(page);
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusDrinkNotice?.includes('PACEÑA C3'));
  await page.locator('canvas').first().screenshot({ path: info.outputPath('pacena.png') });
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusDrinks === 1);
  const first = await readState(page);
  expect(first.minibusDrinkBonusMs).toBe(800);
  expect(first.minibusSprite).toBe('minibus_skid');
  expect(first.minibusInverted).toBe(true);
  expect(first.minibusSkids).toBe(1);
  expect(first.minibusSkidding).toBe(true);
  expect(first.minibusHazardNotice).toBe('¡PATINASTE CON PACEÑA!');
  expect(first.minibusDrinkNotice).toContain('IZQ → DER / DER → IZQ');
  await page.waitForFunction(() => (window.__GAME_DEBUG__?.playerX ?? 0) > 760);
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusDrinkNotice?.includes("HUARI C1"));
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 2);
  await page.keyboard.press('KeyD');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 1);
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusDrinks === 2);
  const second = await readState(page);
  expect(second.minibusSkidMs).toBeGreaterThan(2400);
  expect(second.minibusSkids).toBe(2);
  expect(second.minibusHazardNotice).toBe('¡DERRAPE HUARI!');
  expect(second.minibusDrinkNotice).toContain('HUARI');
  await page.waitForFunction(() => (window.__GAME_DEBUG__?.playerX ?? 960) < 200);
  await page.locator('canvas').first().screenshot({ path: info.outputPath('reten.png') });
  expect(second.minibusDrinkBonusMs).toBe(1900);
  await page.keyboard.press('KeyA');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 2);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusTurboActive);
  expect((await readState(page)).minibusInverted).toBe(true);
  await page.keyboard.press('KeyR');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusDrinks === 0);
  const reset = await readState(page);
  expect(['minibus', 'minibus_roll']).toContain(reset.minibusSprite);
  expect(reset.minibusInverted).toBe(false);
  expect(reset.minibusSkidMs).toBe(0);
  expect(reset.minibusSkidding).toBe(false);
  expect(reset.minibusSkids).toBe(0);
  expect(reset.minibusHazardNotice).toBe('');
  expect(reset.minibusDrinkNotice).toBe('');
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 3);
  expect(errors).toEqual([]);
});

test('cada botella resta tiempo real y al expirar restaura dirección y centro del carril', () => {
  for (const drink of MINIBUS_CONFIG.drinks) {
    const run = new MinibusRun({ ...MINIBUS_CONFIG, drinks: [drink], crossings: [], startY: drink.y + 30,
      barriers: [], signals: [], retenes: [], cones: [], tokens: [], vehicles: [], potholes: [] });
    run.elapsedMs = 5000;
    run.laneIndex = drink.lane;
    run.update(20);
    expect(run.elapsedMs).toBe(5020 - drink.bonusMs);
    expect(run.drinks.inverted).toBe(true);
    run.update(drink.durationMs - 1);
    expect(run.drinks.inverted).toBe(true);
    run.update(1);
    expect(run.drinks.inverted).toBe(false);
    expect(run.x).toBe(MINIBUS_CONFIG.lanes[drink.lane]);
    run.moveLane(drink.lane === 0 ? 1 : -1);
    expect(run.laneIndex).toBe(1);
  }
});

test('la calamina frena una vez, el turbo la rompe antes o después de entrar y R la repone', async ({ page }, info) => {
  const errors = trackErrors(page);
  await enterMinibus(page);
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusSurface === 'calamina');
  const impact = await readState(page);
  expect(impact.minibusHazardNotice).toBe('¡MALA CARRETERA / CALAMINA!');
  expect(impact.minibusSpeed).toBe(Math.round(MINIBUS_CONFIG.cruiseSpeed * MINIBUS_CONFIG.slowFactor));
  expect(impact.minibusPotholesBroken).toBe(0);
  await page.locator('canvas').first().screenshot({ path: info.outputPath('calamina.png') });
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusPotholesBroken === 1);
  expect((await readState(page)).minibusSlowed).toBe(false);
  await page.keyboard.press('KeyR');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusPotholesBroken === 0);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusPotholesBroken === 1);
  const passed = await readState(page);
  expect(passed.minibusSpeed).toBeGreaterThan(MINIBUS_CONFIG.cruiseSpeed);
  expect(passed.minibusSurface).toBeUndefined();
  expect(passed.minibusHazardNotice).toBe('');
  expect(passed.minibusSlowed).toBe(false);
  expect(passed.playerHp).toBe(MINIBUS_CONFIG.maxHp);
  expect(errors).toEqual([]);
});

test('el derrape Huari y la ralentización del asfalto roto expiran por separado', async ({ page }, info) => {
  const errors = trackErrors(page);
  await enterMinibus(page);
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusSurface === 'asphalt');
  const slip = await readState(page);
  expect(slip.minibusSkidding).toBe(true);
  expect(slip.minibusHazardNotice).toBe('¡ASFALTO ROTO!');
  expect(slip.minibusDrinkNotice).toContain('HUARI');
  const [recoveredFrame] = await Promise.all([
    page.waitForFunction(() => {
      const state = window.__GAME_DEBUG__;
      return state?.minibusSkidding === false ? state : null;
    }),
    page.locator('canvas').first().screenshot({ path: info.outputPath('asfalto.png') })
  ]);
  expect((await recoveredFrame.jsonValue())?.minibusSlowed).toBe(true);
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusSlowed === false);
  expect((await readState(page)).minibusHazardNotice).toBe('');
  expect(errors).toEqual([]);
});

test('cada tranca cobra su demora una sola vez y deja libres los otros carriles', () => {
  for (const barrier of MINIBUS_CONFIG.barriers) {
    for (const lane of [0, 1, 2]) {
      const run = new MinibusRun({ ...MINIBUS_CONFIG, startY: barrier.y + 30,
        barriers: [barrier], signals: [], retenes: [], cones: [], tokens: [], vehicles: [], potholes: [], drinks: [] });
      run.laneIndex = lane;
      run.update(20);
      run.update(20);
      const hit = lane === barrier.lane;
      expect(run.elapsedMs).toBe(40 + (hit ? barrier.penaltyMs : 0));
      expect(run.barriersHit).toBe(hit ? 1 : 0);
      expect(run.hp).toBe(MINIBUS_CONFIG.maxHp);
      expect(run.consumeEvents().filter(e => e.type === 'barrier')).toHaveLength(hit ? 1 : 0);
    }
  }
});

test('FALTA SOAT avisa, la tranca penaliza y R limpia el contador', async ({ page }) => {
  const errors = trackErrors(page);
  await enterMinibus(page);
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.hudStatusNotice?.includes('FALTA SOAT'));
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusBarriersHit === 1);
  await page.keyboard.press('KeyR');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusBarriersHit === 0);
  expect((await readState(page)).minibusCheckpointResult).toBeUndefined();
  expect(errors).toEqual([]);
});

test('pasar sin pagar da una boleta y resta una vida, R borra el resultado', async ({ page }) => {
  const errors = trackErrors(page);
  await enterMinibus(page);
  await page.waitForFunction(() => window.__GAME_DEBUG__?.hudStatusNotice?.includes('BOCINA'));
  const before = await readState(page);
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusCheckpointResult === 'fined');
  const fined = await readState(page);
  expect(fined.playerHp).toBe(before.playerHp - 1);
  expect(fined.minibusTickets).toBe(before.minibusTickets! + 1);
  expect(fined.minibusBribes).toBe(0);
  await page.keyboard.press('KeyR');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusTickets === 0);
  expect((await readState(page)).minibusCheckpointResult).toBeUndefined();
  expect(errors).toEqual([]);
});

test('el pago con bocina abre el paso sin multa y el billete se limpia al reiniciar', async ({ page }, info) => {
  const errors = trackErrors(page);
  await enterMinibus(page);
  await page.waitForFunction(() => window.__GAME_DEBUG__?.hudStatusNotice?.includes('BOCINA'));
  const before = await readState(page);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusCheckpointResult === 'paid');
  await page.locator('canvas').first().screenshot({ path: info.outputPath('pago.png') });
  await page.waitForFunction(y => (window.__GAME_DEBUG__?.playerY ?? Infinity) < y, MINIBUS_CONFIG.retenes[0].y);
  const paid = await readState(page);
  expect(paid.minibusBribes).toBe(1);
  expect(paid.minibusTickets).toBe(before.minibusTickets);
  expect(paid.playerHp).toBe(before.playerHp);
  await page.keyboard.press('KeyR');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusBribes === 0);
  expect((await readState(page)).minibusCheckpointResult).toBeUndefined();
  expect(errors).toEqual([]);
});

test('peatón en rojo, frenado de emergencia y reinicio mientras se despeja la cebra', async ({ page }, info) => {
  const errors = trackErrors(page);
  await enterMinibus(page);
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusCrosswalkLane === 3);
  expect((await readState(page)).minibusHazardNotice).toContain('PEATÓN');
  await page.locator('canvas').first().screenshot({ path: info.outputPath('cebra.png') });
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusBraking);
  const stop = await readState(page);
  expect(stop.minibusSpeed).toBe(0);
  expect(stop.minibusEmergencyStops).toBe(1);
  expect(stop.minibusHazardNotice).toContain('FRENO');
  await page.keyboard.press('KeyR');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusEmergencyStops === 0);
  const reset = await readState(page);
  expect(reset.minibusBraking).toBe(false);
  expect(reset.minibusCrosswalkLane).toBeUndefined();
  expect(reset.minibusSpeed).toBe(MINIBUS_CONFIG.cruiseSpeed);
  expect(errors).toEqual([]);
});

test('la bocina despeja el paso a tiempo y permite seguir sin frenar', async ({ page }) => {
  const errors = trackErrors(page);
  await enterMinibus(page);
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusCrosswalkLane === 3);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusPedestriansWarned === 1);
  await page.waitForFunction(() => (window.__GAME_DEBUG__?.playerY ?? Infinity) < 3150);
  expect((await readState(page)).minibusEmergencyStops).toBe(0);
  expect(errors).toEqual([]);
});

test('cada paso cobra la demora una vez y acepta la bocina con turbo en recarga', () => {
  for (const def of MINIBUS_CONFIG.crossings) {
    for (const horn of [false, true]) {
      const run = new MinibusRun({ ...MINIBUS_CONFIG, crossings: [def], startY: def.y + def.warningPx + 10,
        signals: [], cones: [], tokens: [], drinks: [], potholes: [], barriers: [], vehicles: [], retenes: [] });
      run.moveLane(def.lane === 0 ? -1 : 1);
      run.pressHorn();
      run.update(100);
      if (horn) {
        run.pressHorn();
        run.pressHorn();
      }
      for (let i = 0; i < 100; i++) run.update(20);
      expect(run.crossings.stops).toBe(horn ? 0 : 1);
      expect(run.crossings.warned).toBe(horn ? 1 : 0);
      expect(run.elapsedMs).toBe(2100 + (horn ? 0 : def.penaltyMs));
      expect(run.traffic.clock).toBe(2100 - (horn ? 0 : def.brakeMs));
      expect(run.y).toBeLessThan(def.y);
    }
  }
});

test('el duelo pausa el tráfico, dos errores terminan el viaje y R restaura los controles', async ({ page }, info) => {
  const errors = trackErrors(page);
  await enterMinibus(page);
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusDuelPhase === 'ready');
  const paused = await readState(page);
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusDuelPhase === 'dodge');
  await page.locator('canvas').first().screenshot({ path: info.outputPath('duelo.png') });
  const first = await readState(page);
  expect(first.minibusTraffic).toEqual(paused.minibusTraffic);
  expect(first.playerY).toBe(paused.playerY);
  expect(first.elapsedMs).toBe(paused.elapsedMs);
  expect(first.minibusSpeed).toBe(0);
  expect(first.minibusDodgeSide).toBe(-1);
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusDuelMisses === 1);
  expect((await readState(page)).minibusLane).toBe(1);
  await page.waitForFunction(() => window.__GAME_DEBUG__?.status === 'defeat');
  const lost = await readState(page);
  expect(lost.minibusDuelMisses).toBe(2);
  expect(lost.minibusDuelPhase).toBe('lost');
  await page.keyboard.press('KeyR');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusDuelPhase === 'road');
  expect((await readState(page)).minibusDuelMisses).toBe(0);
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 3);
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 2);
  expect(errors).toEqual([]);
});
