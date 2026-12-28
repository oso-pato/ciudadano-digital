import { expect, test } from '@playwright/test';
import { LEVELS } from '../src/data/levels';
import type { GameDebugState } from '../src/types/game';

test('Nivel 2 — ruta alta QR, Folio Express y prensa sin solape', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console.error: ${message.text()}`);
  });

  const level = LEVELS.derechos_reales;
  const elevatedShelves = level.platforms.filter((platform) => platform.y < 450);
  expect(level.tokens).toHaveLength(4);
  for (const token of level.tokens ?? []) {
    expect(elevatedShelves.some((shelf) => shelf.x === token.x)).toBe(true);
    const shelf = elevatedShelves.find((item) => item.x === token.x)!;
    expect(token.y).toBeLessThan(shelf.y - shelf.height / 2);
  }

  const press = level.stampPresses?.find((item) => item.x > 1400);
  const shelf = elevatedShelves.find((item) => item.x === 1370);
  expect(press).toBeDefined();
  expect(shelf).toBeDefined();
  expect(Math.abs(press!.x - shelf!.x)).toBeGreaterThan(48 + shelf!.width / 2);

  const golden = level.tokens?.find((token) => token.golden);
  expect(golden?.bonusMs ?? level.goldenBonusMs ?? 1500).toBe(1500);
  expect(golden?.hudLabel).toBe('FOLIO EXPRESS');

  await page.goto('/');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  await page.keyboard.press('Digit2');
  await page.waitForFunction(
    () => window.__GAME_DEBUG__?.scene === 'LevelScene' &&
      window.__GAME_DEBUG__?.levelId === 'derechos_reales'
  );
  const state = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
  expect(state.goldenTokensTotal).toBe(1);
  expect(state.hudGoldenText).toBe('FOLIO EXPRESS 0/1  -1.5s');
  expect(state.bossRevealStage).toBe(0);
  expect(state.bossShownFrame).toBe('0');
  expect(state.registryPropCount).toBeGreaterThanOrEqual(10);
  expect(errors).toEqual([]);
});

async function reachBossTwoArena(page: import('@playwright/test').Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  await page.keyboard.press('Digit2');
  await page.waitForFunction(
    () =>
      window.__GAME_DEBUG__?.scene === 'LevelScene' &&
      window.__GAME_DEBUG__?.levelId === 'derechos_reales'
  );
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

test('Nivel 2 — el Sello respira, encaja el golpe y entra en Fase 2', async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console.error: ${message.text()}`);
  });

  await reachBossTwoArena(page);
  await page.waitForFunction(() => window.__GAME_DEBUG__?.bossState === 'idle', undefined, { timeout: 5000 });

  const floats: number[] = [];
  for (let i = 0; i < 8; i += 1) {
    floats.push(await page.evaluate(() => window.__GAME_DEBUG__?.bossFloatPx ?? 0));
    await page.waitForTimeout(70);
  }
  const floatSpan = Math.max(...floats) - Math.min(...floats);
  expect(floatSpan).toBeGreaterThanOrEqual(2);

  // El dash de llegada deja al Ciudadano en el aire: los disparos solo alcanzan
  // al Sello cuando vuelve al suelo de la arena.
  const floorDeadline = Date.now() + 4000;
  while (Date.now() < floorDeadline) {
    const falling = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    if (falling.playerY >= 450) break;
    await page.waitForTimeout(80);
  }

  let dodgedSlam = false;
  await page.keyboard.down('KeyJ');
  const phaseDeadline = Date.now() + 22000;
  while (Date.now() < phaseDeadline) {
    const st = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(st.status).not.toBe('defeat');
    if (st.bossPhaseTwo) break;
    if (st.bossState === 'telegraph_slam' && !dodgedSlam) {
      dodgedSlam = true;
      const moveKey = st.playerX > 1955 ? 'ArrowLeft' : 'ArrowRight';
      await page.keyboard.down(moveKey);
      await page.waitForTimeout(280);
      await page.keyboard.up(moveKey);
    } else if (st.bossState !== 'telegraph_slam' && st.bossState !== 'slamming') {
      dodgedSlam = false;
    }
    if (st.bossState === 'sweep_floor' && st.playerY >= 460) {
      await page.keyboard.press('Space');
    }
    await page.waitForTimeout(90);
  }
  await page.keyboard.up('KeyJ');

  const hit = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
  expect(hit.bossHitPulses).toBeGreaterThanOrEqual(1);
  expect(hit.bossSquashPeakMilli).toBeLessThan(960);

  const phase = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
  expect(phase.bossPhaseTwo).toBe(true);
  expect(phase.bossPhaseAura).toBe(true);
  expect(phase.bossHp).toBeGreaterThan(0);
  expect(phase.bossHp).toBeLessThan(13);
  expect(phase.bossRevealStage).toBe(3);
  await page.waitForFunction(
    () => Number(window.__GAME_DEBUG__?.bossShownFrame) >= 13,
    undefined,
    { timeout: 2000 }
  );
  const revealed = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
  expect(revealed.bossShownFrame).toBe(String(revealed.bossRevealFrame));
  expect(Number(revealed.bossShownFrame)).toBeGreaterThanOrEqual(13);

  const startX = revealed.bossX ?? 0;
  const crawlDeadline = Date.now() + 1600;
  let moved = 0;
  while (Date.now() < crawlDeadline) {
    const st = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(st.status).not.toBe('defeat');
    moved = Math.max(moved, Math.abs((st.bossX ?? startX) - startX));
    if (moved >= 18) break;
    if (st.bossState === 'sweep_floor' && st.playerY >= 460) await page.keyboard.press('Space');
    await page.waitForTimeout(80);
  }
  expect(moved).toBeGreaterThanOrEqual(18);

  await page.keyboard.press('KeyR');
  await page.waitForFunction(
    () =>
      window.__GAME_DEBUG__?.scene === 'LevelScene' &&
      window.__GAME_DEBUG__?.levelId === 'derechos_reales' &&
      window.__GAME_DEBUG__?.bossActive === false &&
      window.__GAME_DEBUG__?.bossPhaseTwo === false &&
      (window.__GAME_DEBUG__?.bossHitPulses ?? 0) === 0 &&
      window.__GAME_DEBUG__?.bossPhaseAura === false,
    undefined,
    { timeout: 5000 }
  );
  expect(errors).toEqual([]);
});

