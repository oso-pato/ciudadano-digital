import type { MinibusLevelConfig, MinibusSignalDef } from '../types/minibus';
import type { MinibusRun } from './MinibusRun';

export function signalPhase(def: MinibusSignalDef, clock: number) {
  const period = def.cycleMs;
  const time = clock + (def.phaseOffsetMs ?? 0);
  const shift = period ? Math.floor(time / period) % def.lanes.length : 0;
  return {
    warning: !!period && period - time % period <= 450,
    lanes: def.lanes.slice(shift).concat(def.lanes.slice(0, shift))
  };
}

export class MinibusTraffic {
  clock = 0;
  dodged = 0;
  hits = 0;
  readonly vehicles;

  constructor(private readonly config: MinibusLevelConfig) {
    this.vehicles = config.vehicles.map(def => ({
      def, x: config.lanes[def.lane]!, y: def.y, warning: false, resolved: false
    }));
  }

  update(run: MinibusRun, delta: number) {
    this.clock += delta;
    for (const car of this.vehicles) {
      const { def } = car;
      const t = this.clock - def.changeMs;
      car.warning = t >= -def.warningMs && t < 0;
      const start = this.config.lanes[def.lane]!;
      car.x = start + (this.config.lanes[def.toLane]! - start) * Math.min(1, Math.max(0, t / def.slideMs));
      car.y = def.y - def.speed * this.clock / 1000;
      if (car.resolved) continue;
      if (Math.abs(run.y - car.y) < 72 && Math.abs(run.x - car.x) < 48) {
        car.resolved = true;
        this.hits++;
      } else if (run.y < car.y - 72) {
        car.resolved = true;
        this.dodged++;
      }
    }
  }
}
