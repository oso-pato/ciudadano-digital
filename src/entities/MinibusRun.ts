import { MinibusTraffic, signalPhase } from './MinibusTraffic';
import type {
  MinibusConeDef,
  MinibusLevelConfig,
  MinibusRetenDef,
  MinibusSignalDef,
  MinibusTokenDef
} from '../types/minibus';

export type MinibusRunStatus = 'playing' | 'victory' | 'defeat';

export interface RuntimeSignal {
  def: MinibusSignalDef;
  resolved: boolean;
}

export interface RuntimeCone {
  def: MinibusConeDef;
  resolved: boolean;
}

export interface RuntimeReten {
  def: MinibusRetenDef;
  resolved: boolean;
  bribed: boolean;
}

export interface RuntimeToken {
  def: MinibusTokenDef;
  resolved: boolean;
  collected: boolean;
}

export type MinibusEvent =
  | { type: 'streak'; x: number; y: number }
  | { type: 'turbo'; x: number; y: number }
  | { type: 'signal-green'; x: number; y: number }
  | { type: 'signal-yellow'; x: number; y: number }
  | { type: 'signal-red'; x: number; y: number }
  | { type: 'cone'; x: number; y: number }
  | { type: 'bribe'; x: number; y: number; costMs: number }
  | { type: 'reten'; x: number; y: number }
  | { type: 'token'; x: number; y: number; bonusMs: number }
  | { type: 'finish'; x: number; y: number }
  | { type: 'defeat'; x: number; y: number };

const CROSS_TOLERANCE = 28;
const LANE_STEP_PX_PER_SEC = 1500;
const BRIBE_ZONE_AHEAD = 170;
const BRIBE_ZONE_BEHIND = 24;

/**
 * Lógica determinista del Nivel 5 (Minibús vertical): carriles, turbo/bocina,
 * coimas en retenes, semáforos por carril, desvíos con conos y recogida de recibos.
 * No usa timers ni físicas de Phaser; se actualiza con delta en cada frame.
 */
export class MinibusRun {
  public status: MinibusRunStatus = 'playing';
  public laneIndex: number;
  public x: number;
  public y: number;
  public hp: number;
  public elapsedMs = 0;
  public tickets = 0;
  public bribes = 0;
  public greenStreak = 0;
  public signalsPassed = 0;
  public conesHit = 0;
  public tokensCollected = 0;
  public invulnMs = 0;
  public hitFlashMs = 0;

  readonly traffic: MinibusTraffic;
  public readonly signals: RuntimeSignal[];
  public readonly cones: RuntimeCone[];
  public readonly retenes: RuntimeReten[];
  public readonly tokens: RuntimeToken[];

  private turboTimerMs = 0;
  private turboCooldownMs = 0;
  private speedNow: number;
  private events: MinibusEvent[] = [];

  constructor(private readonly config: MinibusLevelConfig) {
    this.laneIndex = Math.floor(config.lanes.length / 2);
    this.x = config.lanes[this.laneIndex] ?? 480;
    this.y = config.startY;
    this.hp = config.maxHp;
    this.speedNow = config.cruiseSpeed;
    this.traffic = new MinibusTraffic(config);
    this.signals = config.signals.map((def) => ({ def, resolved: false }));
    this.cones = config.cones.map((def) => ({ def, resolved: false }));
    this.retenes = config.retenes.map((def) => ({ def, resolved: false, bribed: false }));
    this.tokens = config.tokens.map((def) => ({ def, resolved: false, collected: false }));
  }

  public get sector() {
    return this.config.sectors.reduce((active, sector) => this.y <= sector.startY ? sector : active);
  }

  public get turboActive(): boolean {
    return this.turboTimerMs > 0;
  }

  public get turboReadyRatio(): number {
    if (this.turboCooldownMs <= 0) return 1;
    return Math.max(0, 1 - this.turboCooldownMs / this.config.turboCooldownMs);
  }

