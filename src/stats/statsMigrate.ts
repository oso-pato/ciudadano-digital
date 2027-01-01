import {
  LEGACY_BEST_PREFIX,
  LEGACY_FULL_RUN_KEY,
  type RunRecord,
  type StatsLevelKey,
  type StatsSnapshot
} from './statsTypes';

function readPositiveMs(raw: string | null): number | null {
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : null;
}

function listLegacyBests(storage: Storage): Array<{ levelId: StatsLevelKey; elapsedMs: number }> {
  const found: Array<{ levelId: StatsLevelKey; elapsedMs: number }> = [];
  const fullRunMs = readPositiveMs(storage.getItem(LEGACY_FULL_RUN_KEY));
  if (fullRunMs !== null) found.push({ levelId: 'fullRun', elapsedMs: fullRunMs });

  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (!key || !key.startsWith(LEGACY_BEST_PREFIX) || key === LEGACY_FULL_RUN_KEY) continue;
    const levelId = key.slice(LEGACY_BEST_PREFIX.length);
    if (!levelId) continue;
    const elapsedMs = readPositiveMs(storage.getItem(key));
    if (elapsedMs !== null) found.push({ levelId, elapsedMs });
  }
  return found;
}

function alreadyMigrated(runs: RunRecord[], levelId: StatsLevelKey, elapsedMs: number): boolean {
  return runs.some(
    (run) =>
      run.migrated === true &&
      run.levelId === levelId &&
      run.difficulty === 'normal' &&
      run.elapsedMs === elapsedMs &&
      run.outcome === 'victory'
  );
}

export function applyLegacyMigration(snapshot: StatsSnapshot, storage: Storage): StatsSnapshot {
  const runs = [...snapshot.runs];
  let changed = false;
  for (const entry of listLegacyBests(storage)) {
    if (alreadyMigrated(runs, entry.levelId, entry.elapsedMs)) continue;
    runs.push({
      id: `legacy-${entry.levelId}-${entry.elapsedMs}`,
      levelId: entry.levelId,
      difficulty: 'normal',
      elapsedMs: entry.elapsedMs,
      outcome: 'victory',
      tokens: 0,
      deaths: 0,
      recordedAt: 0,
      migrated: true
    });
    changed = true;
  }
  if (!changed && snapshot.legacyMigrated) return snapshot;
  return { ...snapshot, runs, legacyMigrated: true };
}
