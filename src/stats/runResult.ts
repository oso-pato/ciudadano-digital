import { LEVELS } from '../data/levels';
import type { HudSnapshot, TargetTimes } from '../types/game';
import { getFullRunTargetTimes } from '../utils/fullRun';
import { scaleTargetTimes, type DifficultyId } from './difficulty';
import { peekSelectedDifficulty } from './difficultyStore';
import {
  buildImprovementTips,
  formatGapSeconds,
  medalForTime,
  nextMedalGap
} from './improvementTips';
import { getLocalStatsRepository } from './statsStore';
import type { RunOutcome, RunRecord, StatsLevelKey, StatsRepository } from './statsTypes';

const MEDAL_LABEL = { gold: 'Oro', silver: 'Plata', bronze: 'Bronce' } as const;

export interface RunResultView {
  visible: boolean;
  levelId: StatsLevelKey;
  difficulty: DifficultyId;
  outcome: Extract<RunOutcome, 'victory' | 'defeat'>;
  elapsedMs: number;
  previousBestMs: number | null;
  deltaMs: number | null;
  isNewRecord: boolean;
  rank: number | null;
  medalGapMs: number | null;
  deltaLabel: string;
  rankLabel: string;
  medalLabel: string;
  tip: string;
  summaryText: string;
}

export interface RunResultInput {
  levelId: StatsLevelKey;
  status: HudSnapshot['status'];
  elapsedMs: number;
  tokensCollected?: number;
  fullRun?: boolean;
  fullRunCompleted?: boolean;
  fullRunTotalMs?: number;
}

function repoOrNull(): StatsRepository | null {
  if (typeof window === 'undefined') return null;
  return window.__STATS__ ?? getLocalStatsRepository();
}

function rankingKey(input: RunResultInput): StatsLevelKey {
  return input.fullRun && input.fullRunCompleted ? 'fullRun' : input.levelId;
}

function rankingTime(input: RunResultInput): number {
  if (input.fullRun && input.fullRunCompleted) {
    return Math.max(0, Math.round(input.fullRunTotalMs ?? input.elapsedMs));
  }
  return Math.max(0, Math.round(input.elapsedMs));
}

function latestRun(
  runs: RunRecord[],
  levelId: StatsLevelKey,
  difficulty: DifficultyId,
  outcome: RunOutcome
): RunRecord | undefined {
  for (let i = runs.length - 1; i >= 0; i -= 1) {
    const run = runs[i];
    if (run && run.levelId === levelId && run.difficulty === difficulty && run.outcome === outcome) {
      return run;
    }
  }
  return undefined;
}

function victoriesOf(
  runs: RunRecord[],
  levelId: StatsLevelKey,
  difficulty: DifficultyId
): RunRecord[] {
  return runs
    .filter((run) => run.outcome === 'victory' && run.levelId === levelId && run.difficulty === difficulty)
    .sort((a, b) => a.elapsedMs - b.elapsedMs || a.recordedAt - b.recordedAt);
}

function previousBestMs(victories: RunRecord[], currentId: string | undefined): number | null {
  const others = currentId ? victories.filter((run) => run.id !== currentId) : victories;
  return others[0]?.elapsedMs ?? null;
}

function rankOf(victories: RunRecord[], current: RunRecord | undefined, elapsedMs: number): number {
  if (current) {
    const index = victories.findIndex((run) => run.id === current.id);
    if (index >= 0) return index + 1;
  }
  return victories.filter((run) => run.elapsedMs < elapsedMs).length + 1;
}

function deltaLabel(outcome: RunOutcome, previousBest: number | null, elapsedMs: number): {
  label: string;
  deltaMs: number | null;
  isNewRecord: boolean;
} {
  if (outcome !== 'victory') {
    return { label: previousBest === null ? '' : `Récord: ${formatGapSeconds(previousBest)}`, deltaMs: null, isNewRecord: false };
  }
  if (previousBest === null) {
    return { label: 'PRIMER RÉCORD', deltaMs: null, isNewRecord: true };
  }
  const deltaMs = elapsedMs - previousBest;
  if (deltaMs < 0) {
    return { label: `-${formatGapSeconds(-deltaMs)} NUEVO RÉCORD`, deltaMs, isNewRecord: true };
  }
  if (deltaMs === 0) {
    return { label: '0.00s EMPATE', deltaMs, isNewRecord: false };
  }
  return { label: `+${formatGapSeconds(deltaMs)}`, deltaMs, isNewRecord: false };
}

