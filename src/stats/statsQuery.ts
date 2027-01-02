import { CUSTOM_LEVEL_ORDER, LEVELS } from '../data/levels';
import { getMedalForTime } from '../effects/GameJuice';
import type { TargetTimes } from '../types/game';
import { getFullRunTargetTimes } from '../utils/fullRun';
import { scaleTargetTimes, type DifficultyId } from './difficulty';
import { buildImprovementTips, type ImprovementTipsResult } from './improvementTips';
import type { StatsRepository, StatsLevelKey } from './statsTypes';

export interface StatsLevelOption {
  id: StatsLevelKey;
  label: string;
}

export interface MedalTally {
  gold: number;
  silver: number;
  bronze: number;
  total: number;
}

export function listStatsLevels(): StatsLevelOption[] {
  const extras = CUSTOM_LEVEL_ORDER.filter((id) => LEVELS[id]).map((id) => ({
    id,
    label: LEVELS[id]?.title ?? id
  }));
  return [
    { id: 'impuestos', label: 'Impuestos' },
    { id: 'derechos_reales', label: 'Derechos' },
    { id: 'transito', label: 'Tránsito' },
    { id: 'aduana', label: 'Aduana' },
    { id: 'minibus', label: 'Minibús' },
    { id: 'salud', label: 'Salud' },
    { id: 'fullRun', label: 'Run Completo' },
    ...extras
  ];
}

export function targetTimesFor(levelId: StatsLevelKey, difficulty: DifficultyId): TargetTimes | undefined {
  const base = levelId === 'fullRun' ? getFullRunTargetTimes() : LEVELS[levelId]?.targetTimes;
  return base ? scaleTargetTimes(base, difficulty) : undefined;
}

export function countMedals(
  repo: StatsRepository,
  levelId: StatsLevelKey,
  difficulty: DifficultyId
): MedalTally {
  const targets = targetTimesFor(levelId, difficulty);
  const tally: MedalTally = { gold: 0, silver: 0, bronze: 0, total: 0 };
  if (!targets) return tally;
  for (const run of repo.load().runs) {
    if (run.outcome !== 'victory' || run.levelId !== levelId || run.difficulty !== difficulty) continue;
    const medal = getMedalForTime(run.elapsedMs, targets);
    if (medal === 'gold') tally.gold += 1;
    else if (medal === 'silver') tally.silver += 1;
    else if (medal === 'bronze') tally.bronze += 1;
    if (medal) tally.total += 1;
  }
  return tally;
}

export function tipsForSelection(
  repo: StatsRepository,
  levelId: StatsLevelKey,
  difficulty: DifficultyId
): ImprovementTipsResult {
  const summary = repo.getSummary({ levelId, difficulty });
  const best = repo.getTopTimes(levelId, difficulty, 1)[0]?.elapsedMs ?? null;
  const otherBests: Partial<Record<DifficultyId, number>> = {};
  for (const other of ['normal', 'dificil', 'experto'] as const) {
    if (other === difficulty) continue;
    const time = repo.getTopTimes(levelId, other, 1)[0]?.elapsedMs;
    if (typeof time === 'number') otherBests[other] = time;
  }
  return buildImprovementTips({
    summary,
    personalBestMs: best,
    targetTimes: targetTimesFor(levelId, difficulty),
    priorAttempts: summary.attempts,
    otherBests
  });
}

export function successRateLabel(attempts: number, victories: number): string {
  if (attempts <= 0) return '—';
  return `${Math.round((victories / attempts) * 100)}%`;
}
