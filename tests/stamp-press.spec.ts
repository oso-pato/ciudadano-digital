import { expect, test, type Page } from '@playwright/test';
import type { GameDebugState } from '../src/types/game';

async function enterLevelTwo(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  await page.keyboard.press('Digit2');
  await page.waitForFunction(
    () =>
      window.__GAME_DEBUG__?.scene === 'LevelScene' &&
      window.__GAME_DEBUG__?.levelId === 'derechos_reales'
  );
}

async function readState(page: Page): Promise<GameDebugState> {
  return page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
}

/** Avanza hasta quedar dentro de la zona de la primera prensa (x ≈ 612-708). */
async function runUnderFirstPress(page: Page): Promise<boolean> {
  await page.keyboard.down('ArrowRight');
  let reached = false;
  const deadline = Date.now() + 9000;
  while (Date.now() < deadline) {
    const st = await readState(page);
    if (st.status === 'defeat') break;
    if (st.playerX >= 630) {
      reached = true;
      break;
    }
    if (st.playerX >= 300 && st.playerX <= 400) await page.keyboard.press('ShiftLeft');
    await page.waitForTimeout(55);
  }
  await page.keyboard.up('ArrowRight');
  await page.waitForTimeout(80);
  return reached;
}

test.describe('Ciudadano Digital — Prensas de Sello Denegado (Nivel 2)', () => {
  test('las prensas ciclan en ritmo con telegrafiado y sin solaparse', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.stack || err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await enterLevelTwo(page);

    const initial = await readState(page);
    expect(initial.stampPressCount).toBe(2);
    expect(initial.stampPressHits).toBe(0);

    // Muestrea el estado de las prensas para medir cadencia real (flancos de subida).
    // La ventana se mide con el reloj del juego para no depender de la carga de CPU.
    const slamStarts: number[] = [];
    const sampleUntilElapsedMs = initial.elapsedMs + 4600;
    let previousSlam = 0;
    let sawTelegraph = false;
    const wallDeadline = Date.now() + 20000;
    while (Date.now() < wallDeadline && slamStarts.length < 3) {
      const st = await readState(page);
      expect(st.status).not.toBe('defeat');
      if ((st.stampPressTelegraph ?? 0) >= 1) sawTelegraph = true;
      const slam = st.stampPressSlam ?? 0;
      if (slam >= 1 && previousSlam === 0) slamStarts.push(st.elapsedMs);
      previousSlam = slam;
      if (st.elapsedMs >= sampleUntilElapsedMs) break;
      await page.waitForTimeout(30);
    }

    expect(sawTelegraph).toBe(true);
    expect(slamStarts.length).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < slamStarts.length; i++) {
      const gapMs = slamStarts[i] - slamStarts[i - 1];
      expect(gapMs).toBeGreaterThanOrEqual(400);
      expect(gapMs).toBeLessThanOrEqual(2200);
    }

    // El jugador permaneció en el spawn: ninguna prensa debe haberle golpeado
    const finalState = await readState(page);
    expect(finalState.stampPressHits).toBe(0);
    expect(errors).toEqual([]);
  });

  test('el sello denegado daña al jugador que se queda bajo la prensa', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.stack || err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await enterLevelTwo(page);
    expect((await readState(page)).stampPressCount).toBe(2);

    let registeredHits = 0;
    let hpBeforeHit = 0;
    let hpAfterHit = 0;

    for (let attempt = 0; attempt < 2 && registeredHits === 0; attempt++) {
      if (!(await runUnderFirstPress(page))) {
        await page.keyboard.press('KeyR');
        await page.waitForTimeout(260);
        continue;
      }

      const arrival = await readState(page);
      const hitsAtArrival = arrival.stampPressHits ?? 0;
      hpBeforeHit = arrival.playerHp;

      await page.keyboard.down('KeyJ');
      const hitDeadline = Date.now() + 12000;
      while (Date.now() < hitDeadline) {
        const st = await readState(page);
        if ((st.stampPressHits ?? 0) > hitsAtArrival) {
          registeredHits = (st.stampPressHits ?? 0) - hitsAtArrival;
          hpAfterHit = st.playerHp;
          break;
        }
        if (st.status === 'defeat') break;
        if (st.playerX < 610) {
          // El retroceso lo sacó de la zona: vuelve a colocarse bajo la prensa
          await page.keyboard.down('ArrowRight');
          await page.waitForTimeout(110);
          await page.keyboard.up('ArrowRight');
        }
        await page.waitForTimeout(45);
      }
      await page.keyboard.up('KeyJ');

      if (registeredHits === 0) {
        const st = await readState(page);
        if (st.status === 'defeat') {
          await page.keyboard.press('KeyR');
          await page.waitForTimeout(260);
        }
      }
    }

    expect(registeredHits).toBeGreaterThanOrEqual(1);
    expect(hpAfterHit).toBeLessThan(hpBeforeHit);
    expect(errors).toEqual([]);
  });
});
