import { MinibusCrossings } from './MinibusCrossings';
import { MinibusDrinks } from './MinibusDrinks';
import { MinibusHazards } from './MinibusHazards';
import { blocksLane, BRIBE_ZONE_AHEAD } from './MinibusRoute';
import { MinibusTraffic, signalPhase } from './MinibusTraffic';
import type { MinibusLevelConfig } from '../types/minibus';
import type { MinibusRunStatus, RuntimeSignal, RuntimeCone, RuntimeReten, RuntimeToken, MinibusEvent } from './MinibusRuntime';
export type { MinibusRunStatus, RuntimeSignal, RuntimeCone, RuntimeReten, RuntimeToken, MinibusEvent } from './MinibusRuntime';

const CROSS_TOLERANCE = 28;
const LANE_STEP_PX_PER_SEC = 1500;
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
  public barriersHit = 0;
  readonly barriers;
  public tokensCollected = 0;
  public invulnMs = 0;
  public hitFlashMs = 0;

  readonly crossings: MinibusCrossings;
  readonly drinks: MinibusDrinks;
  readonly hazards: MinibusHazards;
  readonly traffic: MinibusTraffic;
  public readonly signals: RuntimeSignal[];
  public readonly cones: RuntimeCone[];
  public readonly retenes: RuntimeReten[];
  public readonly tokens: RuntimeToken[];

  private turboTimerMs = 0;
  private turboCooldownMs = 0;
  private events: MinibusEvent[] = [];

  constructor(private readonly config: MinibusLevelConfig) {
    this.laneIndex = Math.floor(config.lanes.length / 2);
    this.x = config.lanes[this.laneIndex] ?? 480;
    this.y = config.startY;
    this.hp = config.maxHp;
    this.crossings = new MinibusCrossings(config);
    this.hazards = new MinibusHazards(config.potholes);
    this.drinks = new MinibusDrinks(config.drinks);
    this.traffic = new MinibusTraffic(config);
    this.signals = config.signals.map((def) => ({ def, resolved: false }));
    this.barriers = config.barriers.map(def => ({ def, resolved: false, hit: false }));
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
    if (this.crossings.brakeMs) return 0;
    const factor = this.turboActive ? this.config.turboMultiplier : this.hazards.slowMs ? this.config.slowFactor : 1;
    return this.config.cruiseSpeed * this.sector.speedFactor * factor;
  }

  public get progressPct(): number {
    const span = Math.max(1, this.config.startY - this.config.finishY);
    const pct = ((this.config.startY - this.y) / span) * 100;
    return Math.max(0, Math.min(100, pct));
  }

  public moveLane(direction: -1 | 1): boolean {
    if (this.status !== 'playing') return false;
    const next = Math.max(0, Math.min(this.config.lanes.length - 1, this.laneIndex + (this.drinks.inverted ? -direction : direction)));
    if (next === this.laneIndex) return false;
    this.laneIndex = next;
    return true;
  }

  public pressHorn(): void {
    if (this.status !== 'playing') return;
    if (this.crossings.brakeMs) return;
    if (this.crossings.horn()) this.events.push({ type: 'horn' });
    const bribed = this.tryBribe();
    const turboStarted = this.turboCooldownMs <= 0 && this.turboTimerMs <= 0;
    if (turboStarted) {
      const surface = this.hazards.surface;
      if (surface && this.hazards.breakActive()) {
        this.events.push({ type: 'road', surface, broken: true, x: this.x, y: this.y });
      }
      this.turboTimerMs = this.config.turboDurationMs;
      this.turboCooldownMs = this.config.turboCooldownMs;
      if (!bribed) this.events.push({ type: 'turbo', x: this.x, y: this.y });
    }
  }

  public update(deltaMs: number): void {
    if (this.status !== 'playing') return;
    this.elapsedMs += deltaMs;
    deltaMs = this.crossings.tick(deltaMs);
    if (!deltaMs) return;
    const dt = deltaMs / 1000;
    this.turboCooldownMs = Math.max(0, this.turboCooldownMs - deltaMs);
    this.invulnMs = Math.max(0, this.invulnMs - deltaMs);
    this.hitFlashMs = Math.max(0, this.hitFlashMs - deltaMs);
    if (this.turboTimerMs > 0) {
      this.turboTimerMs = Math.max(0, this.turboTimerMs - deltaMs);
    }

    this.drinks.tick(deltaMs);
    const previousX = this.x;
    const previousY = this.y;
    const targetX = (this.config.lanes[this.laneIndex] ?? 480) + this.drinks.drift;
    const maxStep = LANE_STEP_PX_PER_SEC * dt;
    this.x += Math.max(-maxStep, Math.min(maxStep, targetX - this.x));

    const fromY = this.y - CROSS_TOLERANCE;
    this.y -= this.currentSpeed * dt;
    const stop = this.crossings.approach(this.y, this.laneIndex);
    if (stop) {
      this.elapsedMs += stop.penaltyMs;
      this.events.push({ type: 'brake', x: this.x, y: this.y, penaltyMs: stop.penaltyMs });
    }
    const road = this.hazards.update(deltaMs, fromY, this.y - CROSS_TOLERANCE, this.laneIndex, this.turboActive);
    if (road) this.events.push({ ...road, x: this.x });

    const collision = this.traffic.update(this, deltaMs, previousX, previousY);
    if (collision) {
      this.addDamage(1);
      const rival = collision.kind === 'trufi' ? `TRUFI ${collision.route}` : 'TAXI';
      this.events.push({ type: 'collision', rival, x: this.x, y: this.y });
    }
    this.resolveSignals();
    this.resolveCones();
    this.resolveBarriers();
    this.resolveRetenes();
    this.resolveTokens();
    const drink = this.drinks.cross(this.y, this.laneIndex, CROSS_TOLERANCE);
    if (drink) {
      this.elapsedMs = Math.max(0, this.elapsedMs - drink.bonusMs);
      this.events.push({ type: 'drink', brand: drink.brand, bonusMs: drink.bonusMs, x: this.x, y: drink.y });
    }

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

  public get siren() {
    if (this.status !== 'playing') return undefined;
    return this.retenes.find(r => !r.resolved && !r.bribed && r.def.sirenRange &&
      this.y - r.def.y <= r.def.sirenRange)?.def;
  }

  private addDamage(amount: number): void {
    if (this.invulnMs > 0 || this.hp <= 0) return;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnMs = this.config.hitCooldownMs;
    this.hitFlashMs = 180;
  }

  private tryBribe(): boolean {
    for (const reten of this.retenes) {
      if (reten.resolved || reten.bribed || !blocksLane(reten.def, this.laneIndex)) continue;
      const dy = this.y - reten.def.y;
      if (dy < -BRIBE_ZONE_BEHIND || dy > BRIBE_ZONE_AHEAD) continue;
      reten.bribed = true;
      reten.outcome = 'paid';
      reten.paymentFrom = { x: this.x, y: this.y };
      reten.outcomeAt = this.traffic.clock;
      this.bribes += 1;
      this.elapsedMs += reten.def.bribeCostMs;
      const laneX = this.config.lanes[this.laneIndex] ?? this.x;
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

  private resolveBarriers(): void {
    for (const row of this.barriers) {
      const { def } = row;
      if (row.resolved || this.y > def.y + CROSS_TOLERANCE) continue;
      row.resolved = true;
      if (this.laneIndex !== def.lane) continue;
      row.hit = true;
      this.barriersHit++;
      this.elapsedMs += def.penaltyMs;
      this.events.push({ type: 'barrier', x: this.config.lanes[def.lane], y: def.y, penaltyMs: def.penaltyMs });
    }
  }

  private resolveRetenes(): void {
    for (const reten of this.retenes) {
      if (reten.resolved || this.y > reten.def.y + CROSS_TOLERANCE) continue;
      reten.resolved = true;
      if (!blocksLane(reten.def, this.laneIndex) || reten.bribed) continue;
      reten.outcome = 'fined';
      reten.outcomeAt = this.traffic.clock;
      this.tickets += 1;
      this.addDamage(1);
      this.y += 30;
      const laneX = this.config.lanes[this.laneIndex] ?? this.x;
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
