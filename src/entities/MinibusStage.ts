import Phaser from 'phaser';
import { SoundFX } from '../audio/SoundFX';
import { spawnBurst, spawnFloatingText } from '../effects/GameJuice';
import type { MinibusLevelConfig, MinibusLaneSignal } from '../types/minibus';
import type { MinibusEvent, MinibusRun } from './MinibusRun';

const ROADSIDE_SIGNS = [
  'PEAJE SIN VUELTO',
  'DESVÍO A NINGÚN LADO',
  'RETÉN PREVENTIVO',
  'VÍA RÁPIDA (MENTIRA)',
  'LICENCIA EN TRÁMITE',
  'NO HAY SEÑAL',
  'HORARIO DE ATENCIÓN: AYER',
  'BOCINA = TRÁMITE'
];

const SIGNAL_COLORS: Record<MinibusLaneSignal, number> = {
  red: 0xf85149,
  yellow: 0xffd33d,
  green: 0x3fb950
};

interface RetenView {
  image: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
}

/**
 * Capa visual del Nivel 5: calzada vertical de 3 carriles, señalética
 * engañosa, semáforos por carril, retenes, recibos y el minibús.
 */
export class MinibusStage {
  public readonly bus: Phaser.GameObjects.Image;
  private readonly signalLights: Phaser.GameObjects.Image[][] = [];
  private readonly tokenSprites: Phaser.GameObjects.Image[] = [];
  private readonly retenViews: RetenView[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly config: MinibusLevelConfig
  ) {
    this.buildRoad();
    this.buildSignals();
    this.buildCones();
    this.buildRetenes();
    this.buildTokens();
    const centerLane = Math.floor(config.lanes.length / 2);
    this.bus = scene.add
      .image(config.lanes[centerLane] ?? 480, config.startY, 'minibus')
      .setDepth(30);
  }

  public sync(run: MinibusRun, timeMs: number): void {
    this.bus.setPosition(run.x, run.y);
    const targetX = this.config.lanes[run.laneIndex] ?? 480;
    this.bus.setAngle(Phaser.Math.Clamp((targetX - run.x) * 0.09, -10, 10));
    this.bus.setAlpha(run.invulnMs > 0 && Math.floor(timeMs / 75) % 2 === 0 ? 0.45 : 1);
    this.bus.setScale(run.turboActive ? 1.05 : 1);
    if (run.turboActive) this.bus.setTint(0x7ff7ea);
    else if (run.hitFlashMs > 0) this.bus.setTint(0xff6b6b);
    else this.bus.clearTint();

    for (let i = 0; i < this.tokenSprites.length; i += 1) {
      const sprite = this.tokenSprites[i];
      const token = run.tokens[i];
      if (!sprite || !token) continue;
      sprite.setVisible(!token.collected);
      if (!token.collected) {
        sprite.setScale(1 + 0.06 * Math.sin(timeMs * 0.006 + i));
      }
    }
    for (let i = 0; i < this.signalLights.length; i += 1) {
      const lights = this.signalLights[i];
      const signal = run.signals[i];
      if (!lights || !signal) continue;
      const alpha = signal.resolved ? 0.35 : 1;
      for (const lamp of lights) lamp.setAlpha(alpha);
    }
    for (let i = 0; i < this.retenViews.length; i += 1) {
      const view = this.retenViews[i];
      const reten = run.retenes[i];
      if (!view || !reten) continue;
      if (reten.bribed && view.label.text !== 'COIMA PAGADA') {
        view.label.setText('COIMA PAGADA').setColor('#3fb950');
        view.image.setAlpha(0.6);
      }
    }
  }

