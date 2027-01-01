import type { TargetTimes } from '../types/game';

export type DifficultyId = 'normal' | 'dificil' | 'experto';

export interface DifficultyDef {
  id: DifficultyId;
  label: string;
  /** Multiplica las metas de medalla. Menor que 1 exige tiempos más rápidos. */
  medalTimeMul: number;
  /** Multiplica el daño recibido. Mayor que 1 endurece el combate. */
  damageMul: number;
  uiHint: string;
}

export const DIFFICULTY_ORDER: readonly DifficultyId[] = ['normal', 'dificil', 'experto'];

export const DEFAULT_DIFFICULTY: DifficultyId = 'normal';

export const DIFFICULTIES: Record<DifficultyId, DifficultyDef> = {
  normal: {
    id: 'normal',
    label: 'Normal',
    medalTimeMul: 1,
    damageMul: 1,
    uiHint: 'Metas y daño estándar'
  },
  dificil: {
    id: 'dificil',
    label: 'Difícil',
    medalTimeMul: 0.9,
    damageMul: 1.25,
    uiHint: 'Metas un 10% más exigentes y más daño'
  },
  experto: {
    id: 'experto',
    label: 'Experto',
    medalTimeMul: 0.8,
    damageMul: 1.5,
    uiHint: 'Metas un 20% más exigentes y daño máximo'
  }
};

export function isDifficultyId(value: unknown): value is DifficultyId {
  return value === 'normal' || value === 'dificil' || value === 'experto';
}

export function parseDifficulty(value: unknown): DifficultyId {
  return isDifficultyId(value) ? value : DEFAULT_DIFFICULTY;
}

export function getDifficulty(id: DifficultyId = DEFAULT_DIFFICULTY): DifficultyDef {
  return DIFFICULTIES[id];
}

export function scaleTargetTimes(times: TargetTimes, difficulty: DifficultyId): TargetTimes {
  const mul = DIFFICULTIES[difficulty].medalTimeMul;
  return {
    goldMs: Math.max(1, Math.round(times.goldMs * mul)),
    silverMs: Math.max(1, Math.round(times.silverMs * mul)),
    bronzeMs: Math.max(1, Math.round(times.bronzeMs * mul))
  };
}

export function scaleDamage(baseDamage: number, difficulty: DifficultyId): number {
  const scaled = baseDamage * DIFFICULTIES[difficulty].damageMul;
  return Math.max(1, Math.round(scaled));
}
