import { MinibusDuelView } from './MinibusDuelView';
import { MinibusCrossingView } from './MinibusCrossingView';
import { MinibusCheckpoints } from './MinibusCheckpoints';
import { drinkName } from './MinibusDrinks';
import { BUS_FRAMES } from '../assets/MinibusPixelArt';
import { MinibusRushFX } from './MinibusRushFX';
import { signalPhase } from './MinibusTraffic';
import Phaser from 'phaser';
import { buildRoad } from './MinibusRoadBuilder';
import { MinibusSkidFX, playMinibusFX } from './MinibusFX';
import type { MinibusLevelConfig, MinibusLaneSignal } from '../types/minibus';
import type { MinibusEvent, MinibusRun } from './MinibusRun';

const SIGNAL_COLORS: Record<MinibusLaneSignal, number> = {
  red: 0xf85149,
  yellow: 0xffd33d,
  green: 0x3fb950
};

/**
 * Capa visual del Nivel 5: calzada vertical de 3 carriles, señalética
 * engañosa, semáforos por carril, retenes, recibos y el minibús.
 */
export class MinibusStage {
  private readonly duel: MinibusDuelView;
  private readonly crossings: MinibusCrossingView;
  private readonly rush: MinibusRushFX;
  private readonly skid: MinibusSkidFX;
  private readonly cars;
  private readonly bottles;
  private readonly holes;
  private lastBusX: number;
  private lastTick = 0;
  public readonly bus: Phaser.GameObjects.Image;
  private readonly signalLights: Phaser.GameObjects.Image[][] = [];
  private readonly expressLabels = new Map<Phaser.GameObjects.Image, Phaser.GameObjects.Text>();
  private readonly tokenSprites: Phaser.GameObjects.Image[] = [];
  private readonly checkpoints: MinibusCheckpoints;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly config: MinibusLevelConfig
  ) {
    this.rush = new MinibusRushFX(scene, config);
    this.skid = new MinibusSkidFX(scene);
    buildRoad(scene, config);
    this.duel = new MinibusDuelView(scene);
    this.crossings = new MinibusCrossingView(scene, config);
    this.cars = config.vehicles.map(def => {
      const key = def.kind === 'trufi' ? `trufi_${def.route}` : 'taxi';
      return {
        body: scene.add.image(0, 0, key).setDepth(20),
        lamp: scene.add.image(0, 0, 'trufi_indicator').setFlipX(def.toLane < def.lane).setDepth(21)
      };
    });
    this.holes = config.potholes.map(def => {
      const x = this.laneX(def.lane);
      return def.lengthPx
        ? scene.add.tileSprite(x, def.y, scene.textures.getFrame(def.kind).width, def.lengthPx, def.kind).setDepth(7)
        : scene.add.image(x, def.y, def.kind).setDepth(7);
    });
    this.bottles = config.drinks.map(def => {
      const brand = drinkName(def);
      const bottle = scene.add.image(0, 0, brand);
      const label = scene.add.text(0, 38, `${brand} -${def.bonusMs / 1000}s`, {
        fontSize: '13px', fontStyle: 'bold', color: '#ffdb74', backgroundColor: '#111827',
        padding: { x: 5, y: 2 }
      }).setOrigin(0.5, 0);
      return scene.add.container(this.laneX(def.lane), def.y, [bottle, label]).setDepth(16);
    });
    this.buildSignals();
    this.buildCones();
    this.checkpoints = new MinibusCheckpoints(scene, config);
    this.buildTokens();
    const centerLane = Math.floor(config.lanes.length / 2);
    this.bus = scene.add
      .image(config.lanes[centerLane] ?? 480, config.startY, 'minibus')
      .setDepth(30);
    this.lastBusX = this.bus.x;
  }

  public destroy(): void {
    this.duel.destroy();
    this.crossings.destroy();
    this.rush.destroy();
    this.skid.destroy();
    for (const { body, lamp } of this.cars) {
      body.destroy();
      lamp.destroy();
    }
  }

  public sync(run: MinibusRun, timeMs: number): void {
    this.duel.sync(run.duel);
    if (run.duel.active) return;
    this.rush.sync(run);
    this.crossings.sync(run.crossings, timeMs);
    run.drinks.bottles.forEach(({ resolved, def }, i) => {
      this.bottles[i].setVisible(!resolved).setY(def.y + Math.round(3 * Math.sin(timeMs / 135)));
    });
    run.traffic.vehicles.forEach(({ x, y, warning, def, turn, signalAt, resolved }, i) => {
      const { body, lamp } = this.cars[i];
      const side = Math.sign(def.toLane - def.lane);
      body.setPosition(Math.round(x), Math.round(y)).setAngle(side * 14 * Math.sin(Math.PI * turn));
      lamp.setPosition(Math.round(x + side * 47), Math.round(y + 24))
        .setVisible(!resolved && (warning || (turn > 0 && turn < 1)))
        .setAlpha((run.traffic.clock - signalAt) % 240 < 150 ? 1 : 0.45);
    });
    run.hazards.patches.forEach((hole, i) => this.holes[i].setVisible(!hole.broken));
    const rolling = Math.floor(run.traffic.clock / 115) % 2;
    const frame = run.hitFlashMs || run.crossings.brakeMs ? 3 : run.drinks.inverted ? 4 : run.turboActive ? 2 : rolling;
    if (this.bus.texture.key !== BUS_FRAMES[frame]) this.bus.setTexture(BUS_FRAMES[frame]);
    const bump = run.hazards.slowMs ? Math.sin(run.traffic.clock / 18) * 3 : 0;
    this.bus.setPosition(Math.round(run.x), Math.round(run.y + bump));
    const dt = run.traffic.clock - this.lastTick;
    if (dt > 0) {
      const lean = run.drinks.inverted ? -run.drinks.drift * 0.24 : (run.x - this.lastBusX) * 10 / dt;
      const target = Phaser.Math.Clamp(lean, -15, 15);
      this.bus.setAngle(target + (this.bus.angle - target) * Math.exp(-dt / 50));
      this.lastTick = run.traffic.clock;
      this.lastBusX = run.x;
    }
    this.skid.sync(run, this.bus.rotation);
    this.bus.setAlpha(run.invulnMs > 0 && Math.floor(timeMs / 75) % 2 === 0 ? 0.45 : 1);

    if (run.hitFlashMs > 0) this.bus.setTint(0xff6b6b);
    else if (run.turboActive) this.bus.setTint(0x7ff7ea);
    else if (run.hazards.surface) this.bus.setTint(run.hazards.surface === 'oil' ? 0xbb88ff : 0xffd09e);
    else this.bus.clearTint();

    for (let i = 0; i < this.tokenSprites.length; i += 1) {
      const sprite = this.tokenSprites[i];
      const token = run.tokens[i];
      if (!sprite || !token) continue;
      sprite.setVisible(!token.collected);
      this.expressLabels.get(sprite)?.setVisible(!token.collected);
      if (!token.collected) {
        sprite.setScale(1 + 0.06 * Math.sin(timeMs * 0.006 + i));
      }
    }
    for (let i = 0; i < this.signalLights.length; i += 1) {
      const lights = this.signalLights[i];
      const signal = run.signals[i];
      if (!lights || !signal) continue;
      if (signal.resolved) {
        for (const lamp of lights) lamp.setAlpha(0.35);
        continue;
      }
      if (!signal.def.cycleMs) continue;
      const phase = signalPhase(signal.def, run.traffic.clock);
      lights.forEach((lamp, lane) => {
        lamp.setTexture(`minibus_light_${phase.lanes[lane]}`);
        lamp.setAlpha(phase.warning && run.traffic.clock % 150 < 75 ? 0.4 : 1);
      });
    }
    this.checkpoints.sync(run);
  }

  public handleEvent(event: MinibusEvent): void {
    playMinibusFX(this.scene, this.config, event);
  }

  private laneX(laneIndex: number): number {
    return this.config.lanes[laneIndex] ?? 480;
  }

  private buildSignals(): void {
    for (const signal of this.config.signals) {
      this.scene.add.rectangle(480, signal.y, 740, 10, 0xffffff, 0.16).setDepth(8);
      if (signal.label) {
        this.scene.add
          .text(480, signal.y + 24, signal.label, {
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#ffe7a8'
          })
          .setOrigin(0.5)
          .setDepth(9);
      }
      const lamps = this.config.lanes.map((laneX, laneIndex) => {
        const state = signal.lanes[laneIndex] ?? 'green';
        this.scene.add
          .rectangle(laneX, signal.y - 30, 88, 50, 0x0d1117, 0.6)
          .setStrokeStyle(1.5, signal.cycleMs ? 0xddeeff : SIGNAL_COLORS[state], 0.85)
          .setDepth(13);
        return this.scene.add
          .image(laneX, signal.y - 30, `minibus_light_${state}`)
          .setDepth(14);
      });
      this.signalLights.push(lamps);
    }
  }

  private buildCones(): void {
    for (const cone of this.config.cones) {
      const laneX = this.laneX(cone.lane);
      this.scene.add.image(laneX, cone.y, 'minibus_cone').setDepth(16);
      if (cone.signLabel) {
        const sideX = cone.lane === 0 ? 900 : 60;
        this.scene.add
          .rectangle(sideX, cone.y - 8, 104, 28, 0x1a1206, 0.95)
          .setStrokeStyle(1.5, 0xffd33d, 0.9)
          .setDepth(15);
        this.scene.add
          .text(sideX, cone.y - 8, cone.signLabel, {
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#ffe27a',
            align: 'center'
          })
          .setOrigin(0.5)
          .setDepth(16);
      }
    }
  }

  private buildTokens(): void {
    for (const token of this.config.tokens) {
      const sprite = this.scene.add
        .image(this.laneX(token.lane), token.y, 'minibus_token')
        .setDepth(15);
      if (token.express) {
        sprite.setTint(0xffd34a);
        this.expressLabels.set(sprite, this.scene.add.text(sprite.x + 34, token.y, 'EXPRESS', {
          fontSize: '12px', color: '#ffd34a', backgroundColor: '#11161d'
        }).setOrigin(0, 0.5).setDepth(16));
      }
      this.tokenSprites.push(sprite);
    }
  }
}
