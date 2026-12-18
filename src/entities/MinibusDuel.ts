import type { MinibusLevelConfig, MinibusDuelPhase } from '../types/minibus';

/** Un solo reloj para el rival y las ventanas de respuesta. La carretera queda en pausa. */
export class MinibusDuel {
  phase: MinibusDuelPhase = 'road';
  remaining = 0;
  duration = 0;
  hits = 0;
  misses = 0;

  constructor(readonly def: MinibusLevelConfig['duel']) {}

  get active() { return !['road', 'done', 'lost'].includes(this.phase); }
  get side() { return this.def.dodges[Math.min(this.hits, this.def.dodges.length - 1)]; }
  get progress() { return this.duration ? 1 - this.remaining / this.duration : 0; }

  start(y: number) {
    if (this.phase === 'road' && y <= this.def.y) this.set('ready', this.def.readyMs);
  }

  dodge(side: number) {
    if (this.phase !== 'dodge') return false;
    if (side === this.side) this.set('counter', this.def.counterMs);
    else this.miss();
    return true;
  }

  counter() {
    if (this.phase !== 'counter') return;
    this.hits++;
    this.set('hit', this.def.reactionMs);
  }

  tick(delta: number) {
    while (this.active && delta >= this.remaining) {
      delta -= this.remaining;
      switch (this.phase) {
        case 'ready':
        case 'hit':
        case 'miss':
          if (this.hits >= this.def.dodges.length) this.set('won', this.def.reactionMs);
          else if (this.misses >= this.def.maxMisses) this.set('lost', 0);
          else this.set('dodge', this.def.dodgeMs);
          break;
        case 'dodge':
        case 'counter': this.miss(); break;
        case 'won': this.set('done', 0); break;
      }
    }
    this.remaining = Math.max(0, this.remaining - delta);
  }

  private miss() {
    this.misses++;
    this.set('miss', this.def.reactionMs);
  }

  private set(phase: MinibusDuelPhase, ms: number) {
    this.phase = phase;
    this.duration = this.remaining = ms;
  }
}
