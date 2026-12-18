import type { MinibusRetenDef } from '../types/minibus';
import type { MinibusRun } from './MinibusRun';
import { signalPhase } from './MinibusTraffic';

export const BRIBE_ZONE_AHEAD = 170;

export function blocksLane(def: MinibusRetenDef, lane: number) {
  return def.lane === lane || def.secondLane === lane;
}

export function routePrompt(run: MinibusRun): string {
  if (run.status !== 'playing') return '';
  const signal = run.signals.find(row => !row.resolved)?.def;
  const cone = run.cones.find(row => !row.resolved)?.def;
  const reten = run.retenes.find(row => !row.resolved && !row.bribed)?.def;
  const barrier = run.barriers.find(row => !row.resolved)?.def;
  const next = Math.max(barrier?.y ?? -1, signal?.y ?? -1, cone?.y ?? -1, reten?.y ?? -1);
  if (barrier && barrier.y === next) {
    return `PRÓXIMO: TRANCA • ${barrier.label} • EVITA CARRIL ${barrier.lane + 1}`;
  }
  if (signal && signal.y === next) {
    return `PRÓXIMO: SEMÁFORO • CARRIL ${signalPhase(signal, run.traffic.clock).lanes.indexOf('green') + 1}`;
  }
  if (cone && cone.y === next) return `PRÓXIMO: OBRA • EVITA CARRIL ${cone.lane + 1}`;
  if (!reten) return '';
  const canPay = blocksLane(reten, run.laneIndex) && run.y - reten.y <= BRIBE_ZONE_AHEAD;
  if (reten.secondLane !== undefined) {
    const free = 3 - reten.lane - reten.secondLane;
    return `RETÉN DOBLE • CARRIL ${free + 1}` + (canPay ? ` O BOCINA +${reten.bribeCostMs / 1000}s` : '');
  }
  const action = canPay ? `CAMBIA O BOCINA +${reten.bribeCostMs / 1000}s` : `EVITA CARRIL ${reten.lane + 1}`;
  return `PRÓXIMO: RETÉN • ${action}`;
}