function targetsFor(levelId: StatsLevelKey, difficulty: DifficultyId): TargetTimes | undefined {
  const base = levelId === 'fullRun' ? getFullRunTargetTimes() : LEVELS[levelId]?.targetTimes;
  return base ? scaleTargetTimes(base, difficulty) : undefined;
}

function medalLabelFor(elapsedMs: number, levelId: StatsLevelKey, difficulty: DifficultyId): {
  label: string;
  gapMs: number | null;
} {
  const targets = targetsFor(levelId, difficulty);
  if (!targets) return { label: '', gapMs: null };
  const gap = nextMedalGap(elapsedMs, targets);
  if (!gap) return { label: 'Oro alcanzado', gapMs: 0 };
  const current = medalForTime(elapsedMs, targets);
  const from = current ? MEDAL_LABEL[current] : 'sin medalla';
  const path = current ? `${from} → ${MEDAL_LABEL[gap.next]}` : `hacia ${MEDAL_LABEL[gap.next]}`;
  return { label: `Te faltan ${formatGapSeconds(gap.gapMs)} para ${path}`, gapMs: gap.gapMs };
}

function otherBests(
  repo: StatsRepository,
  levelId: StatsLevelKey,
  difficulty: DifficultyId
): Partial<Record<DifficultyId, number>> {
  const bests: Partial<Record<DifficultyId, number>> = {};
  for (const other of ['normal', 'dificil', 'experto'] as const) {
    if (other === difficulty) continue;
    const time = repo.getTopTimes(levelId, other, 1)[0]?.elapsedMs;
    if (typeof time === 'number') bests[other] = time;
  }
  return bests;
}

export function buildRunResult(
  input: RunResultInput,
  repo: StatsRepository | null = repoOrNull(),
  difficulty: DifficultyId = peekSelectedDifficulty()
): RunResultView | null {
  if (input.status !== 'victory' && input.status !== 'defeat') return null;
  const outcome = input.status;
  const levelId = rankingKey(input);
  const elapsedMs = rankingTime(input);
  const empty: RunResultView = {
    visible: true,
    levelId,
    difficulty,
    outcome,
    elapsedMs,
    previousBestMs: null,
    deltaMs: null,
    isNewRecord: false,
    rank: null,
    medalGapMs: null,
    deltaLabel: '',
    rankLabel: '',
    medalLabel: '',
    tip: '',
    summaryText: ''
  };
  if (!repo) return empty;

  const snapshot = repo.load();
  const current = latestRun(snapshot.runs, levelId, difficulty, outcome);
  const victories = victoriesOf(snapshot.runs, levelId, difficulty);
  const previousBest = previousBestMs(victories, outcome === 'victory' ? current?.id : undefined);
  const delta = deltaLabel(outcome, previousBest, elapsedMs);
  const rank = outcome === 'victory' ? rankOf(victories, current, elapsedMs) : null;
  const medalTime = outcome === 'victory' ? elapsedMs : previousBest;
  const medal = medalTime === null ? { label: '', gapMs: null } : medalLabelFor(medalTime, levelId, difficulty);
  const summary = repo.getSummary({ levelId, difficulty });
  const tips = buildImprovementTips({
    run: {
      levelId,
      difficulty,
      elapsedMs,
      outcome,
      tokens: current?.tokens ?? input.tokensCollected ?? 0,
      deaths: current?.deaths ?? 0
    },
    personalBestMs: previousBest,
    targetTimes: targetsFor(levelId, difficulty),
    priorAttempts: Math.max(0, summary.attempts - 1),
    otherBests: otherBests(repo, levelId, difficulty)
  });

  const rankLabel = rank === null ? '' : `Ranking #${rank}`;
  const lines = [delta.label, rankLabel, medal.label, tips.headline].filter((line) => line.length > 0);
  return {
    visible: true,
    levelId,
    difficulty,
    outcome,
    elapsedMs,
    previousBestMs: previousBest,
    deltaMs: delta.deltaMs,
    isNewRecord: delta.isNewRecord,
    rank,
    medalGapMs: medal.gapMs,
    deltaLabel: delta.label,
    rankLabel,
    medalLabel: medal.label,
    tip: tips.headline,
    summaryText: lines.join('\n')
  };
}

export function resultFromSnapshot(snapshot: HudSnapshot): RunResultView | null {
  return buildRunResult({
    levelId: snapshot.levelId,
    status: snapshot.status,
    elapsedMs: snapshot.elapsedMs,
    tokensCollected: snapshot.tokensCollected,
    fullRun: snapshot.fullRun,
    fullRunCompleted: snapshot.fullRunCompleted,
    fullRunTotalMs: snapshot.fullRunTotalMs
  });
}
