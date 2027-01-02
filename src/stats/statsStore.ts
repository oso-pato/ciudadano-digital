import { parseDifficulty } from './difficulty';
import { hydrateSelectedDifficulty } from './difficultyStore';
import { applyLegacyMigration } from './statsMigrate';
import {
  STATS_ALIAS_MAX,
  STATS_DEFAULT_ALIAS,
  STATS_MAX_RUNS,
  STATS_STORAGE_KEY,
  STATS_TOP_N,
  type BestTimeEntry,
  type PlayerStatsSummary,
  type RunInput,
  type RunRecord,
  type StatsQuery,
  type StatsRepository,
  type StatsSnapshot
} from './statsTypes';

function emptySnapshot(): StatsSnapshot {
  return {
    version: 1,
    alias: STATS_DEFAULT_ALIAS,
    runs: [],
    currentStreak: 0,
    bestStreak: 0,
    legacyMigrated: false
  };
}

function sanitizeAlias(alias: string): string {
  const trimmed = alias.trim().slice(0, STATS_ALIAS_MAX);
  return trimmed.length > 0 ? trimmed : STATS_DEFAULT_ALIAS;
}

function isRunRecord(value: unknown): value is RunRecord {
  if (!value || typeof value !== 'object') return false;
  const run = value as RunRecord;
  return (
    typeof run.id === 'string' &&
    typeof run.levelId === 'string' &&
    parseDifficulty(run.difficulty) === run.difficulty &&
    typeof run.elapsedMs === 'number' &&
    Number.isFinite(run.elapsedMs) &&
    (run.outcome === 'victory' || run.outcome === 'defeat' || run.outcome === 'abort') &&
    typeof run.tokens === 'number' &&
    typeof run.deaths === 'number' &&
    typeof run.recordedAt === 'number'
  );
}

function parseSnapshot(raw: string | null): StatsSnapshot {
  if (!raw) return emptySnapshot();
  try {
    const parsed = JSON.parse(raw) as Partial<StatsSnapshot>;
    if (parsed.version !== 1 || !Array.isArray(parsed.runs)) return emptySnapshot();
    return sanitizeStatsSnapshot({
      version: 1,
      alias: typeof parsed.alias === 'string' ? parsed.alias : STATS_DEFAULT_ALIAS,
      runs: parsed.runs.filter(isRunRecord),
      currentStreak: Number(parsed.currentStreak),
      bestStreak: Number(parsed.bestStreak),
      legacyMigrated: parsed.legacyMigrated === true
    });
  } catch {
    return emptySnapshot();
  }
}

function nextRunId(recordedAt: number): string {
  return `run-${recordedAt}-${Math.random().toString(36).slice(2, 8)}`;
}

function trimRuns(runs: RunRecord[]): RunRecord[] {
  return runs.length <= STATS_MAX_RUNS ? runs : runs.slice(runs.length - STATS_MAX_RUNS);
}

function capStreak(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(STATS_MAX_RUNS, Math.max(0, Math.round(value)));
}

export function sanitizeStatsSnapshot(snapshot: StatsSnapshot): StatsSnapshot {
  return {
    version: 1,
    alias: sanitizeAlias(snapshot.alias),
    runs: trimRuns(snapshot.runs.filter(isRunRecord)),
    currentStreak: capStreak(snapshot.currentStreak),
    bestStreak: capStreak(snapshot.bestStreak),
    legacyMigrated: snapshot.legacyMigrated === true
  };
}

export class LocalStatsRepository implements StatsRepository {
  public readonly kind = 'local' as const;

  public constructor(private readonly storage: Storage) {}

  public load(): StatsSnapshot {
    try {
      return parseSnapshot(this.storage.getItem(STATS_STORAGE_KEY));
    } catch {
      return emptySnapshot();
    }
  }

  public save(snapshot: StatsSnapshot): void {
    try {
      this.storage.setItem(STATS_STORAGE_KEY, JSON.stringify(sanitizeStatsSnapshot(snapshot)));
    } catch {
      // localStorage lleno o bloqueado: el juego sigue sin persistir.
    }
  }

