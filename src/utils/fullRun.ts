import { LEVEL_ORDER, LEVELS } from '../data/levels';
import type { LevelId, TargetTimes } from '../types/game';

const FULL_RUN_STORAGE_KEY = 'ciudadano_digital_best_full_run';

export const FULL_RUN_AUTO_ADVANCE_MS = 2200;

export interface LevelSceneData {
  levelId?: LevelId;
  fullRun?: boolean;
  priorTokens?: number;
  accumulatedMs?: number;
}

export function buildRestartData(levelId: LevelId, fullRun: boolean): LevelSceneData {
  return fullRun
    ? { levelId: LEVEL_ORDER[0], fullRun: true, accumulatedMs: 0 }
    : { levelId, fullRun: false, accumulatedMs: 0 };
}

export function buildNextLevelData(
  levelId: LevelId,
  fullRun: boolean,
  totalMs: number
): LevelSceneData | null {
  const nextId = getNextLevelId(levelId);
  if (!nextId) return null;
  return fullRun
    ? { levelId: nextId, fullRun: true, accumulatedMs: totalMs }
    : { levelId: nextId, fullRun: false, accumulatedMs: 0 };
}

export function getFullRunTargetTimes(): TargetTimes {
  return LEVEL_ORDER.reduce<TargetTimes>(
    (acc, id) => {
      const t = LEVELS[id].targetTimes;
      return {
        goldMs: acc.goldMs + t.goldMs,
        silverMs: acc.silverMs + t.silverMs,
        bronzeMs: acc.bronzeMs + t.bronzeMs
      };
    },
    { goldMs: 0, silverMs: 0, bronzeMs: 0 }
  );
}

export function getNextLevelId(levelId: LevelId): LevelId | null {
  const idx = LEVEL_ORDER.indexOf(levelId);
  if (idx < 0 || idx + 1 >= LEVEL_ORDER.length) return null;
  return LEVEL_ORDER[idx + 1] ?? null;
}

export function getStageIndex(levelId: LevelId): number {
  const idx = LEVEL_ORDER.indexOf(levelId);
  return idx >= 0 ? idx : 0;
}

export function getBestFullRunMs(): number | null {
  try {
    const raw = window.localStorage.getItem(FULL_RUN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function saveBestFullRunMs(totalMs: number): boolean {
  try {
    const current = getBestFullRunMs();
    if (current === null || totalMs < current) {
      window.localStorage.setItem(FULL_RUN_STORAGE_KEY, String(Math.round(totalMs)));
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
