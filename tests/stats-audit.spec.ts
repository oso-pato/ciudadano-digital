import { expect, test, type Page } from '@playwright/test';
import { LocalStatsRepository } from '../src/stats/statsStore';
import { STATS_MAX_RUNS, STATS_STORAGE_KEY, STATS_TOP_N } from '../src/stats/statsTypes';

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

test.describe('ST7 · Auditoría ST1–ST6 y pulido UX', () => {
  test('acota el historial, las rachas y el top-N al persistir', () => {
    const storage = memoryStorage();
    const repo = new LocalStatsRepository(storage);
    const overflow = {
      version: 1 as const,
      alias: 'Ana',
      runs: Array.from({ length: STATS_MAX_RUNS + 25 }, (_, index) => ({
        id: `run-${index}`,
        levelId: 'impuestos' as const,
        difficulty: 'normal' as const,
        elapsedMs: 20000 + index,
        outcome: 'victory' as const,
        tokens: 1,
        deaths: 0,
        recordedAt: index + 1
      })),
      currentStreak: 999,
      bestStreak: 999,
      legacyMigrated: true
    };
    repo.save(overflow);
    const stored = JSON.parse(storage.getItem(STATS_STORAGE_KEY) ?? '{}') as { runs: unknown[]; currentStreak: number };
    expect(stored.runs).toHaveLength(STATS_MAX_RUNS);
    expect(stored.currentStreak).toBe(STATS_MAX_RUNS);
    expect(repo.load().runs).toHaveLength(STATS_MAX_RUNS);
    expect(repo.load().bestStreak).toBe(STATS_MAX_RUNS);
    expect(repo.getTopTimes('impuestos', 'normal')).toHaveLength(STATS_TOP_N);

    for (let i = 0; i < 8; i += 1) {
      repo.recordRun({
        levelId: 'impuestos',
        difficulty: 'normal',
        elapsedMs: 15000 + i,
        outcome: 'victory',
        recordedAt: 10_000 + i
      });
    }
    expect(repo.load().runs.length).toBeLessThanOrEqual(STATS_MAX_RUNS);
    expect(repo.getTopTimes('impuestos', 'normal')[0]?.elapsedMs).toBe(15000);
  });

  test('el menú y el ranking se leen a 960×540 y 640×360 sin errores', async ({ page }) => {
    const errors = await openMenu(page);
    for (const viewport of [
      { width: 960, height: 540 },
      { width: 640, height: 360 }
    ]) {
      await page.setViewportSize(viewport);
      await page.waitForTimeout(120);
      expect(await page.evaluate(() => window.__GAME_DEBUG__?.scene)).toBe('MenuScene');
      await page.keyboard.press('KeyT');
      await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'StatsScene');
      expect(await page.evaluate(() => window.__GAME_DEBUG__?.statsRemoteStub ?? '')).toMatch(/sin red/i);
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
    }
    expect(errors).toEqual([]);
  });

  test('R y Esc limpian el intento y no duplican el registro al reiniciar', async ({ page }) => {
    const errors = await openMenu(page);
    await page.keyboard.press('Digit1');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'LevelScene');
    const before = await page.evaluate(() => window.__GAME_DEBUG__?.statsRunsCount ?? 0);

    await page.keyboard.press('KeyR');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.status === 'playing' && (window.__GAME_DEBUG__?.playerX ?? 999) < 160);
    const afterRestart = await page.evaluate(() => window.__GAME_DEBUG__?.statsRunsCount ?? 0);
    expect(afterRestart).toBe(before + 1);

    await page.keyboard.press('KeyR');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.status === 'playing' && (window.__GAME_DEBUG__?.playerX ?? 999) < 160);
    const afterSecond = await page.evaluate(() => window.__GAME_DEBUG__?.statsRunsCount ?? 0);
    expect(afterSecond).toBe(before + 2);

    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
    await page.keyboard.press('KeyT');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'StatsScene');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
    expect(errors).toEqual([]);
  });

  test('un historial inflado en localStorage se recorta al recargar', async ({ page }) => {
    await page.addInitScript(
      ({ key, maxRuns }) => {
        const runs = Array.from({ length: maxRuns + 40 }, (_, index) => ({
          id: `seed-${index}`,
          levelId: 'impuestos',
          difficulty: 'normal',
          elapsedMs: 18000 + index,
          outcome: 'victory',
          tokens: 0,
          deaths: 0,
          recordedAt: index + 1
        }));
        window.localStorage.setItem(
          key,
          JSON.stringify({
            version: 1,
            alias: 'Tope',
            runs,
            currentStreak: 400,
            bestStreak: 400,
            legacyMigrated: true
          })
        );
      },
      { key: STATS_STORAGE_KEY, maxRuns: STATS_MAX_RUNS }
    );
    const errors = await openMenu(page);
    const loaded = await page.evaluate(() => {
      const snapshot = window.__STATS__?.load();
      return {
        runs: snapshot?.runs.length ?? -1,
        streak: snapshot?.currentStreak ?? -1,
        top: window.__STATS__?.getTopTimes('impuestos', 'normal').length ?? -1
      };
    });
    expect(loaded.runs).toBe(STATS_MAX_RUNS);
    expect(loaded.streak).toBe(STATS_MAX_RUNS);
    expect(loaded.top).toBe(STATS_TOP_N);
    expect(errors).toEqual([]);
  });
});
