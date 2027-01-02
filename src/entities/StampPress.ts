import Phaser from 'phaser';
import { SoundFX } from '../audio/SoundFX';
import { spawnBurst, spawnFloatingText, spawnShockwaveRing } from '../effects/GameJuice';
import type { StampPressDef } from '../types/game';
import type { Player } from './Player';

type StampPressPhase = 'idle' | 'telegraph' | 'slam';

interface RuntimePress {
  def: StampPressDef;
  plate: Phaser.GameObjects.Image;
  column: Phaser.GameObjects.Image;
  zone: Phaser.Physics.Arcade.Image;
  label?: Phaser.GameObjects.Text;
  lastPhase: StampPressPhase;
}

export interface StampPressTelemetry {
  count: number;
  telegraph: number;
  slam: number;
  hits: number;
}

const DEFAULT_PLATE_WIDTH = 96;
const DEFAULT_TRAVEL = 130;
const DEFAULT_DAMAGE = 1;
const DEFAULT_LABEL = 'SELLO DENEGADO';

/**
 * Prensas rítmicas de "Sello Denegado".
 * El ciclo es 100% determinista (avanza con delta, sin timers) para que los
 * tests E2E puedan medir la cadencia real y para no dejar callbacks colgando.
 */
export class StampPressManager {
  private readonly presses: RuntimePress[] = [];
  private readonly zones: Phaser.Physics.Arcade.StaticGroup;
  private elapsedMs = 0;
  private hits = 0;
  private destroyed = false;
  private readonly onSceneShutdown: () => void;

