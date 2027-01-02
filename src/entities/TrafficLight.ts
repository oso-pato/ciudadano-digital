import Phaser from 'phaser';
import { SoundFX } from '../audio/SoundFX';
import { spawnBurst, spawnFloatingText, spawnShockwaveRing } from '../effects/GameJuice';
import type { TrafficLightDef, TrafficLightState } from '../types/game';
import type { Player } from './Player';

interface RuntimeLight {
  def: TrafficLightDef;
  pole: Phaser.GameObjects.Image;
  housing: Phaser.GameObjects.Image;
  lamps: Record<TrafficLightState, Phaser.GameObjects.Image>;
  zone: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
  lastState: TrafficLightState;
  lastViolationMs: number;
}

export interface TrafficLightTelemetry {
  count: number;
  state: TrafficLightState | null;
  violations: number;
}

const DEFAULT_WIDTH = 220;
const DEFAULT_COOLDOWN_MS = 1700;
const DEFAULT_DAMAGE = 1;
const STATE_COLORS: Record<TrafficLightState, number> = {
  green: 0x3fb950,
  yellow: 0xffd33d,
  red: 0xf85149
};
const STATE_LABELS: Record<TrafficLightState, string> = {
  green: 'VERDE',
  yellow: 'AMARILLO',
  red: 'ROJO'
};

/**
 * Semáforos de "Tránsito y Licencias".
 * El ciclo es 100% determinista (avanza con delta, sin timers ni tweens) para que
 * los tests E2E midan la cadencia real y para no dejar callbacks vivos tras [R].
 * En luz roja, moverse (o saltar/dashear) dentro de la zona aplica una multa.
 */
