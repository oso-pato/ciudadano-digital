import type { MinibusLevelConfig, MinibusSignalDef, MinibusVehicleDef } from '../types/minibus';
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

/** Fracción del cuadro durante la que se solapan en un eje las dos carrocerías. */
function overlap(from: number, to: number, limit: number): [number, number] {
  if (from === to) return Math.abs(to) < limit ? [0, 1] : [1, 0];
  const a = (-limit - from) / (to - from);
  const b = (limit - from) / (to - from);
  return [Math.max(0, Math.min(a, b)), Math.min(1, Math.max(a, b))];
}

export class MinibusTraffic {
  clock = 0;
  dodged = 0;
  hits = 0;
  readonly vehicles;

  constructor(private readonly config: MinibusLevelConfig) {
    this.vehicles = config.vehicles.map(def => ({
      def, x: config.lanes[def.lane], y: def.y, warning: false, resolved: false,
      startedAt: -1, signalAt: -1, turn: 0
    }));
  }

  update(run: MinibusRun, delta: number, previousX: number, previousY: number) {
    let collision: MinibusVehicleDef | undefined;
    this.clock += delta;
    for (const car of this.vehicles) {
      const { def } = car;
      if (car.startedAt < 0) {
        if (run.y - def.y > this.config.trafficStartPx) continue;
        car.startedAt = this.clock;
      }
      const dx = previousX - car.x;
      const dy = previousY - car.y;
      car.y = def.y - def.speed * (this.clock - car.startedAt) / 1000;
      // El intermitente debe verse incluso si el jugador viene frenado por un bache.
      if (car.signalAt < 0 && run.y - car.y <= def.warningPx) car.signalAt = this.clock;
      if (car.signalAt >= 0) {
        const t = this.clock - car.signalAt - def.warningMs;
        car.warning = t < 0 && !car.resolved;
        car.turn = Math.min(1, Math.max(0, t / def.slideMs));
        const eased = car.turn * car.turn * (3 - 2 * car.turn);
        const start = this.config.lanes[def.lane];
        car.x = start + (this.config.lanes[def.toLane] - start) * eased;
      }
      if (car.resolved) continue;
      const height = def.kind === 'trufi' ? 82 : 72;
      const [enterY, leaveY] = overlap(dy, run.y - car.y, height);
      const [enterX, leaveX] = overlap(dx, run.x - car.x, def.kind === 'trufi' ? 54 : 48);
      if (Math.max(enterX, enterY) < Math.min(leaveX, leaveY)) {
        car.resolved = true;
        car.warning = false;
        collision = def;
        this.hits++;
      } else if (run.y < car.y - height) {
        car.resolved = true;
        this.dodged++;
      }
    }
    return collision;
  }
}
