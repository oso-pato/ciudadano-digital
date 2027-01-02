import type { DifficultyId } from './difficulty';
import type { BestTimeEntry, StatsLevelKey, StatsRepository } from './statsTypes';
import { STATS_TOP_N } from './statsTypes';

export interface LeaderboardProvider {
  readonly kind: 'local' | 'remote-stub';
  readonly label: string;
  readonly network: false;
  listTop(levelId: StatsLevelKey, difficulty: DifficultyId, limit?: number): BestTimeEntry[];
}

export class LocalLeaderboardProvider implements LeaderboardProvider {
  public readonly kind = 'local' as const;
  public readonly label = 'Ranking local';
  public readonly network = false as const;

  public constructor(private readonly repo: StatsRepository) {}

  public listTop(levelId: StatsLevelKey, difficulty: DifficultyId, limit = STATS_TOP_N): BestTimeEntry[] {
    return this.repo.getTopTimes(levelId, difficulty, limit);
  }
}

/**
 * Stub local claramente señalado. No hace llamadas de red.
 * Un proveedor remoto futuro puede cumplir LeaderboardProvider sin cambiar el juego.
 */
export class RemoteLeaderboardStub implements LeaderboardProvider {
  public readonly kind = 'remote-stub' as const;
  public readonly label = 'Remoto simulado · sin red';
  public readonly network = false as const;

  public listTop(_levelId: StatsLevelKey, _difficulty: DifficultyId, _limit?: number): BestTimeEntry[] {
    return [];
  }
}

export function mergeLeaderboards(
  local: BestTimeEntry[],
  remote: BestTimeEntry[],
  limit = STATS_TOP_N
): BestTimeEntry[] {
  const cap = Math.max(1, Math.min(STATS_TOP_N, Math.round(limit)));
  return [...local, ...remote]
    .sort((a, b) => a.elapsedMs - b.elapsedMs || a.recordedAt - b.recordedAt)
    .slice(0, cap)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export function createDefaultLeaderboards(repo: StatsRepository): {
  local: LocalLeaderboardProvider;
  remote: RemoteLeaderboardStub;
} {
  return {
    local: new LocalLeaderboardProvider(repo),
    remote: new RemoteLeaderboardStub()
  };
}
