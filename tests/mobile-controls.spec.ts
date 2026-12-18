import { expect, test, type Page } from '@playwright/test';
import type { GameDebugState } from '../src/types/game';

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

async function readState(page: Page): Promise<GameDebugState> {
  return page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
}

async function toScreenCoords(
  page: Page,
  gameX: number,
  gameY: number
): Promise<{ x: number; y: number }> {
  const box = await page.locator('canvas').boundingBox();
  if (!box) throw new Error('Canvas no encontrado');
  return {
    x: box.x + (gameX / 960) * box.width,
    y: box.y + (gameY / 540) * box.height
  };
}

async function tapGame(page: Page, gameX: number, gameY: number): Promise<void> {
  const pt = await toScreenCoords(page, gameX, gameY);
  await page.touchscreen.tap(pt.x, pt.y);
}

test.describe('Ciudadano Digital — Controles Mobile-First (≤3 botones)', () => {
  test.use({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true
  });

  test('detecta modo táctil, usa 3 controles en plataformas + Auto-Disparo y reinicia con botón HUD', async ({
    page
  }) => {
    test.setTimeout(35_000);
    const errors = trackErrors(page);
    await page.goto('/');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');

    const menuState = await readState(page);
    expect(menuState.mobileControlsVisible).toBe(true);
    expect(menuState.mobileAutoShoot).toBe(true);

    // Probar toggle de modo móvil en el menú (AUTO -> ON -> OFF -> AUTO)
    await tapGame(page, 850, 44);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.mobileControlsVisible === true);
    await tapGame(page, 850, 44);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.mobileControlsVisible === false);
    await tapGame(page, 850, 44);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.mobileControlsVisible === true);

    // Entrar al Nivel 1 tocando la tarjeta del menú
    await tapGame(page, 480, 114);
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.scene === 'LevelScene' &&
        window.__GAME_DEBUG__?.levelId === 'impuestos'
    );

    const startState = await readState(page);
    const initialMinions = startState.minionCount;
    expect(startState.mobileControlsVisible).toBe(true);
    expect(initialMinions).toBeGreaterThan(0);

    // Control 1: mantener pulsado lado derecho del deslizador MOVER
    const moveRightPt = await toScreenCoords(page, 174, 474);
    await page.mouse.move(moveRightPt.x, moveRightPt.y);
    await page.mouse.down();
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.playerX ?? 0) > 170, undefined, {
      timeout: 4000
    });
    const movingRight = await readState(page);
    expect(movingRight.touchRight).toBe(true);
    await page.mouse.up();
    await page.waitForFunction(() => window.__GAME_DEBUG__?.touchRight === false);

    // Control 2: SALTAR
    await tapGame(page, 768, 474);
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.playerY ?? 999) < 445, undefined, {
      timeout: 2000
    });
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.playerY ?? 0) >= 460, undefined, {
      timeout: 3000
    });

    // Auto-Disparo Inteligente: avanzar hacia el primer Inspector sin pulsar tecla de disparo
    await page.mouse.move(moveRightPt.x, moveRightPt.y);
    await page.mouse.down();
    await page.waitForFunction(
      (startCount) => (window.__GAME_DEBUG__?.minionCount ?? startCount) < startCount,
      initialMinions,
      { timeout: 7000 }
    );
    await page.mouse.up();

    // Control 3: DASH
    const beforeDashX = (await readState(page)).playerX;
    await tapGame(page, 886, 474);
    await page.waitForFunction(
      (prevX) => (window.__GAME_DEBUG__?.playerX ?? 0) > prevX + 40,
      beforeDashX,
      { timeout: 2500 }
    );

    // Lado izquierdo del deslizador MOVER
    const moveLeftPt = await toScreenCoords(page, 78, 474);
    const beforeLeftX = (await readState(page)).playerX;
    await page.mouse.move(moveLeftPt.x, moveLeftPt.y);
    await page.mouse.down();
    await page.waitForFunction(
      (prevX) => (window.__GAME_DEBUG__?.playerX ?? 9999) < prevX - 25,
      beforeLeftX,
      { timeout: 3000 }
    );
    await page.mouse.up();

    // Botón rápido ↻ en barra superior reinicia el nivel sin soltar controles trabados
    await tapGame(page, 648, 26);
    await page.waitForFunction(
      (startCount) =>
        window.__GAME_DEBUG__?.levelId === 'impuestos' &&
        window.__GAME_DEBUG__?.playerX === 90 &&
        window.__GAME_DEBUG__?.minionCount === startCount &&
        (window.__GAME_DEBUG__?.elapsedMs ?? 0) > 40 &&
        window.__GAME_DEBUG__?.touchLeft === false &&
        window.__GAME_DEBUG__?.touchRight === false,
      initialMinions,
      { timeout: 4000 }
    );

    // Botón rápido ☰ vuelve al menú
    await tapGame(page, 698, 26);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
    expect(errors).toEqual([]);
  });

  test('Nivel 5 (Minibús) responde a los 3 botones táctiles IZQ / DER / TURBO y reinicio HUD', async ({
    page
  }) => {
    test.setTimeout(25_000);
    const errors = trackErrors(page);
    await page.goto('/');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');

    // Tocar tarjeta de Nivel 5 (y=314)
    await tapGame(page, 480, 314);
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.scene === 'MinibusScene' &&
        window.__GAME_DEBUG__?.levelId === 'minibus'
    );

    expect((await readState(page)).minibusLane).toBe(2);

    // Botón IZQ
    await tapGame(page, 76, 474);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 1);

    // Botón DER x2
    await tapGame(page, 196, 474);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 2);
    await tapGame(page, 196, 474);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 3);

    // Botón TURBO
    await tapGame(page, 860, 474);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusTurboActive === true, undefined, {
      timeout: 1500
    });

    // Reinicio con botón rápido ↻
    await tapGame(page, 648, 26);
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.scene === 'MinibusScene' &&
        window.__GAME_DEBUG__?.minibusLane === 2 &&
        window.__GAME_DEBUG__?.minibusHudActive === true &&
        (window.__GAME_DEBUG__?.elapsedMs ?? 99999) < 1500,
      undefined,
      { timeout: 4000 }
    );

    // Al reiniciar, una entrada duplicada llevaría del carril 1 al 3 de un solo toque.
    await tapGame(page, 76, 474);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 1);
    await tapGame(page, 196, 474);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 2);
    await tapGame(page, 196, 474);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 3);
    await page.keyboard.press('KeyR');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 2 &&
      window.__GAME_DEBUG__.minibusHudActive);
    await tapGame(page, 860, 474);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusTurboActive);
    await tapGame(page, 698, 26);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
    await tapGame(page, 480, 314);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusHudActive);
    await tapGame(page, 76, 474);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 1);
    await tapGame(page, 196, 474);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 2);
    expect(errors).toEqual([]);
  });

  test('Nivel 5 invierte los toques al patinar y recupera la dirección al reiniciar', async ({ page }, info) => {
    const errors = trackErrors(page);
    await page.goto('/');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
    await tapGame(page, 480, 314);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusHudActive);
    await tapGame(page, 196, 474);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusSkidding &&
      window.__GAME_DEBUG__.minibusDrinkNotice?.includes('HUARI C1'));
    await page.locator('canvas').screenshot({ path: info.outputPath('derrape-movil.png') });
    await tapGame(page, 196, 474);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 2);
    await tapGame(page, 76, 474);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 3);
    expect((await readState(page)).minibusInverted).toBe(true);
    await tapGame(page, 648, 26);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusSkids === 0);
    await tapGame(page, 76, 474);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.minibusLane === 1);
    expect(errors).toEqual([]);
  });
});