export class TrafficLightManager {
  private readonly lights: RuntimeLight[] = [];
  private readonly onSceneShutdown: () => void;
  private elapsedMs = 0;
  private violations = 0;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    defs: TrafficLightDef[],
    private readonly player: Player
  ) {
    defs.forEach((def, index) => this.lights.push(this.buildLight(def, index)));
    this.onSceneShutdown = (): void => this.destroy();
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onSceneShutdown);
  }

  public update(deltaMs: number): void {
    if (this.destroyed) return;
    this.elapsedMs += deltaMs;

    for (const light of this.lights) {
      const state = this.stateOf(light.def);
      this.render(light, state);
      if (state !== light.lastState) {
        this.onStateChange(light, state);
        light.lastState = state;
      }
      if (state === 'red') this.maybeFine(light);
    }
  }

  public getTelemetry(): TrafficLightTelemetry {
    let nearest: RuntimeLight | null = null;
    let nearestDistance = Number.POSITIVE_INFINITY;
    for (const light of this.lights) {
      const distance = Math.abs(this.player.x - light.def.x);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = light;
      }
    }
    return {
      count: this.lights.length,
      state: nearest ? this.stateOf(nearest.def) : null,
      violations: this.violations
    };
  }

  /** El jugador está parado dentro de una zona de semáforo en rojo. */
  public isStoppedInRedLight(): boolean {
    const body = this.player.arcadeBody;
    const grounded = body.blocked.down || body.touching.down;
    if (Math.abs(body.velocity.x) > 20 || this.player.isDashing || !grounded) return false;
    let nearest: RuntimeLight | null = null;
    let nearestDistance = Number.POSITIVE_INFINITY;
    for (const light of this.lights) {
      const distance = Math.abs(this.player.x - light.def.x);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = light;
      }
    }
    if (!nearest) return false;
    const width = nearest.def.width ?? DEFAULT_WIDTH;
    return (
      this.stateOf(nearest.def) === 'red' &&
      Math.abs(this.player.x - nearest.def.x) <= width / 2
    );
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.scene.events.removeListener(Phaser.Scenes.Events.SHUTDOWN, this.onSceneShutdown);

    // Limpieza sprite a sprite: nunca staticGroup.clear(true, true) en SHUTDOWN.
    for (const light of this.lights) {
      if (light.pole.active) light.pole.destroy();
      if (light.housing.active) light.housing.destroy();
      if (light.zone.active) light.zone.destroy();
      if (light.label.active) light.label.destroy();
      for (const lamp of Object.values(light.lamps)) {
        if (lamp.active) lamp.destroy();
      }
    }
    this.lights.length = 0;
  }

  public stateOf(def: TrafficLightDef): TrafficLightState {
    const cycle = Math.max(1, def.greenMs + def.yellowMs + def.redMs);
    const t = Phaser.Math.Wrap(this.elapsedMs + (def.offsetMs ?? 0), 0, cycle);
    if (t < def.greenMs) return 'green';
    if (t < def.greenMs + def.yellowMs) return 'yellow';
    return 'red';
  }

  private buildLight(def: TrafficLightDef, index: number): RuntimeLight {
    const housingY = def.floorY - 165;
    const pole = this.scene.add
      .image(def.x, def.floorY - 75, 'traffic_light_pole')
      .setDepth(14);
    const housing = this.scene.add
      .image(def.x, housingY, 'traffic_light_housing')
      .setDepth(15);
    const lamps: Record<TrafficLightState, Phaser.GameObjects.Image> = {
      red: this.scene.add.image(def.x, housingY - 28, 'traffic_lamp_red').setDepth(16),
      yellow: this.scene.add.image(def.x, housingY, 'traffic_lamp_yellow').setDepth(16),
      green: this.scene.add.image(def.x, housingY + 28, 'traffic_lamp_green').setDepth(16)
    };
    const zone = this.scene.add
      .rectangle(def.x, def.floorY + 2, def.width ?? DEFAULT_WIDTH, 16, 0x3fb950, 0.28)
      .setStrokeStyle(3, 0x3fb950, 1)
      .setDepth(13);
    const label = this.scene.add
      .text(def.x, housingY - 62, def.label ?? 'SEMÁFORO', {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f0f6fc',
        stroke: '#0d1117',
        strokeThickness: 3
      })
      .setOrigin(0.5)
      .setDepth(16);

    zone.setData('lightIndex', index);
    return {
      def,
      pole,
      housing,
      lamps,
      zone,
      label,
      lastState: this.stateOf(def),
      lastViolationMs: -DEFAULT_COOLDOWN_MS
    };
  }

  private render(light: RuntimeLight, state: TrafficLightState): void {
    for (const key of Object.keys(light.lamps) as TrafficLightState[]) {
      const lamp = light.lamps[key];
      lamp.setAlpha(key === state ? 1 : 0.22);
      lamp.setScale(key === state ? 1 + 0.08 * Math.sin(this.elapsedMs / 120) : 1);
    }
    const color = STATE_COLORS[state];
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsedMs / 140);
    light.zone.setFillStyle(color, state === 'red' ? 0.38 + pulse * 0.16 : state === 'yellow' ? 0.3 : 0.2);
    light.zone.setStrokeStyle(state === 'green' ? 3 : 4, color, 1);
    light.label.setText(`${light.def.label ?? 'SEMÁFORO'} • ${STATE_LABELS[state]}`);
    light.label.setColor(state === 'red' ? '#ffd0cc' : state === 'yellow' ? '#ffe566' : '#b7f7c2');
  }

  private onStateChange(light: RuntimeLight, state: TrafficLightState): void {
    const nearPlayer = Math.abs(this.player.x - light.def.x) < 720;
    if (!nearPlayer) return;

    if (state === 'yellow') {
      SoundFX.getInstance().playTrafficLightWarn();
      spawnFloatingText(this.scene, light.def.x, light.def.floorY - 210, '¡PREPARA EL FRENO!', '#ffd33d', '11px');
    } else if (state === 'red') {
      spawnFloatingText(this.scene, light.def.x, light.def.floorY - 210, '¡LUZ ROJA! DETENTE', '#f85149', '11px');
    }
  }

  private maybeFine(light: RuntimeLight): void {
    const def = light.def;
    const width = def.width ?? DEFAULT_WIDTH;
    if (Math.abs(this.player.x - def.x) > width / 2) return;
    if (this.player.hp <= 0 || this.player.isFrozen) return;
    if (!this.isViolatingMovement()) return;

    const cooldown = def.violationCooldownMs ?? DEFAULT_COOLDOWN_MS;
    if (this.elapsedMs - light.lastViolationMs < cooldown) return;
    light.lastViolationMs = this.elapsedMs;

    const knockback = this.player.x < def.x ? -240 : 240;
    const landed = this.player.takeDamage(def.damage ?? DEFAULT_DAMAGE, knockback, true);
    if (!landed) return;

    this.violations += 1;
    SoundFX.getInstance().playTrafficFine();
    spawnBurst(this.scene, this.player.x, this.player.y - 10, 0xf85149, 12, 150, 5);
    spawnShockwaveRing(this.scene, this.player.x, this.player.y, 0xf85149, 40);
    spawnFloatingText(this.scene, this.player.x, this.player.y - 40, '¡LUZ ROJA! MULTA', '#f85149', '14px');
    this.scene.cameras.main.shake(110, 0.008);
  }

  /** Moverse en horizontal, saltar o dashear cuentan como infracción en luz roja. */
  private isViolatingMovement(): boolean {
    const body = this.player.arcadeBody;
    const grounded = body.blocked.down || body.touching.down;
    return Math.abs(body.velocity.x) > 20 || this.player.isDashing || !grounded;
  }
}

export function createTrafficLights(
  scene: Phaser.Scene,
  defs: TrafficLightDef[] | undefined,
  player: Player
): TrafficLightManager | undefined {
  if (!defs || defs.length === 0) return undefined;
  return new TrafficLightManager(scene, defs, player);
}
