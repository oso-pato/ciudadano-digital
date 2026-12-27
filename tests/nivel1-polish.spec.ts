import { expect, test, type Page } from '@playwright/test';
import { LEVELS } from '../src/data/levels';
import type { GameDebugState } from '../src/types/game';

declare global {
  interface Window {
    measureVolume: () => number;
  }
}

function monitorAudio(): void {
  const meters = new Map<BaseAudioContext, AnalyserNode>();
  const samples = new Float32Array(2048);
  AudioNode.prototype.connect = new Proxy(AudioNode.prototype.connect, {
    apply(connect, node: AudioNode, args: unknown[]) {
      if (args[0] === node.context.destination) {
        let meter = meters.get(node.context);
        if (!meter) {
          meter = node.context.createAnalyser();
          meters.set(node.context, meter);
        }
        Reflect.apply(connect, node, [meter]);
      }
      return Reflect.apply(connect, node, args);
    }
  });
  window.measureVolume = () => {
    let rms = 0;
    for (const meter of meters.values()) {
      meter.getFloatTimeDomainData(samples);
      const energy = samples.reduce((sum, v) => sum + v * v, 0);
      rms = Math.max(rms, Math.sqrt(energy / samples.length));
    }
    return rms;
  };
}

test.describe('Nivel 1 — Escenario Tiled y Funcionario Gárgola sin Cinemática', () => {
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
    const requiredAssets = new Set(['gargola.webp', 'boss_shelf.webp']);
    const forbiddenAiAssets = new Set(['prision.webp', 'ciudadano-prision.webp', 'panoramas.jpg', 'portada.jpg', 'avenida.jpg']);
    const loadedForbidden: string[] = [];

    page.on('response', (response) => {
      const file = response.url().split('/').pop() ?? '';
      if (response.ok()) {
        requiredAssets.delete(file);
        if (forbiddenAiAssets.has(file)) loadedForbidden.push(file);
      }
    });
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.stack || err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });

    await page.goto(mobile ? '/?mobile=1' : '/');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
    expect([...requiredAssets]).toEqual([]);
    expect(loadedForbidden).toEqual([]);
    await page.evaluate(monitorAudio);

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
    expect(initialState.bossIntroActive).toBe(false);
    expect(initialState.bossFrame).toBe(0);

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
    await page.keyboard.up('KeyJ');
    return errors;
  }

  test('baja del estante, aterriza y ruge sacudiendo todo el escenario tiled sin cinemática', async ({ page }) => {
    const errors = await reachGargoyle(page);
    const onEnter = await page.evaluate(() => window.__GAME_DEBUG__!);
    expect(onEnter.bossActive).toBe(true);
    expect(onEnter.bossIntroActive).toBe(false);

    // Observa en vivo la secuencia: bajada del estante -> aterrizaje -> inhalación -> rugido que mueve el escenario -> ajuste de lentes
    const recording = page.evaluate(async () => {
      const phases: string[] = [];
      const frames: number[] = [];
      let maxShake = 0;
      let beforeWind = 0;
      let roarVolume = 0;
      let landed = false;
      const startElapsed = window.__GAME_DEBUG__!.elapsedMs;
      while (window.__GAME_DEBUG__!.bossRoarActive) {
        const st = window.__GAME_DEBUG__!;
        if (st.bossRoarPhase && st.bossRoarPhase !== phases.at(-1)) phases.push(st.bossRoarPhase);
        if (st.bossFrame !== undefined && st.bossFrame !== frames.at(-1)) frames.push(st.bossFrame);
        maxShake = Math.max(maxShake, st.bossArenaShake ?? 0);
        if (st.bossLanded) landed = true;
        if (st.bossRoarPhase === 'inhale') beforeWind = st.playerX;
        if (st.bossRoarPhase === 'roar') roarVolume = Math.max(roarVolume, window.measureVolume());
        await new Promise(requestAnimationFrame);
      }
      const endState = window.__GAME_DEBUG__!;
      return { beforeWind, phases, frames, maxShake, roarVolume, landed, elapsedDelta: endState.elapsedMs - startElapsed, endState };
    });

    // Según el dash de entrada, el jugador puede quedar sobre la repisa,
    // por encima de la ráfaga. Avanza hasta el hueco antes de medir el empuje.
    const { boss, platforms } = LEVELS.impuestos;
    const ledge = platforms.find(p => p.x > boss.triggerX && p.y < 400);
    const floorX = ledge ? ledge.x + ledge.width / 2 + 35 : boss.triggerX;
    if (onEnter.playerX < floorX) {
      await page.keyboard.down('ArrowRight');
      await page.waitForFunction(x => window.__GAME_DEBUG__!.playerX >= x, floorX, { timeout: 4000 });
      await page.keyboard.up('ArrowRight');
    }
    const trace = await recording;

    // El cronómetro y el mundo siguen vivos (sin cinemática que congele la partida)
    expect(trace.elapsedDelta).toBeGreaterThan(2500);
    expect(trace.landed).toBe(true);
    expect(trace.phases).toContain('descent');
    expect(trace.phases).toContain('land');
    expect(trace.phases).toContain('inhale');
    expect(trace.phases).toContain('roar');
    expect(trace.phases).toContain('recover');
    expect(trace.beforeWind - trace.endState.playerX).toBeGreaterThan(20);
    expect(trace.maxShake).toBeGreaterThan(6);
    expect(trace.roarVolume).toBeGreaterThan(0.08);
    expect(trace.endState.bossGateClosed).toBe(true);
    expect(trace.endState.bossRoarCount).toBe(1);
    // Comprueba que pasó por frames de bajada (3..5), aterrizaje (6..9), rugido (14..17) y ajuste de lentes (21)
    expect(trace.frames.some((f) => f >= 3 && f <= 5)).toBe(true);
    expect(trace.frames.some((f) => f >= 6 && f <= 9)).toBe(true);
    expect(trace.frames.some((f) => f >= 14 && f <= 17)).toBe(true);
    expect(trace.frames).toContain(21);

    // Combate hasta Fase 2 (<=50% HP) comprobando el segundo rugido que vuelve a mover el escenario
    await page.keyboard.down('KeyJ');
    const phaseTwoDeadline = Date.now() + 20000;
    let reachedPhaseTwo = false;
    let combatFramesSeen: number[] = [];
    let tick = 0;
    while (Date.now() < phaseTwoDeadline) {
      const st = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
      if (st.bossFrame !== undefined && st.bossFrame >= 24) combatFramesSeen.push(st.bossFrame);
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
    expect(combatFramesSeen.length).toBeGreaterThan(0);
    const phaseTwoState = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(phaseTwoState.bossRoarCount).toBeGreaterThanOrEqual(2);
    await page.waitForFunction(
      () => window.__GAME_DEBUG__?.bossRoarPhase === 'roar' && (window.__GAME_DEBUG__?.bossArenaShake ?? 0) > 6
    );

    // Verifica limpieza total en SHUTDOWN al reiniciar con [R]
    await page.keyboard.press('KeyR');
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.scene === 'LevelScene' &&
        window.__GAME_DEBUG__?.levelId === 'impuestos' &&
        (window.__GAME_DEBUG__?.playerX ?? 999) < 160,
      undefined,
      { timeout: 4000 }
    );
    await page.waitForTimeout(200);
    const resetState = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(resetState.bossRoarCount).toBe(0);
    expect(resetState.bossRoarActive).toBe(false);
    expect(resetState.bossRoarPhase).toBe('none');
    expect(resetState.bossFrame).toBe(0);
    expect(resetState.bossArenaShake).toBe(0);
    expect(await page.evaluate(() => window.measureVolume())).toBeLessThan(0.01);
    expect(errors).toEqual([]);
  });

  test('mantiene visibles el HUD y controles móviles durante la bajada y rugido, y reinicia limpio con R', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    const errors = await reachGargoyle(page, true);
    await page.waitForFunction(
      () => window.__GAME_DEBUG__?.bossRoarPhase === 'roar' && (window.__GAME_DEBUG__?.bossArenaShake ?? 0) > 5
    );
    const duringRoar = await page.evaluate(() => window.__GAME_DEBUG__!);
    expect(duringRoar.bossIntroActive).toBe(false);
    expect(duringRoar.mobileControlsVisible).toBe(true);

    await page.keyboard.press('KeyR');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.status === 'playing' && window.__GAME_DEBUG__.playerX < 160);
    await page.waitForFunction(() => window.measureVolume() < 0.01, undefined, { timeout: 500 });
    const state = await page.evaluate(() => window.__GAME_DEBUG__!);
    expect(state.mobileControlsVisible).toBe(true);
    expect(state.bossIntroActive).toBe(false);
    expect(state.bossGateClosed).toBe(false);
    expect(state.bossRoarCount).toBe(0);
    expect(state.bossFrame).toBe(0);
    expect(errors).toEqual([]);
  });
});
