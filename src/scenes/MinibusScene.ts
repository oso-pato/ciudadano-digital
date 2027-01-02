import { ProgressMarkers } from '../entities/ProgressMarkers';
import Phaser from 'phaser';
import { SoundFX } from '../audio/SoundFX';
import { MINIBUS_CONFIG, MINIBUS_LEVEL } from '../data/levelDefs/minibus';
import { MinibusRun } from '../entities/MinibusRun';
import { MinibusStage } from '../entities/MinibusStage';
import { scaleTargetTimes } from '../stats/difficulty';
import { LevelStatsBridge } from './LevelStatsBridge';
import { saveBestTimeMs } from '../utils/storage';
import { emitMinibusTelemetry } from './MinibusTelemetry';

const BUS_SCREEN_Y = 380;

/**
 * Nivel 5 — Tránsito Vertical: Minibús del Ciudadano Digital.
 * Escena autocontenida de avance vertical por 3 carriles con 3 controles:
 * IZQ (←/A), DER (→/D) y TURBO/BOCINA (Espacio/Shift/J).
 */
export class MinibusScene extends Phaser.Scene {
  private run!: MinibusRun;
  private stage!: MinibusStage;
  private stats!: LevelStatsBridge;
  private level = MINIBUS_LEVEL;
  private victoryHandled = false;
  private keyboardRef: Phaser.Input.Keyboard.KeyboardPlugin | null = null;

  private readonly onLeft = (): void => {
    this.run?.moveLane(-1);
  };
  private readonly onRight = (): void => {
    this.run?.moveLane(1);
  };
  private readonly onHorn = (): void => {
    this.run?.pressHorn();
  };
  private readonly onRestart = (): void => {
    this.scene.restart();
  };
  private readonly onMenu = (): void => {
    this.scene.stop('HudScene');
    this.scene.start('MenuScene');
  };
  private readonly onNext = (): void => {
    if (this.run?.status === 'victory') this.onMenu();
  };

  constructor() {
    super({ key: 'MinibusScene' });
  }

  public create(): void {
    this.stats = new LevelStatsBridge(this, 'minibus');
    this.level = { ...MINIBUS_LEVEL, targetTimes: scaleTargetTimes(MINIBUS_LEVEL.targetTimes, this.stats.difficulty) };
    this.run = new MinibusRun(MINIBUS_CONFIG, this.stats.difficulty);
    this.victoryHandled = false;

    this.cameras.main.setBackgroundColor(MINIBUS_LEVEL.backgroundColor);
    this.cameras.main.setBounds(0, 0, 960, MINIBUS_CONFIG.worldHeight);
    this.stage = new MinibusStage(this, MINIBUS_CONFIG);
    new ProgressMarkers(this, this.stats.milestones, {
      startX: MINIBUS_CONFIG.lanes[0], endX: MINIBUS_CONFIG.lanes[0], startY: MINIBUS_CONFIG.startY, endY: MINIBUS_CONFIG.finishY
    });
    this.syncCamera();
    this.stage.sync(this.run, 0);
    this.bindInput();

    // Conservar los controles táctiles durante restart(), incluso si el dedo sigue pulsado.
    if (this.scene.isActive('HudScene')) this.scene.bringToTop('HudScene');
    else this.scene.launch('HudScene');
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.emitTelemetry();
  }

  public override update(time: number, delta: number): void {
    if (!this.run) return;
    this.run.update(delta);
    for (const event of this.run.consumeEvents()) {
      this.stage.handleEvent(event);
    }
    if (this.run.status === 'victory' && !this.victoryHandled) {
      this.victoryHandled = true;
      if (this.stats.difficulty === 'normal') saveBestTimeMs('minibus', this.run.elapsedMs);
      SoundFX.getInstance().playVictory();
    }
    this.stage.sync(this.run, time);
    this.syncCamera();
    this.emitTelemetry();
  }

  private bindInput(): void {
    const kb = this.input.keyboard;
    this.keyboardRef = kb;
    if (!kb) return;
    kb.on('keydown-LEFT', this.onLeft);
    kb.on('keydown-A', this.onLeft);
    kb.on('keydown-RIGHT', this.onRight);
    kb.on('keydown-D', this.onRight);
    kb.on('keydown-SPACE', this.onHorn);
    kb.on('keydown-SHIFT', this.onHorn);
    kb.on('keydown-J', this.onHorn);
    kb.on('keydown-R', this.onRestart);
    kb.on('keydown-ESC', this.onMenu);
    kb.on('keydown-N', this.onNext);
    kb.on('keydown-ENTER', this.onNext);
  }

  private cleanup(): void {
    const kb = this.keyboardRef;
    if (kb) {
      kb.off('keydown-LEFT', this.onLeft);
      kb.off('keydown-A', this.onLeft);
      kb.off('keydown-RIGHT', this.onRight);
      kb.off('keydown-D', this.onRight);
      kb.off('keydown-SPACE', this.onHorn);
      kb.off('keydown-SHIFT', this.onHorn);
      kb.off('keydown-J', this.onHorn);
      kb.off('keydown-R', this.onRestart);
      kb.off('keydown-ESC', this.onMenu);
      kb.off('keydown-N', this.onNext);
      kb.off('keydown-ENTER', this.onNext);
    }
    this.stage.destroy();
    this.keyboardRef = null;
  }

  private syncCamera(): void {
    const maxScroll = Math.max(0, MINIBUS_CONFIG.worldHeight - this.scale.height);
    this.cameras.main.scrollX = 0;
    this.cameras.main.scrollY = Phaser.Math.Clamp(this.run.y - BUS_SCREEN_Y, 0, maxScroll);
  }

  private emitTelemetry(): void {
    const { status, progressPct, x, y, elapsedMs, tokensCollected } = this.run;
    this.stats.update(status, progressPct, x, y, elapsedMs, tokensCollected);
    emitMinibusTelemetry({
      stats: this.stats,
      game: this.game,
      sprite: this.stage.bus.texture.key,
      levelDef: this.level,
      config: MINIBUS_CONFIG,
      run: this.run,
      bestMs: this.stats.bestMs
    });
  }
}