  public get currentSpeed(): number {
    return this.speedNow;
  }

  public get progressPct(): number {
    const span = Math.max(1, this.config.startY - this.config.finishY);
    const pct = ((this.config.startY - this.y) / span) * 100;
    return Math.max(0, Math.min(100, pct));
  }

  public moveLane(direction: -1 | 1): boolean {
    if (this.status !== 'playing') return false;
    const next = Math.max(0, Math.min(this.config.lanes.length - 1, this.laneIndex + direction));
    if (next === this.laneIndex) return false;
    this.laneIndex = next;
    return true;
  }

  public pressHorn(): void {
    if (this.status !== 'playing') return;
    const bribed = this.tryBribe();
    const turboStarted = this.turboCooldownMs <= 0 && this.turboTimerMs <= 0;
    if (turboStarted) {
      this.traffic.clearOil();
      this.turboTimerMs = this.config.turboDurationMs;
      this.turboCooldownMs = this.config.turboCooldownMs;
      if (!bribed) this.events.push({ type: 'turbo', x: this.x, y: this.y });
    }
  }

  public update(deltaMs: number): void {
    if (this.status !== 'playing') return;
    const dt = deltaMs / 1000;
    this.elapsedMs += deltaMs;
    this.turboCooldownMs = Math.max(0, this.turboCooldownMs - deltaMs);
    this.invulnMs = Math.max(0, this.invulnMs - deltaMs);
    this.hitFlashMs = Math.max(0, this.hitFlashMs - deltaMs);
    if (this.turboTimerMs > 0) {
      this.turboTimerMs = Math.max(0, this.turboTimerMs - deltaMs);
    }

    const targetX = this.config.lanes[this.laneIndex] ?? 480;
    const maxStep = LANE_STEP_PX_PER_SEC * dt;
    this.x += Math.max(-maxStep, Math.min(maxStep, targetX - this.x));

    const turboFactor = this.turboActive ? this.config.turboMultiplier : 1;
    this.speedNow = this.config.cruiseSpeed * this.sector.speedFactor * turboFactor * (this.traffic.slowMs ? this.config.slowFactor : 1);
    this.y -= this.speedNow * dt;

    const hits = this.traffic.hits;
    this.traffic.update(this, deltaMs);
    if (hits !== this.traffic.hits) this.addDamage(1);
    this.resolveSignals();
    this.resolveCones();
    this.resolveRetenes();
    this.resolveTokens();

    if (this.hp <= 0) {
      this.hp = 0;
      this.status = 'defeat';
      this.events.push({ type: 'defeat', x: this.x, y: this.y });
      return;
    }
    if (this.y <= this.config.finishY) {
      this.status = 'victory';
      this.events.push({ type: 'finish', x: this.x, y: this.y });
    }
  }

  public consumeEvents(): MinibusEvent[] {
    if (this.events.length === 0) return [];
    const drained = this.events;
    this.events = [];
    return drained;
  }

  public getPrompt(): string {
    if (this.status !== 'playing') return '';
    const signal = this.signals.find(row => !row.resolved)?.def;
    const cone = this.cones.find(row => !row.resolved)?.def;
    const reten = this.retenes.find(row => !row.resolved && !row.bribed)?.def;
    const next = Math.max(signal?.y ?? -1, cone?.y ?? -1, reten?.y ?? -1);
    if (signal && signal.y === next) {
      return `PRÓXIMO: SEMÁFORO • CARRIL ${signalPhase(signal, this.traffic.clock).lanes.indexOf('green') + 1}`;
    }
    if (cone && cone.y === next) return `PRÓXIMO: OBRA • EVITA CARRIL ${cone.lane + 1}`;
    if (!reten) return '';
    const canPay = this.laneIndex === reten.lane && this.y - reten.y <= BRIBE_ZONE_AHEAD;
    const action = canPay ? `CAMBIA O BOCINA +${reten.bribeCostMs / 1000}s` : `EVITA CARRIL ${reten.lane + 1}`;
    return `PRÓXIMO: RETÉN • ${action}`;
  }

