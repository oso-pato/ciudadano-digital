import { BUS_FRAMES } from '../assets/MinibusPixelArt';
import { MinibusRushFX } from './MinibusRushFX';
import { signalPhase } from './MinibusTraffic';
import Phaser from 'phaser';
import { buildRoad } from './MinibusRoadBuilder';
import { playMinibusFX } from './MinibusFX';
import type { MinibusLevelConfig, MinibusLaneSignal } from '../types/minibus';
import type { MinibusEvent, MinibusRun } from './MinibusRun';

const SIGNAL_COLORS: Record<MinibusLaneSignal, number> = {
  red: 0xf85149,
  yellow: 0xffd33d,
  green: 0x3fb950
};

interface RetenView {
  officer: Phaser.GameObjects.Image;
  partner?: Phaser.GameObjects.Image;
  image: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
}

/**
 * Capa visual del Nivel 5: calzada vertical de 3 carriles, señalética
 * engañosa, semáforos por carril, retenes, recibos y el minibús.
 */
export class MinibusStage {
  private readonly rush: MinibusRushFX;
  private readonly cars;
  private readonly bottles;
  private readonly holes;
  public readonly bus: Phaser.GameObjects.Image;
  private readonly signalLights: Phaser.GameObjects.Image[][] = [];
  private readonly expressLabels = new Map<Phaser.GameObjects.Image, Phaser.GameObjects.Text>();
  private readonly tokenSprites: Phaser.GameObjects.Image[] = [];
  private readonly retenViews: RetenView[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly config: MinibusLevelConfig
  ) {
    this.rush = new MinibusRushFX(scene, config);
    buildRoad(scene, config);
    this.cars = config.vehicles.map(def => ({
      body: scene.add.image(0, 0, 'taxi').setDepth(20),
      lamp: scene.add.text(0, 0, def.toLane > def.lane ? '▶' : '◀', {
        color: '#ffcf33', fontSize: '24px', backgroundColor: '#161925'
      }).setOrigin(0.5).setDepth(21)
    }));
    this.holes = config.potholes.map(def => scene.add.image(this.laneX(def.lane), def.y, def.kind).setDepth(7));
    this.bottles = config.drinks.map(def => {
      const bottle = scene.add.image(0, 0, def.brand);
      const label = scene.add.text(0, 38, `${def.brand} -${def.bonusMs / 1000}s`, {
        fontSize: '13px', fontStyle: 'bold', color: '#ffdb74', backgroundColor: '#111827',
        padding: { x: 5, y: 2 }
      }).setOrigin(0.5, 0);
      return scene.add.container(this.laneX(def.lane), def.y, [bottle, label]).setDepth(16);
    });
    this.buildSignals();
    this.buildCones();
    this.buildRetenes();
    this.buildTokens();
    const centerLane = Math.floor(config.lanes.length / 2);
    this.bus = scene.add
      .image(config.lanes[centerLane] ?? 480, config.startY, 'minibus')
      .setDepth(30);
  }

  public destroy(): void {
    this.rush.destroy();
  }

  public sync(run: MinibusRun, timeMs: number): void {
    this.rush.sync(run);
    run.drinks.bottles.forEach(({ resolved, def }, i) => {
      this.bottles[i].setVisible(!resolved).setY(def.y + Math.round(3 * Math.sin(timeMs / 135)));
    });
    run.traffic.vehicles.forEach(({ x, y, warning, def }, i) => {
      const { body, lamp } = this.cars[i];
      body.setPosition(x, y);
      lamp.setPosition(x + Math.sign(def.toLane - def.lane) * 34, y + 24)
        .setVisible(warning && run.traffic.clock % 250 < 170);
    });
    run.traffic.holes.forEach((hole, i) => this.holes[i].setVisible(!hole.broken));
    const rolling = Math.floor(run.traffic.clock / 115) % 2;
    const frame = run.hitFlashMs ? 3 : run.drinks.inverted ? 4 : run.turboActive ? 2 : rolling;
    if (this.bus.texture.key !== BUS_FRAMES[frame]) this.bus.setTexture(BUS_FRAMES[frame]);
    this.bus.setPosition(Math.round(run.x), Math.round(run.y));
    const targetX = this.config.lanes[run.laneIndex] ?? 480;
    const lean = run.drinks.inverted ? 0.24 : 0.09;
    this.bus.setAngle(Phaser.Math.Clamp((targetX - run.x) * lean, -15, 15));
    this.bus.setAlpha(run.invulnMs > 0 && Math.floor(timeMs / 75) % 2 === 0 ? 0.45 : 1);

    if (run.hitFlashMs > 0) this.bus.setTint(0xff6b6b);
    else if (run.turboActive) this.bus.setTint(0x7ff7ea);
    else if (run.traffic.slowMs) this.bus.setTint(0xbb88ff);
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
    for (let i = 0; i < this.retenViews.length; i += 1) {
      const view = this.retenViews[i];
      const reten = run.retenes[i];
      if (!view || !reten) continue;
      const offer = !reten.resolved && !reten.bribed && Math.floor(run.traffic.clock / 380) % 2;
      const pose = offer ? 'cop_offer' : 'cop_corrupt';
      if (view.officer.texture.key !== pose) view.officer.setTexture(pose);
      if (reten.bribed && view.label.text !== 'COIMA PAGADA') {
        view.label.setText('COIMA PAGADA').setColor('#3fb950');
        view.partner?.setAlpha(0.5);
        view.image.setAlpha(0.6);
        if (!view.partner) view.image.setVisible(false);
      }
    }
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
            fontSize: '9px',
            fontStyle: 'bold',
            color: '#8b949e'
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
            fontSize: '9px',
            fontStyle: 'bold',
            color: '#ffd33d',
            align: 'center'
          })
          .setOrigin(0.5)
          .setDepth(16);
      }
    }
  }

  private buildRetenes(): void {
    for (const reten of this.config.retenes) {
      const laneX = this.laneX(reten.lane);
      const texture = reten.secondLane === undefined ? 'minibus_barrier' : 'minibus_police';
      const image = this.scene.add.image(laneX, reten.y, texture).setDepth(17);
      const side = reten.lane === this.config.lanes.length - 1 ? -1 : 1;
      const officer = this.scene.add.image(laneX + side * 82, reten.y, 'cop_corrupt').setDepth(18);
      const label = this.scene.add
        .text(laneX, reten.y - 42, reten.label ?? 'COIMA $50 • BOCINA', {
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#ffa657',
          stroke: '#0d1117',
          strokeThickness: 2
        })
        .setOrigin(0.5)
        .setDepth(18);
      const partner = reten.secondLane === undefined ? undefined :
        this.scene.add.image(this.laneX(reten.secondLane), reten.y, 'minibus_police').setDepth(17);
      this.retenViews.push({ image, label, partner, officer });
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
