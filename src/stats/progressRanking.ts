import type { DifficultyId } from './difficulty';
import type { RunRecord, StatsLevelKey } from './statsTypes';

export interface ProgressMilestone {
  label: string;
  personal: boolean;
  pct: number;
  x?: number;
  y?: number;
}

export function progressRanking(runs: RunRecord[], levelId: StatsLevelKey, difficulty: DifficultyId): ProgressMilestone[] {
  const entries: ProgressMilestone[] = [
    { label: 'Ana (demo)', personal: false, pct: 24 },
    { label: 'Carlos (demo)', personal: false, pct: 64 }
  ];
  let record: ProgressMilestone | undefined;
  for (const run of runs) {
    if (run.levelId !== levelId || run.difficulty !== difficulty) continue;
    const pct = run.outcome === 'victory' ? 100 : run.maxProgressPct;
    if (typeof pct !== 'number' || !Number.isFinite(pct) || pct <= 0 || pct > 100) continue;
    if (!record || pct > record.pct || (pct === record.pct && Number.isFinite(run.farthestX))) {
      record = { label: 'Tu récord', personal: true, pct, x: run.farthestX, y: run.farthestY };
    }
  }
  if (record) entries.push(record);
  return entries.sort((a, b) => a.pct - b.pct);
}
