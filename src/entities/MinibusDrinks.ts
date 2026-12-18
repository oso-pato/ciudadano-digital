import type { MinibusDrinkDef } from '../types/minibus';

/** El derrape usa tiempo de simulación, independiente de multas y descuentos. */
export class MinibusDrinks {
  readonly bottles;
  collected = 0;
  bonusMs = 0;
  remainingMs = 0;
  private active?: MinibusDrinkDef;

  constructor(defs: MinibusDrinkDef[]) {
    this.bottles = defs.map(def => ({ def, resolved: false }));
  }

  get inverted() { return this.remainingMs > 0; }

  get drift() {
    if (!this.active || !this.inverted) return 0;
    const progress = 1 - this.remainingMs / this.active.durationMs;
    return Math.sin(progress * Math.PI * 4) * this.active.driftPx;
  }

  tick(deltaMs: number) {
    this.remainingMs = Math.max(0, this.remainingMs - deltaMs);
  }

  cross(y: number, lane: number, tolerance: number) {
    for (const bottle of this.bottles) {
      const { def } = bottle;
      if (bottle.resolved || y > def.y + tolerance) continue;
      bottle.resolved = true;
      if (lane !== def.lane) continue;
      this.collected++;
      this.bonusMs += def.bonusMs;
      this.active = def;
      this.remainingMs = def.durationMs;
      return def;
    }
  }

  notice(y: number) {
    const next = this.bottles.find(b => !b.resolved && y - b.def.y <= b.def.warningPx)?.def;
    if (this.inverted && this.active) {
      const seconds = (Math.ceil(this.remainingMs / 100) / 10).toFixed(1);
      const upcoming = next ? ` • ${next.brand} C${next.lane + 1}` : '';
      return `${this.active.brand} ${seconds}s · IZQ → DER / DER → IZQ${upcoming}`;
    }
    if (!next) return '';
    return `${next.brand} C${next.lane + 1} · PATINA E INVIERTE ${next.durationMs / 1000}s`;
  }
}