  constructor(
    private readonly scene: Phaser.Scene,
    defs: StampPressDef[],
    private readonly player: Player
  ) {
    this.zones = scene.physics.add.staticGroup();
    defs.forEach((def, index) => this.presses.push(this.buildPress(def, index)));

    scene.physics.add.overlap(player, this.zones, (_playerObj, zoneObj) => {
      this.handleZoneTouch(zoneObj as Phaser.Physics.Arcade.Image);
    });

    this.onSceneShutdown = (): void => this.destroy();
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onSceneShutdown);
  }

  public update(deltaMs: number): void {
    if (this.destroyed) return;
    this.elapsedMs += deltaMs;
    for (const press of this.presses) this.updatePress(press);
  }

  public getTelemetry(): StampPressTelemetry {
    let telegraph = 0;
    let slam = 0;
    for (const press of this.presses) {
      const phase = this.getPhase(press.def);
      if (phase === 'slam') slam += 1;
      else if (phase === 'telegraph') telegraph += 1;
    }
    return { count: this.presses.length, telegraph, slam, hits: this.hits };
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.scene.events.removeListener(Phaser.Scenes.Events.SHUTDOWN, this.onSceneShutdown);
    for (const press of this.presses) {
      if (press.plate.active) press.plate.destroy();
      if (press.column.active) press.column.destroy();
      if (press.zone.active) press.zone.destroy();
      press.label?.destroy();
    }
    this.presses.length = 0;
  }

  private buildPress(def: StampPressDef, index: number): RuntimePress {
    const plateWidth = def.plateWidth ?? DEFAULT_PLATE_WIDTH;
    const travel = def.travel ?? DEFAULT_TRAVEL;
    const raisedY = def.floorY - travel;

    const zone = this.zones.create(def.x, def.floorY, 'stamp_press_zone') as Phaser.Physics.Arcade.Image;
    zone.setDisplaySize(plateWidth, 30).setDepth(13).setAlpha(0.55);
    zone.refreshBody();
    zone.setData('pressIndex', index);

    const column = this.scene.add
      .image(def.x, raisedY - 75, 'stamp_press_frame')
      .setDisplaySize(44, 150)
      .setDepth(18);
    const plate = this.scene.add
      .image(def.x, raisedY, 'stamp_press_plate')
      .setDisplaySize(plateWidth, 34)
      .setDepth(22);
    const label = this.scene.add
      .text(def.x, raisedY - 164, def.label ?? DEFAULT_LABEL, {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffd0cc',
        stroke: '#0d1117',
        strokeThickness: 3
      })
      .setOrigin(0.5)
      .setDepth(19);

    return { def, plate, column, zone, label, lastPhase: this.getPhase(def) };
  }

  private updatePress(press: RuntimePress): void {
    const def = press.def;
    const period = this.periodOf(def);
    const travel = def.travel ?? DEFAULT_TRAVEL;
    const raisedY = def.floorY - travel;
    const slamStart = period - def.slamMs;
    const telegraphStart = slamStart - def.telegraphMs;
    const t = Phaser.Math.Wrap(this.elapsedMs + (def.offsetMs ?? 0), 0, period);
    const phase = this.getPhase(def);

    if (phase === 'slam') {
      press.plate.setY(def.floorY - 20);
      press.plate.setTint(0xffd0cc);
      press.zone.setAlpha(1);
      press.label?.setColor('#ffffff');
    } else if (phase === 'telegraph') {
      const progress = Phaser.Math.Clamp((t - telegraphStart) / Math.max(1, def.telegraphMs), 0, 1);
      const pulse = 0.5 + 0.5 * Math.sin(t / 55);
      press.plate.setY(raisedY - Math.sin(t / 35) * 2);
      press.plate.setTint(0xffe566);
      press.zone.setAlpha(0.55 + 0.4 * progress * (0.6 + 0.4 * pulse));
      press.label?.setColor(pulse > 0.5 ? '#ffe566' : '#ffd0cc');
    } else {
      press.plate.clearTint();
      press.zone.setAlpha(0.5);
      press.label?.setColor('#ffd0cc');
      press.plate.setY(Phaser.Math.Linear(press.plate.y, raisedY, 0.3));
    }

    if (phase !== press.lastPhase) {
      this.onPhaseChange(press, phase);
      press.lastPhase = phase;
    }
  }

  private onPhaseChange(press: RuntimePress, phase: StampPressPhase): void {
    const isNearPlayer = Math.abs(this.player.x - press.def.x) < 620;
    if (phase === 'telegraph') {
      if (isNearPlayer) SoundFX.getInstance().playStampPressTelegraph();
      return;
    }
    if (phase !== 'slam') return;

    if (isNearPlayer) {
      SoundFX.getInstance().playStampPressSlam();
      this.scene.cameras.main.shake(90, 0.004);
    }
    spawnBurst(this.scene, press.def.x, press.def.floorY, 0xffd33d, 8, 110, 4);
    spawnShockwaveRing(this.scene, press.def.x, press.def.floorY, 0xf85149, 46);
    spawnFloatingText(this.scene, press.def.x, press.def.floorY - 62, '¡DENEGADO!', '#ff7b72', '11px');
  }

  private handleZoneTouch(zone: Phaser.Physics.Arcade.Image): void {
    const index = zone.getData('pressIndex') as number | undefined;
    if (index === undefined) return;
    const press = this.presses[index];
    if (!press || this.getPhase(press.def) !== 'slam') return;

    const awayFromPress = this.player.x < press.def.x ? -260 : 260;
    const landed = this.player.takeDamage(press.def.damage ?? DEFAULT_DAMAGE, awayFromPress);
    if (!landed) return;

    this.hits += 1;
    spawnBurst(this.scene, this.player.x, this.player.y - 10, 0xf85149, 12, 150, 5);
    spawnFloatingText(
      this.scene,
      this.player.x,
      this.player.y - 34,
      '¡SELLO DENEGADO!',
      '#f85149'
    );
  }

  private getPhase(def: StampPressDef): StampPressPhase {
    const period = this.periodOf(def);
    const t = Phaser.Math.Wrap(this.elapsedMs + (def.offsetMs ?? 0), 0, period);
    const slamStart = period - def.slamMs;
    if (t >= slamStart) return 'slam';
    if (t >= slamStart - def.telegraphMs) return 'telegraph';
    return 'idle';
  }

  private periodOf(def: StampPressDef): number {
    return Math.max(def.telegraphMs + def.slamMs + 1, def.periodMs);
  }
}

export function createStampPresses(
  scene: Phaser.Scene,
  defs: StampPressDef[] | undefined,
  player: Player
): StampPressManager | undefined {
  if (!defs || defs.length === 0) return undefined;
  return new StampPressManager(scene, defs, player);
}
