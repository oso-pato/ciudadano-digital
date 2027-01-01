import { expect, test, type Page } from '@playwright/test';
import type { GameDebugState } from '../src/types/game';
import { LocalStatsRepository } from '../src/stats/statsStore';
import { buildRunResult } from '../src/stats/runResult';

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear() {
      data.clear();
    },
    getItem(key: string) {
      return data.get(key) ?? null;
    },
    key(index: number) {
      return [...data.keys()][index] ?? null;
    },
    removeItem(key: string) {
      data.delete(key);
    },
    setItem(key: string, value: string) {
      data.set(key, String(value));
    }
  };
}

async function openMenu(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  await page.goto('/');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  await page.waitForFunction(() => window.__STATS__ !== undefined);
  return errors;
}

async function clickGame(page: Page, x: number, y: number): Promise<void> {
  const canvas = page.locator('canvas');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('canvas missing');
  await page.mouse.click(box.x + (x / 960) * box.width, box.y + (y / 540) * box.height);
}

async function fallToDefeat(page: Page): Promise<void> {
  await page.keyboard.press('Digit1');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'LevelScene');
  await page.keyboard.down('ArrowRight');
  const deadline = Date.now() + 20000;
  let released = false;
  try {
    while (Date.now() < deadline) {
      const st = await page.evaluate(() => window.__GAME_DEBUG__);
      if (st?.status === 'defeat') return;
      const x = st?.playerX ?? 0;
      if (!released && x >= 1640) {
        released = true;
        await page.keyboard.up('ArrowRight');
      } else if (released && x > 1730) {
        await page.keyboard.down('ArrowLeft');
      } else if (released && x < 1660) {
        await page.keyboard.up('ArrowLeft');
        await page.keyboard.down('ArrowRight');
      } else if (released) {
        await page.keyboard.up('ArrowLeft');
        await page.keyboard.up('ArrowRight');
      }
      await page.waitForTimeout(50);
    }
    throw new Error('No se alcanzó la derrota del Nivel 1');
  } finally {
    await page.keyboard.up('ArrowRight');
    await page.keyboard.up('ArrowLeft');
  }
}

async function defeatBossOne(page: Page): Promise<GameDebugState> {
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
      await page.waitForTimeout(220);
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
  await page.waitForFunction(() => window.__GAME_DEBUG__?.bossIntroActive === false && window.__GAME_DEBUG__.bossActive);
  await page.keyboard.down('ArrowRight');
  await page.keyboard.press('Space');
  await page.waitForTimeout(380);
  await page.keyboard.up('ArrowRight');

  const bossDeadline = Date.now() + 34000;
  let tick = 0;
  while (Date.now() < bossDeadline) {
    const st = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
    if (st.status === 'victory') {
      await page.keyboard.up('KeyJ');
      return st;
    }
    if (st.status === 'defeat') {
      await page.keyboard.up('KeyJ');
      await page.keyboard.press('KeyR');
      await page.waitForTimeout(220);
      return defeatBossOne(page);
    }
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
    } else if (tick % 14 === 0) {
      await page.keyboard.press('Space');
    }
    tick += 1;
    await page.waitForTimeout(70);
  }
  await page.keyboard.up('KeyJ');
  throw new Error('No se alcanzó la victoria del Nivel 1');
}