test('Nivel 2 — el barrido se telegrafía y R limpia el aviso', async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console.error: ${message.text()}`);
  });

  await reachBossTwoArena(page);
  await page.waitForFunction(() => window.__GAME_DEBUG__?.bossState === 'telegraph_sweep', undefined, {
    timeout: 12000
  });
  const warned = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
  expect(warned.bossWarning).toBe('⚠ ¡BARRIDO EN EL SUELO!');
  expect(warned.hudNoticeText).toBe('⚠ ¡BARRIDO EN EL SUELO!');

  await page.waitForFunction(() => window.__GAME_DEBUG__?.bossState === 'sweep_floor', undefined, {
    timeout: 2000
  });

  await page.keyboard.press('KeyR');
  await page.waitForFunction(
    () =>
      window.__GAME_DEBUG__?.scene === 'LevelScene' &&
      window.__GAME_DEBUG__?.levelId === 'derechos_reales' &&
      window.__GAME_DEBUG__?.bossActive === false &&
      window.__GAME_DEBUG__?.bossState === 'idle' &&
      window.__GAME_DEBUG__?.bossWarning !== '⚠ ¡BARRIDO EN EL SUELO!',
    undefined,
    { timeout: 5000 }
  );
  expect(errors).toEqual([]);
});

test('Nivel 2 — el impacto deja salpicadura y R limpia los efectos de tinta', async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console.error: ${message.text()}`);
  });

  await reachBossTwoArena(page);
  await page.waitForFunction(() => window.__GAME_DEBUG__?.bossTelegraphActive === true, undefined, {
    timeout: 6000
  });
  await page.waitForFunction(() => (window.__GAME_DEBUG__?.bossInkPuddles ?? 0) >= 1, undefined, {
    timeout: 6000
  });
  await page.waitForFunction(() => (window.__GAME_DEBUG__?.bossInkFx ?? 0) >= 3, undefined, {
    timeout: 2000
  });

  await page.keyboard.press('KeyR');
  await page.waitForFunction(
    () =>
      window.__GAME_DEBUG__?.scene === 'LevelScene' &&
      window.__GAME_DEBUG__?.levelId === 'derechos_reales' &&
      window.__GAME_DEBUG__?.bossActive === false &&
      (window.__GAME_DEBUG__?.bossInkPuddles ?? 0) === 0 &&
      (window.__GAME_DEBUG__?.bossInkFx ?? 0) === 0,
    undefined,
    { timeout: 5000 }
  );
  expect(errors).toEqual([]);
});

