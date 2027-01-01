import { expect, test, type Page } from '@playwright/test';
import {
  DEFAULT_DIFFICULTY,
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  parseDifficulty,
  scaleDamage,
  scaleTargetTimes
} from '../src/stats/difficulty';
import { STATS_STORAGE_KEY, STATS_TOP_N } from '../src/stats/statsTypes';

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

test.describe('ST1 · Contratos de estadísticas y dificultad', () => {
  test('define dificultades data-driven y escala metas y daño', () => {
    expect(DIFFICULTY_ORDER).toEqual(['normal', 'dificil', 'experto']);
    expect(DEFAULT_DIFFICULTY).toBe('normal');
    expect(DIFFICULTIES.normal.medalTimeMul).toBe(1);
    expect(DIFFICULTIES.dificil.damageMul).toBeGreaterThan(DIFFICULTIES.normal.damageMul);
    expect(DIFFICULTIES.experto.medalTimeMul).toBeLessThan(DIFFICULTIES.dificil.medalTimeMul);
    expect(parseDifficulty('nope')).toBe('normal');
    expect(scaleTargetTimes({ goldMs: 10000, silverMs: 20000, bronzeMs: 30000 }, 'dificil')).toEqual({
      goldMs: 9000,
      silverMs: 18000,
      bronzeMs: 27000
    });
    expect(scaleDamage(2, 'experto')).toBe(3);
  });

  test('migra récords antiguos, registra runs y persiste alias y top-N', async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem('ciudadano_digital_best_impuestos', '12345');
      window.localStorage.setItem('ciudadano_digital_best_full_run', '88000');
    });
    const errors = await openMenu(page);

    const migrated = await page.evaluate(() => {
      const stats = window.__STATS__;
      if (!stats) throw new Error('stats missing');
      return {
        impuestos: stats.getTopTimes('impuestos', 'normal'),
        fullRun: stats.getTopTimes('fullRun', 'normal'),
        legacyStillThere: window.localStorage.getItem('ciudadano_digital_best_impuestos')
      };
    });
    expect(migrated.impuestos[0]?.elapsedMs).toBe(12345);
    expect(migrated.fullRun[0]?.elapsedMs).toBe(88000);
    expect(migrated.legacyStillThere).toBe('12345');

    const recorded = await page.evaluate(() => {
      const stats = window.__STATS__;
      if (!stats) throw new Error('stats missing');
      stats.setAlias('  Ana Digital  ');
      stats.recordRun({
        levelId: 'impuestos',
        difficulty: 'normal',
        elapsedMs: 15000,
        outcome: 'victory',
        tokens: 2,
        deaths: 1,
        recordedAt: 10
      });
      stats.recordRun({
        levelId: 'impuestos',
        difficulty: 'dificil',
        elapsedMs: 11000,
        outcome: 'victory',
        tokens: 1,
        deaths: 0,
        recordedAt: 20
      });
      stats.recordRun({
        levelId: 'impuestos',
        difficulty: 'normal',
        elapsedMs: 9000,
        outcome: 'defeat',
        tokens: 0,
        deaths: 2,
        recordedAt: 30
      });
      stats.recordRun({
        levelId: 'impuestos',
        difficulty: 'normal',
        elapsedMs: 10000,
        outcome: 'victory',
        tokens: 3,
        deaths: 0,
        recordedAt: 40
      });
      return {
        alias: stats.getAlias(),
        topNormal: stats.getTopTimes('impuestos', 'normal'),
        topHard: stats.getTopTimes('impuestos', 'dificil'),
        summary: stats.getSummary({ levelId: 'impuestos' })
      };
    });

    expect(recorded.alias).toBe('Ana Digital');
    expect(recorded.topNormal.map((entry) => entry.elapsedMs)).toEqual([10000, 12345, 15000]);
    expect(recorded.topHard).toHaveLength(1);
    expect(recorded.topHard[0]?.elapsedMs).toBe(11000);
    expect(recorded.summary.attempts).toBe(5);
    expect(recorded.summary.victories).toBe(4);
    expect(recorded.summary.defeats).toBe(1);
    expect(recorded.summary.tokens).toBe(6);
    expect(recorded.summary.deaths).toBe(3);
    expect(recorded.summary.currentStreak).toBe(1);
    expect(recorded.summary.bestStreak).toBe(2);

    await page.reload();
    await page.waitForFunction(() => window.__STATS__ !== undefined);
    const persisted = await page.evaluate(() => {
      const stats = window.__STATS__;
      if (!stats) throw new Error('stats missing');
      return {
        alias: stats.getAlias(),
        best: stats.getTopTimes('impuestos', 'normal')[0]?.elapsedMs,
        raw: window.localStorage.getItem('ciudadano_digital_stats_v1')
      };
    });
    expect(persisted.alias).toBe('Ana Digital');
    expect(persisted.best).toBe(10000);
    expect(persisted.raw).toContain('"version":1');
    expect(errors).toEqual([]);
  });

  test('acota el top-N, ignora JSON corrupto y no mezcla dificultades', async ({ page }) => {
    const errors = await openMenu(page);
    const result = await page.evaluate((topN) => {
      const stats = window.__STATS__;
      if (!stats) throw new Error('stats missing');
      for (let i = 0; i < 12; i += 1) {
        stats.recordRun({
          levelId: 'transito',
          difficulty: 'experto',
          elapsedMs: 20000 - i * 100,
          outcome: 'victory',
          recordedAt: 1000 + i
        });
      }
      stats.recordRun({
        levelId: 'transito',
        difficulty: 'normal',
        elapsedMs: 5000,
        outcome: 'victory',
        recordedAt: 2000
      });
      const top = stats.getTopTimes('transito', 'experto');
      const normalBest = stats.getTopTimes('transito', 'normal')[0]?.elapsedMs;
      window.localStorage.setItem('ciudadano_digital_stats_v1', '{no-json');
      const recovered = stats.load();
      return {
        top,
        normalBest,
        recoveredRuns: recovered.runs.length,
        topN
      };
    }, STATS_TOP_N);

    expect(result.top).toHaveLength(STATS_TOP_N);
    expect(result.top[0]?.elapsedMs).toBe(18900);
    expect(result.top.every((entry) => entry.difficulty === 'experto')).toBe(true);
    expect(result.normalBest).toBe(5000);
    expect(result.recoveredRuns).toBe(0);

    await page.addInitScript((key) => {
      window.localStorage.setItem(key, '{tampoco');
    }, STATS_STORAGE_KEY);
    await page.reload();
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
    const afterReload = await page.evaluate(() => window.__STATS__?.load().runs.length ?? -1);
    expect(afterReload).toBe(0);
    expect(errors).toEqual([]);
  });
});
