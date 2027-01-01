import { expect, test, type Page } from '@playwright/test';
import { LocalStatsRepository } from '../src/stats/statsStore';
import { exportStatsBackup, importStatsBackup, parseStatsBackup } from '../src/stats/statsBackup';
import {
  LocalLeaderboardProvider,
  RemoteLeaderboardStub,
  mergeLeaderboards
} from '../src/stats/leaderboardProvider';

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

test.describe('ST6 · Exportar/importar datos y adaptador de ranking', () => {
  test('valida el contrato Zod y mezcla el ranking local con el stub remoto', () => {
    const repo = new LocalStatsRepository(memoryStorage());
    repo.setAlias('Ana');
    repo.recordRun({
      levelId: 'impuestos',
      difficulty: 'normal',
      elapsedMs: 25000,
      outcome: 'victory',
      recordedAt: 10
    });
    const json = exportStatsBackup(repo);
    expect(parseStatsBackup(json).ok).toBe(true);
    expect(parseStatsBackup('{no-json').ok).toBe(false);
    expect(parseStatsBackup(JSON.stringify({ version: 2, alias: 'X', runs: [] })).ok).toBe(false);

    const local = new LocalLeaderboardProvider(repo);
    const remote = new RemoteLeaderboardStub();
    expect(remote.kind).toBe('remote-stub');
    expect(remote.network).toBe(false);
    expect(remote.label).toMatch(/sin red/i);
    expect(remote.listTop('impuestos', 'normal')).toEqual([]);
    const merged = mergeLeaderboards(
      local.listTop('impuestos', 'normal'),
      remote.listTop('impuestos', 'normal')
    );
    expect(merged[0]?.elapsedMs).toBe(25000);
    expect(merged[0]?.rank).toBe(1);
  });

  test('un respaldo inválido no corrompe los datos existentes', () => {
    const repo = new LocalStatsRepository(memoryStorage());
    repo.recordRun({
      levelId: 'impuestos',
      difficulty: 'normal',
      elapsedMs: 25000,
      outcome: 'victory',
      recordedAt: 10
    });
    const before = repo.load();
    const failed = importStatsBackup(repo, '{"version":1,"alias":"Hack","runs":[{"id":1}]}');
    expect(failed.ok).toBe(false);
    expect(repo.load()).toEqual(before);
    expect(repo.getTopTimes('impuestos', 'normal')[0]?.elapsedMs).toBe(25000);
  });

  test('exporta, importa un JSON válido y rechaza uno inválido desde Ranking', async ({ page }) => {
    const errors = await openMenu(page);
    await page.evaluate(() => {
      window.__STATS__?.setAlias('Ana');
      window.__STATS__?.recordRun({
        levelId: 'impuestos',
        difficulty: 'normal',
        elapsedMs: 25000,
        outcome: 'victory',
        tokens: 2,
        deaths: 0,
        recordedAt: 10
      });
    });
    await page.keyboard.press('KeyT');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'StatsScene');
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.statsRemoteStub ?? '')).toMatch(/sin red/i);

    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.statsBackupStatus === 'Respaldo exportado.');
    const exported = await page.evaluate(() => window.__GAME_DEBUG__?.statsLastExport ?? '');
    expect(exported).toContain('"alias": "Ana"');
    expect(exported).toContain('"elapsedMs": 25000');

    await page.evaluate(() => {
      window.__STATS__?.setAlias('Otra');
      window.__STATS__?.recordRun({
        levelId: 'impuestos',
        difficulty: 'normal',
        elapsedMs: 40000,
        outcome: 'victory',
        recordedAt: 20
      });
    });

    page.once('dialog', (dialog) => {
      void dialog.accept('{esto no es json');
    });
    await page.keyboard.press('KeyI');
    await page.waitForFunction(() => (window.__GAME_DEBUG__?.statsBackupStatus ?? '').includes('JSON'));
    expect(await page.evaluate(() => window.__STATS__?.getAlias())).toBe('Otra');
    expect(await page.evaluate(() => window.__STATS__?.getTopTimes('impuestos', 'normal')[0]?.elapsedMs)).toBe(25000);

    page.once('dialog', (dialog) => {
      void dialog.accept(exported);
    });
    await clickGame(page, 290, 500);
    await page.waitForFunction(() => window.__GAME_DEBUG__?.statsBackupStatus === 'Respaldo importado.');
    expect(await page.evaluate(() => window.__STATS__?.getAlias())).toBe('Ana');
    expect(await page.evaluate(() => window.__STATS__?.load().runs.length)).toBe(1);
    expect(await page.evaluate(() => window.__GAME_DEBUG__?.statsTopMs)).toBe(25000);
    expect(errors).toEqual([]);
  });
});
