import type { MinibusPotholeDef } from '../types/minibus';
import type { MinibusRoadEvent } from './MinibusRuntime';

const surfaceLabels: Record<MinibusPotholeDef['kind'], string> = {
  pothole: '¡MALA CARRETERA / BACHE!',
  calamina: '¡MALA CARRETERA / CALAMINA!',
  asphalt: '¡ASFALTO ROTO!',
  oil: '¡ACEITE EN LA VÍA!'
};

interface RoadPatch {
  def: MinibusPotholeDef;
  resolved: boolean;
  broken: boolean;
}

/** Comprueba el recorrido del eje delantero entre dos cuadros, incluso con delta grande. */
export class MinibusHazards {
  readonly patches: RoadPatch[];
  broken = 0;
  slowMs = 0;
  private active?: RoadPatch;

  constructor(defs: MinibusPotholeDef[]) {
    this.patches = defs.map(def => ({ def, resolved: false, broken: false }));
  }

  get surface() { return this.active?.def.kind; }
  get notice() { return this.surface ? surfaceLabels[this.surface] : ''; }

  breakActive(): boolean {
    if (!this.active) return false;
    this.active.broken = true;
    this.broken++;
    this.active = undefined;
    this.slowMs = 0;
    return true;
  }

  update(deltaMs: number, fromY: number, toY: number, lane: number, turbo: boolean): MinibusRoadEvent | undefined {
    this.slowMs = Math.max(0, this.slowMs - deltaMs);
    if (!this.slowMs) this.active = undefined;
    for (const patch of this.patches) {
      const { def } = patch;
      const half = (def.lengthPx ?? 0) / 2;
      if (patch.resolved || toY > def.y + half) continue;
      // Una entrada lateral a mitad de una franja también cuenta. Nunca se cobra dos veces.
      if (fromY < def.y - half || lane !== def.lane) {
        patch.resolved = toY <= def.y - half;
        continue;
      }
      patch.resolved = true;
      this.active = patch;
      this.slowMs = def.slowMs;
      if (turbo) this.breakActive();
      return { type: 'road', surface: def.kind, broken: turbo, y: toY };
    }
  }
}
