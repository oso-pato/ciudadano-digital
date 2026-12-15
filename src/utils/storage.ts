import type { LevelId } from '../types/game';

const STORAGE_PREFIX = 'ciudadano_digital_best_';

export function getBestTimeMs(levelId: LevelId): number | null {
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${levelId}`);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function saveBestTimeMs(levelId: LevelId, elapsedMs: number): boolean {
  try {
    const current = getBestTimeMs(levelId);
    if (current === null || elapsedMs < current) {
      window.localStorage.setItem(`${STORAGE_PREFIX}${levelId}`, String(Math.round(elapsedMs)));
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function formatSpeedrunTime(ms: number): string {
  const safeMs = Math.max(0, Math.floor(ms));
  const minutes = Math.floor(safeMs / 60000);
  const seconds = Math.floor((safeMs % 60000) / 1000);
  const centis = Math.floor((safeMs % 1000) / 10);
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  const cc = String(centis).padStart(2, '0');
  return `${mm}:${ss}.${cc}`;
}