  private addDamage(amount: number): void {
    if (this.invulnMs > 0 || this.hp <= 0) return;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnMs = this.config.hitCooldownMs;
    this.hitFlashMs = 180;
  }

  private tryBribe(): boolean {
    for (const reten of this.retenes) {
      if (reten.resolved || reten.bribed || reten.def.lane !== this.laneIndex) continue;
      const dy = this.y - reten.def.y;
      if (dy < -BRIBE_ZONE_BEHIND || dy > BRIBE_ZONE_AHEAD) continue;
      reten.bribed = true;
      this.bribes += 1;
      this.elapsedMs += reten.def.bribeCostMs;
      const laneX = this.config.lanes[reten.def.lane] ?? this.x;
      this.events.push({
        type: 'bribe',
        x: laneX,
        y: reten.def.y,
        costMs: reten.def.bribeCostMs
      });
      return true;
    }
    return false;
  }

  private resolveSignals(): void {
    const laneX = this.config.lanes[this.laneIndex] ?? this.x;
    for (const signal of this.signals) {
      if (signal.resolved || this.y > signal.def.y + CROSS_TOLERANCE) continue;
      signal.resolved = true;
      const state = signalPhase(signal.def, this.traffic.clock).lanes[this.laneIndex] ?? 'green';
      if (state !== 'green') this.greenStreak = 0;
      if (state === 'red') {
        this.tickets += 1;
        this.addDamage(1);
        this.events.push({ type: 'signal-red', x: laneX, y: signal.def.y });
      } else if (state === 'yellow') {
        this.elapsedMs += this.config.yellowPenaltyMs;
        this.events.push({ type: 'signal-yellow', x: laneX, y: signal.def.y });
      } else {
        this.signalsPassed += 1;
        this.greenStreak += 1;
        const reward = this.greenStreak % 3 === 0;
        if (reward) {
          this.elapsedMs = Math.max(0, this.elapsedMs - this.config.streakBonusMs);
          this.turboCooldownMs = Math.max(0, this.turboCooldownMs - this.config.streakRechargeMs);
        }
        this.events.push({ type: reward ? 'streak' : 'signal-green', x: laneX, y: signal.def.y });
      }
    }
  }

  private resolveCones(): void {
    for (const cone of this.cones) {
      if (cone.resolved || this.y > cone.def.y + CROSS_TOLERANCE) continue;
      cone.resolved = true;
      if (cone.def.lane !== this.laneIndex) continue;
      this.conesHit += 1;
      this.addDamage(1);
      this.y += 26;
      const laneX = this.config.lanes[cone.def.lane] ?? this.x;
      this.events.push({ type: 'cone', x: laneX, y: cone.def.y });
    }
  }

  private resolveRetenes(): void {
    for (const reten of this.retenes) {
      if (reten.resolved || this.y > reten.def.y + CROSS_TOLERANCE) continue;
      reten.resolved = true;
      if (reten.def.lane !== this.laneIndex || reten.bribed) continue;
      this.tickets += 1;
      this.addDamage(1);
      this.y += 30;
      const laneX = this.config.lanes[reten.def.lane] ?? this.x;
      this.events.push({ type: 'reten', x: laneX, y: reten.def.y });
    }
  }

  private resolveTokens(): void {
    for (const token of this.tokens) {
      if (token.resolved || this.y > token.def.y + CROSS_TOLERANCE) continue;
      token.resolved = true;
      if (token.def.lane !== this.laneIndex) continue;
      token.collected = true;
      this.tokensCollected += 1;
      this.elapsedMs = Math.max(0, this.elapsedMs - token.def.bonusMs);
      const laneX = this.config.lanes[token.def.lane] ?? this.x;
      this.events.push({ type: 'token', x: laneX, y: token.def.y, bonusMs: token.def.bonusMs });
    }
  }
}