test('Nivel 2 — el Folio Verde enlaza el escudo y el bloqueo rebota', async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console.error: ${message.text()}`);
  });

  await reachBossTwoArena(page);
  const floorDeadline = Date.now() + 4000;
  while (Date.now() < floorDeadline) {
    const falling = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    if (falling.playerY >= 450) break;
    await page.waitForTimeout(80);
  }

  let dodgedSlam = false;
  await page.keyboard.down('KeyJ');
  const phaseDeadline = Date.now() + 22000;
  while (Date.now() < phaseDeadline) {
    const st = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    expect(st.status).not.toBe('defeat');
    if (st.bossShielded) break;
    if (st.bossState === 'telegraph_slam' && !dodgedSlam) {
      dodgedSlam = true;
      const moveKey = st.playerX > 1955 ? 'ArrowLeft' : 'ArrowRight';
      await page.keyboard.down(moveKey);
      await page.waitForTimeout(280);
      await page.keyboard.up(moveKey);
    } else if (st.bossState !== 'telegraph_slam' && st.bossState !== 'slamming') {
      dodgedSlam = false;
    }
    if (st.bossState === 'sweep_floor' && st.playerY >= 460) {
      await page.keyboard.press('Space');
    }
    await page.waitForTimeout(90);
  }

  const shielded = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
  expect(shielded.bossShielded).toBe(true);
  expect(shielded.bossFolioLink).toBe(true);
  expect(shielded.bossReshieldMs).toBe(0);
  expect(shielded.sealArenaTotalProps ?? 0).toBeGreaterThanOrEqual(10);
  expect(shielded.sealArenaDestroyedProps ?? 0).toBeGreaterThan(0);
  expect(shielded.sealRampageBursts ?? 0).toBeGreaterThan(0);
  const hpBefore = shielded.bossHp;
  const bouncesBefore = shielded.bossShieldBounces ?? 0;

  await page.waitForTimeout(500);
  await page.keyboard.up('KeyJ');
  const blocked = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
  expect(blocked.bossHp).toBe(hpBefore);
  expect(blocked.bossShieldBounces ?? 0).toBeGreaterThan(bouncesBefore);

  // Espera a que el pulpo revelado escale hacia una pared o el techo de la arena
  await page.waitForFunction(
    () => (window.__GAME_DEBUG__?.sealOctopusWallTransitions ?? 0) > 0,
    undefined,
    { timeout: 6000 }
  );

  await page.keyboard.press('KeyR');
  await page.waitForFunction(
    () =>
      window.__GAME_DEBUG__?.scene === 'LevelScene' &&
      window.__GAME_DEBUG__?.levelId === 'derechos_reales' &&
      window.__GAME_DEBUG__?.bossActive === false &&
      window.__GAME_DEBUG__?.bossFolioLink === false &&
      (window.__GAME_DEBUG__?.bossShieldBounces ?? 0) === 0 &&
      (window.__GAME_DEBUG__?.bossReshieldMs ?? 0) === 0 &&
      (window.__GAME_DEBUG__?.sealArenaDestroyedProps ?? 0) === 0 &&
      (window.__GAME_DEBUG__?.sealRampageBursts ?? 0) === 0 &&
      (window.__GAME_DEBUG__?.sealOctopusWallTransitions ?? 0) === 0 &&
      window.__GAME_DEBUG__?.sealOctopusSurface === 'floor',
    undefined,
    { timeout: 5000 }
  );
  expect(errors).toEqual([]);
});
