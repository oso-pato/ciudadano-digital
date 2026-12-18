import type { MinibusLevelConfig } from '../types/minibus';
import type { MinibusRun, MinibusEvent } from './MinibusRun';

export function resolveBarriers(run: MinibusRun, config: MinibusLevelConfig, events: MinibusEvent[], front: number) {
  for (const row of run.barriers) {
    const { def } = row;
    if (row.resolved || front > def.y) continue;
    row.resolved = true;
    if (run.laneIndex !== def.lane) continue;
    row.hit = true;
    run.barriersHit++;
    run.elapsedMs += def.penaltyMs;
    events.push({ type: 'barrier', x: config.lanes[def.lane], y: def.y, penaltyMs: def.penaltyMs });
  }
}

export function resolveTokens(run: MinibusRun, config: MinibusLevelConfig, events: MinibusEvent[], front: number) {
  for (const token of run.tokens) {
    if (token.resolved || front > token.def.y) continue;
    token.resolved = true;
    if (token.def.lane !== run.laneIndex) continue;
    token.collected = true;
    run.tokensCollected += 1;
    run.elapsedMs = Math.max(0, run.elapsedMs - token.def.bonusMs);
    const laneX = config.lanes[token.def.lane] ?? run.x;
    events.push({ type: 'token', x: laneX, y: token.def.y, bonusMs: token.def.bonusMs });
  }
}
