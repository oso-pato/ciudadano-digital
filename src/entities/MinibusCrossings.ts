import type { MinibusLevelConfig } from '../types/minibus';

/** El peatón entra en el carril exterior desde la acera, aun con su señal en rojo. */
export class MinibusCrossings {
  readonly rows;
  stops = 0;
  warned = 0;
  brakeMs = 0;

  constructor(config: MinibusLevelConfig) {
    this.rows = config.crossings.map(def => ({
      def, progress: 0, retreat: 0, alerted: false, resolved: config.startY <= def.y
    }));
  }

  get active() { return this.rows.find(r => r.progress > 0 && !r.resolved); }

  get notice() {
    if (this.brakeMs) return '¡FRENO DE EMERGENCIA!';
    const row = this.active;
    if (!row) return '';
    return row.alerted ? '¡PASO DESPEJADO!' : `PEATÓN C${row.def.lane + 1} · BOCINA`;
  }

  horn() {
    const row = this.active;
    if (!row || row.alerted) return false;
    row.alerted = true;
    this.warned++;
    return true;
  }

  /** Durante el frenado el reloj de carrera sigue corriendo y el peatón sale de la vía. */
  tick(ms: number) {
    for (const row of this.rows) {
      if (row.alerted || row.resolved) row.retreat = Math.min(1, row.retreat + ms / row.def.brakeMs);
    }
    const held = Math.min(ms, this.brakeMs);
    this.brakeMs -= held;
    return ms - held;
  }

  approach(y: number, lane: number) {
    for (const row of this.rows) {
      const { def } = row;
      if (row.resolved || y > def.y + def.warningPx) continue;
      if (!row.alerted) row.progress = Math.min(1, (def.y + def.warningPx - y) / (def.warningPx - def.stopPx));
      if (y > def.y + def.stopPx) continue;
      row.resolved = true;
      if (row.alerted || lane !== def.lane) continue;
      this.stops++;
      this.brakeMs = def.brakeMs;
      return def;
    }
  }
}
