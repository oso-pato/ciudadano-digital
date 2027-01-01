import type { LevelId } from '../types/game';
import type { DifficultyId } from './difficulty';

export type StatsLevelKey = LevelId | 'fullRun';

export type RunOutcome = 'victory' | 'defeat' | 'abort';

interface RunProgress {
  maxProgressPct?: number;
  farthestX?: number;
  farthestY?: number;
}

export interface RunRecord extends RunProgress {
  id: string;
  levelId: StatsLevelKey;
  difficulty: DifficultyId;
  elapsedMs: number;
  outcome: RunOutcome;
  tokens: number;
  deaths: number;
  recordedAt: number;
  migrated?: boolean;
}

export interface RunInput extends RunProgress {
  levelId: StatsLevelKey;
  difficulty: DifficultyId;
  elapsedMs: number;
  outcome: RunOutcome;
  tokens?: number;
  deaths?: number;
  recordedAt?: number;
}

export interface BestTimeEntry {
  rank: number;
  elapsedMs: number;
  recordedAt: number;
  runId: string;
  playerAlias: string;
  difficulty: DifficultyId;
  levelId: StatsLevelKey;
}

export interface PlayerStatsSummary {
  alias: string;
  attempts: number;
  victories: number;
  defeats: number;
  deaths: number;
  tokens: number;
  currentStreak: number;
  bestStreak: number;
  totalPlayMs: number;
}

export interface StatsSnapshot {
  version: 1;
  alias: string;
  runs: RunRecord[];
  currentStreak: number;
  bestStreak: number;
  legacyMigrated: boolean;
}

export interface StatsQuery {
  levelId?: StatsLevelKey;
  difficulty?: DifficultyId;
}

/**
 * Contrato de persistencia. La implementación local usa localStorage.
 * Un adaptador remoto futuro puede cumplir la misma interfaz sin cambiar el juego.
 */
export interface StatsRepository {
  readonly kind: 'local' | 'remote';
  load(): StatsSnapshot;
  save(snapshot: StatsSnapshot): void;
  getAlias(): string;
  setAlias(alias: string): StatsSnapshot;
  recordRun(input: RunInput): StatsSnapshot;
  getTopTimes(levelId: StatsLevelKey, difficulty: DifficultyId, limit?: number): BestTimeEntry[];
  getSummary(query?: StatsQuery): PlayerStatsSummary;
  migrateLegacy(): StatsSnapshot;
  pullRemote?(): Promise<StatsSnapshot | null>;
  pushRemote?(snapshot: StatsSnapshot): Promise<void>;
}

export const STATS_STORAGE_KEY = 'ciudadano_digital_stats_v1';
export const STATS_TOP_N = 10;
export const STATS_MAX_RUNS = 200;
export const STATS_DEFAULT_ALIAS = 'Ciudadano';
export const STATS_ALIAS_MAX = 16;
export const LEGACY_BEST_PREFIX = 'ciudadano_digital_best_';
export const LEGACY_FULL_RUN_KEY = 'ciudadano_digital_best_full_run';