test.describe('ST5 · Resumen post-partida con comparativa y consejos', () => {
  test('calcula delta, puesto, medalla y sugerencia tras una victoria', () => {
    const repo = new LocalStatsRepository(memoryStorage());
    repo.recordRun({
      levelId: 'impuestos',
      difficulty: 'normal',
      elapsedMs: 50840,
      outcome: 'victory',
      tokens: 2,
      deaths: 0,
      recordedAt: 10
    });
    repo.recordRun({
      levelId: 'impuestos',
      difficulty: 'normal',
      elapsedMs: 50000,
      outcome: 'victory',
      tokens: 3,
      deaths: 0,
      recordedAt: 20
    });
    const faster = buildRunResult(
      { levelId: 'impuestos', status: 'victory', elapsedMs: 50000, tokensCollected: 3 },
      repo,
      'normal'
    );
    expect(faster?.deltaLabel).toBe('-0.84s NUEVO RÉCORD');
    expect(faster?.rank).toBe(1);
    expect(faster?.isNewRecord).toBe(true);
    expect(faster?.medalGapMs).toBeGreaterThan(0);
    expect(faster?.tip ?? '').toMatch(/récord|Oro|medalla|faltan/i);

    repo.recordRun({
      levelId: 'impuestos',
      difficulty: 'normal',
      elapsedMs: 51200,
      outcome: 'victory',
      tokens: 1,
      deaths: 1,
      recordedAt: 30
    });
    const slower = buildRunResult(
      { levelId: 'impuestos', status: 'victory', elapsedMs: 51200, tokensCollected: 1 },
      repo,
      'normal'
    );
    expect(slower?.deltaLabel).toBe('+1.20s');
    expect(slower?.rank).toBe(3);
    expect(slower?.previousBestMs).toBe(50000);
    expect(slower?.tip ?? '').toContain('1.20s');
  });

  test('en derrota y Run Completo arma la sugerencia y el filtro del ranking', () => {
    const repo = new LocalStatsRepository(memoryStorage());
    repo.recordRun({
      levelId: 'impuestos',
      difficulty: 'normal',
      elapsedMs: 25000,
      outcome: 'victory',
      recordedAt: 10
    });
    repo.recordRun({
      levelId: 'impuestos',
      difficulty: 'normal',
      elapsedMs: 8000,
      outcome: 'defeat',
      deaths: 5,
      recordedAt: 20
    });
    const defeat = buildRunResult(
      { levelId: 'impuestos', status: 'defeat', elapsedMs: 8000 },
      repo,
      'normal'
    );
    expect(defeat?.rank).toBeNull();
    expect(defeat?.deltaLabel).toContain('25.00s');
    expect(defeat?.tip ?? '').toContain('no cerraste el trámite');

    repo.recordRun({
      levelId: 'fullRun',
      difficulty: 'normal',
      elapsedMs: 120000,
      outcome: 'victory',
      recordedAt: 30
    });
    const full = buildRunResult(
      {
        levelId: 'impuestos',
        status: 'victory',
        elapsedMs: 30000,
        fullRun: true,
        fullRunCompleted: true,
        fullRunTotalMs: 120000
      },
      repo,
      'normal'
    );
    expect(full?.levelId).toBe('fullRun');
    expect(full?.deltaLabel).toBe('PRIMER RÉCORD');
    expect(full?.rank).toBe(1);
  });

  test('la derrota muestra el resumen, abre el ranking con T o el botón y R lo limpia', async ({ page }) => {
    const errors = await openMenu(page);
    await page.evaluate(() => {
      window.__STATS__?.recordRun({
        levelId: 'impuestos',
        difficulty: 'normal',
        elapsedMs: 25000,
        outcome: 'victory',
        tokens: 2,
        deaths: 0
      });
    });
    await fallToDefeat(page);
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.statsResultTip ?? '').length > 0);
    const defeat = await page.evaluate(() => ({
      tip: window.__GAME_DEBUG__?.statsResultTip ?? '',
      delta: window.__GAME_DEBUG__?.statsResultDelta ?? '',
      rank: window.__GAME_DEBUG__?.statsRank ?? null
    }));
    expect(defeat.tip).toContain('no cerraste el trámite');
    expect(defeat.delta).toContain('25.00s');
    expect(defeat.rank).toBeNull();

    await page.keyboard.press('KeyT');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'StatsScene');
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.statsLevel)).toBe('impuestos');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');

    await fallToDefeat(page);
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.statsResultTip ?? '').length > 0);
    await clickGame(page, 480, 388);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'StatsScene');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');

    await fallToDefeat(page);
    await page.keyboard.press('KeyR');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.status === 'playing');
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.statsResultTip ?? '')).toBe('');
    expect(errors).toEqual([]);
  });

  test('la victoria publica delta, puesto y consejo y no emite errores', async ({ page }) => {
    test.setTimeout(90_000);
    const errors = await openMenu(page);
    await page.evaluate(() => {
      window.__STATS__?.recordRun({
        levelId: 'impuestos',
        difficulty: 'normal',
        elapsedMs: 90000,
        outcome: 'victory',
        tokens: 0,
        deaths: 0
      });
    });
    await page.keyboard.press('Digit1');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'LevelScene');
    const victory = await defeatBossOne(page);
    expect(victory.status).toBe('victory');
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.statsRank ?? 0) >= 1);
    const result = await page.evaluate(() => ({
      rank: window.__GAME_DEBUG__?.statsRank ?? null,
      delta: window.__GAME_DEBUG__?.statsResultDelta ?? '',
      gap: window.__GAME_DEBUG__?.statsMedalGapMs ?? null,
      tip: window.__GAME_DEBUG__?.statsResultTip ?? '',
      elapsed: window.__GAME_DEBUG__?.elapsedMs ?? 0
    }));
    expect(result.rank).toBe(1);
    expect(result.delta).toMatch(/NUEVO RÉCORD|PRIMER RÉCORD/);
    expect(result.tip.length).toBeGreaterThan(8);
    expect(result.elapsed).toBeLessThan(90000);
    if (result.gap !== null) expect(result.gap).toBeGreaterThanOrEqual(0);
    expect(errors).toEqual([]);
  });
});
