import { peekSelectedDifficulty } from './difficultyStore';
import { getLocalStatsRepository } from './statsStore';
import type { RunOutcome, StatsLevelKey } from './statsTypes';

export interface StatsAttemptSnapshot {
  levelId: StatsLevelKey;
  elapsedMs: number;
  tokens: number;
  deaths: number;
  fullRun?: boolean;
  fullRunTotalMs?: number;
}

type SnapshotReader = () => StatsAttemptSnapshot;

let attemptOpen = false;
let readSnapshot: SnapshotReader | null = null;

function statsReady(): boolean {
  return typeof window !== 'undefined' && window.__STATS__ !== undefined;
}

export function getStatsRunsCount(): number {
  if (!statsReady()) return 0;
  return getLocalStatsRepository().load().runs.length;
}

export function beginStatsAttempt(reader: SnapshotReader): void {
  if (!statsReady()) return;
  if (attemptOpen) finishStatsAttempt('abort');
  attemptOpen = true;
  readSnapshot = reader;
}

export function finishStatsAttempt(outcome: RunOutcome): void {
  if (!statsReady() || !attemptOpen || !readSnapshot) return;
  const snap = readSnapshot();
  const difficulty = peekSelectedDifficulty();
  getLocalStatsRepository().recordRun({
    levelId: snap.levelId,
    difficulty,
    elapsedMs: snap.elapsedMs,
    outcome,
    tokens: snap.tokens,
    deaths: snap.deaths
  });
  attemptOpen = false;
  readSnapshot = null;
  if (snap.fullRun && outcome === 'defeat') {
    finishFullRunAttempt('defeat', snap.fullRunTotalMs ?? snap.elapsedMs);
  }
}

export function finishFullRunAttempt(outcome: RunOutcome, totalMs: number): void {
  if (!statsReady()) return;
  getLocalStatsRepository().recordRun({
    levelId: 'fullRun',
    difficulty: peekSelectedDifficulty(),
    elapsedMs: totalMs,
    outcome,
    tokens: 0,
    deaths: 0
  });
}

export function abortOpenStatsAttempt(): void {
  if (!attemptOpen || !readSnapshot) return;
  const snap = readSnapshot();
  finishStatsAttempt('abort');
  if (snap.fullRun) {
    finishFullRunAttempt('abort', snap.fullRunTotalMs ?? snap.elapsedMs);
  }
}

export function isStatsAttemptOpen(): boolean {
  return attemptOpen;
}