  public getAlias(): string {
    return this.load().alias;
  }

  public setAlias(alias: string): StatsSnapshot {
    const snapshot = { ...this.load(), alias: sanitizeAlias(alias) };
    this.save(snapshot);
    return snapshot;
  }

  public recordRun(input: RunInput): StatsSnapshot {
    const snapshot = this.load();
    const recordedAt = input.recordedAt ?? Date.now();
    const run: RunRecord = {
      id: nextRunId(recordedAt),
      levelId: input.levelId,
      difficulty: parseDifficulty(input.difficulty),
      elapsedMs: Math.max(0, Math.round(input.elapsedMs)),
      outcome: input.outcome,
      tokens: Math.max(0, Math.round(input.tokens ?? 0)),
      deaths: Math.max(0, Math.round(input.deaths ?? 0)),
      maxProgressPct: input.maxProgressPct, farthestX: input.farthestX, farthestY: input.farthestY,
      recordedAt
    };
    const currentStreak = run.outcome === 'victory' ? snapshot.currentStreak + 1 : 0;
    const next: StatsSnapshot = sanitizeStatsSnapshot({
      ...snapshot,
      runs: [...snapshot.runs, run],
      currentStreak,
      bestStreak: Math.max(snapshot.bestStreak, currentStreak)
    });
    this.save(next);
    return next;
  }

  public getTopTimes(levelId: RunRecord['levelId'], difficulty: RunRecord['difficulty'], limit = STATS_TOP_N): BestTimeEntry[] {
    const snapshot = this.load();
    const cap = Math.max(1, Math.min(STATS_TOP_N, Math.round(limit)));
    return snapshot.runs
      .filter((run) => run.outcome === 'victory' && run.levelId === levelId && run.difficulty === difficulty)
      .sort((a, b) => a.elapsedMs - b.elapsedMs || a.recordedAt - b.recordedAt)
      .slice(0, cap)
      .map((run, index) => ({
        rank: index + 1,
        elapsedMs: run.elapsedMs,
        recordedAt: run.recordedAt,
        runId: run.id,
        playerAlias: snapshot.alias,
        difficulty: run.difficulty,
        levelId: run.levelId
      }));
  }

  public getSummary(query: StatsQuery = {}): PlayerStatsSummary {
    const snapshot = this.load();
    const runs = snapshot.runs.filter((run) => {
      if (query.levelId && run.levelId !== query.levelId) return false;
      if (query.difficulty && run.difficulty !== query.difficulty) return false;
      return true;
    });
    return {
      alias: snapshot.alias,
      attempts: runs.length,
      victories: runs.filter((run) => run.outcome === 'victory').length,
      defeats: runs.filter((run) => run.outcome === 'defeat').length,
      deaths: runs.reduce((sum, run) => sum + run.deaths, 0),
      tokens: runs.reduce((sum, run) => sum + run.tokens, 0),
      currentStreak: snapshot.currentStreak,
      bestStreak: snapshot.bestStreak,
      totalPlayMs: runs.reduce((sum, run) => sum + run.elapsedMs, 0)
    };
  }

  public migrateLegacy(): StatsSnapshot {
    const migrated = sanitizeStatsSnapshot(applyLegacyMigration(this.load(), this.storage));
    this.save(migrated);
    return migrated;
  }
}

let localRepo: LocalStatsRepository | null = null;

export function getLocalStatsRepository(storage: Storage = window.localStorage): LocalStatsRepository {
  if (!localRepo) localRepo = new LocalStatsRepository(storage);
  return localRepo;
}

export function bootStats(): LocalStatsRepository {
  const repo = getLocalStatsRepository();
  repo.migrateLegacy();
  hydrateSelectedDifficulty();
  window.__STATS__ = repo;
  return repo;
}

declare global {
  interface Window {
    __STATS__?: StatsRepository;
  }
}