  public handleEvent(event: MinibusEvent): void {
    const { scene } = this;
    switch (event.type) {
      case 'turbo':
        SoundFX.getInstance().playBoostPad();
        spawnFloatingText(scene, event.x, event.y - 56, '¡TURBO!', '#00f5d4');
        spawnBurst(scene, event.x, event.y + 34, 0x00f5d4, 8, 120, 5);
        break;
      case 'signal-green':
        SoundFX.getInstance().playPickup();
        spawnFloatingText(scene, event.x, event.y - 34, 'VERDE ✔', '#3fb950', '11px');
        break;
      case 'signal-yellow': {
        SoundFX.getInstance().playTrafficLightWarn();
        const penalty = (this.config.yellowPenaltyMs / 1000).toFixed(2);
        spawnFloatingText(scene, event.x, event.y - 34, `AMARILLO +${penalty}s`, '#ffd33d', '12px');
        scene.cameras.main.shake(60, 0.004);
        break;
      }
      case 'signal-red':
        SoundFX.getInstance().playTrafficFine();
        spawnFloatingText(scene, event.x, event.y - 34, '¡LUZ ROJA! MULTA', '#f85149');
        spawnBurst(scene, event.x, event.y, 0xf85149, 12, 150, 5);
        scene.cameras.main.shake(150, 0.01);
        break;
      case 'cone':
        SoundFX.getInstance().playHitstop();
        spawnFloatingText(scene, event.x, event.y - 34, '¡OBRA! GOLPE', '#f0883e');
        spawnBurst(scene, event.x, event.y, 0xf0883e, 12, 150, 5);
        scene.cameras.main.shake(130, 0.01);
        break;
      case 'bribe': {
        SoundFX.getInstance().playBusHorn();
        const cost = (event.costMs / 1000).toFixed(1);
        spawnFloatingText(scene, event.x, event.y - 46, `COIMA PAGADA +${cost}s`, '#ffa657');
        spawnBurst(scene, event.x, event.y, 0xffd33d, 12, 130, 5);
        break;
      }
      case 'reten':
        SoundFX.getInstance().playHitstop();
        spawnFloatingText(scene, event.x, event.y - 46, '¡RETÉN! MULTA', '#f85149');
        spawnBurst(scene, event.x, event.y, 0xf85149, 12, 150, 5);
        scene.cameras.main.shake(150, 0.01);
        break;
      case 'token': {
        SoundFX.getInstance().playPickup();
        const bonus = (event.bonusMs / 1000).toFixed(1);
        spawnFloatingText(scene, event.x, event.y - 30, `-${bonus}s RECIBO`, '#00f5d4');
        spawnBurst(scene, event.x, event.y, 0x00f5d4, 8, 110, 4);
        break;
      }
      case 'finish':
        spawnBurst(scene, event.x, event.y, 0x00f5d4, 16, 180, 6);
        break;
      case 'defeat':
        SoundFX.getInstance().playHitstop();
        break;
    }
  }

  private laneX(laneIndex: number): number {
    return this.config.lanes[laneIndex] ?? 480;
  }

  private buildRoad(): void {
    const { scene, config } = this;
    const roadLeft = 110;
    const roadRight = 850;
    const g = scene.add.graphics().setDepth(-20);
    g.fillStyle(0x151d27, 1);
    g.fillRect(0, 0, roadLeft, config.worldHeight);
    g.fillRect(roadRight, 0, 960 - roadRight, config.worldHeight);
    g.fillStyle(0x11161d, 1);
    g.fillRect(roadLeft, 0, roadRight - roadLeft, config.worldHeight);
    g.fillStyle(0x2a3646, 0.9);
    g.fillRect(roadLeft - 6, 0, 6, config.worldHeight);
    g.fillRect(roadRight, 0, 6, config.worldHeight);
    g.fillStyle(0x3b4655, 0.85);
    for (let y = 0; y < config.worldHeight; y += 90) {
      g.fillRect(354, y, 5, 46);
      g.fillRect(600, y, 5, 46);
    }

    const cols = 30;
    const cell = (roadRight - roadLeft) / cols;
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        g.fillStyle((col + row) % 2 === 0 ? 0xf0f6fc : 0x0d1117, 0.95);
        g.fillRect(roadLeft + col * cell, config.finishY + row * 10, cell, 10);
      }
    }
    g.fillStyle(0x00f5d4, 0.55);
    g.fillRect(roadLeft, config.startY + 46, roadRight - roadLeft, 6);

    scene.add
      .text(480, config.finishY - 44, 'META: LICENCIA AL DÍA', {
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#00f5d4',
        backgroundColor: '#0d1117',
        padding: { x: 10, y: 4 }
      })
      .setOrigin(0.5)
      .setDepth(5);
    scene.add
      .text(480, config.startY + 80, 'INICIO ▸ MINIBÚS DEL CIUDADANO', {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#8b949e'
      })
      .setOrigin(0.5)
      .setDepth(5);

    ROADSIDE_SIGNS.forEach((label, idx) => {
      const y = 320 + idx * 400;
      if (y >= config.worldHeight - 60) return;
      const leftSide = idx % 2 === 0;
      const x = leftSide ? 55 : 905;
      scene.add.rectangle(x, y, 102, 28, 0x0d1117, 0.85).setStrokeStyle(1, 0x394453, 0.9).setDepth(-18);
      scene.add
        .text(x, y, label, {
          fontSize: '8px',
          fontStyle: 'bold',
          color: '#8b949e',
          align: 'center',
          wordWrap: { width: 92 }
        })
        .setOrigin(0.5)
        .setDepth(-17);
    });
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
          .setStrokeStyle(1.5, SIGNAL_COLORS[state], 0.85)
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
      const image = this.scene.add.image(laneX, reten.y, 'minibus_police').setDepth(17);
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
      this.retenViews.push({ image, label });
    }
  }

  private buildTokens(): void {
    for (const token of this.config.tokens) {
      const sprite = this.scene.add
        .image(this.laneX(token.lane), token.y, 'minibus_token')
        .setDepth(15);
      this.tokenSprites.push(sprite);
    }
  }
}
