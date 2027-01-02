import Phaser from 'phaser';
import type { HudSnapshot } from '../types/game';
import { resultFromSnapshot, type RunResultView } from '../stats/runResult';
import { formatSpeedrunTime } from '../utils/storage';
import { applyRunResultText } from './HudResultView';
import { hudPortraitScale } from './HudPortrait';

interface OverlayButton {
  bg: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
}

export interface OverlayActionHandlers {
  onRestart: () => void;
  onNext: () => void;
  onMenu: () => void;
  onRanking: () => void;
}

/**
 * Panel de victoria/derrota reutilizable para Nivel 1-5 con botones táctiles
 * grandes (Reintentar, Siguiente, Ranking, Menú) además de atajos de teclado.
 */
export class HudOverlay {
  private readonly group: Phaser.GameObjects.Container;
  private readonly titleText: Phaser.GameObjects.Text;
  private readonly subText: Phaser.GameObjects.Text;
  private readonly resultText: Phaser.GameObjects.Text;
  private readonly retryBtn: OverlayButton;
  private readonly nextBtn: OverlayButton;
  private readonly rankingBtn: OverlayButton;
  private readonly menuBtn: OverlayButton;
  private lastResult: RunResultView | null = null;

  constructor(scene: Phaser.Scene, handlers: OverlayActionHandlers) {
    const { width, height } = scene.scale;
    const ui = hudPortraitScale();
    this.group = scene.add.container(width / 2, height / 2).setDepth(60).setVisible(false);

    const panel = scene.add
      .rectangle(0, 0, ui.portrait ? 700 : 640, ui.portrait ? 340 : 318, 0x0d1117, 0.95)
      .setStrokeStyle(2, 0x58a6ff);
    this.titleText = scene.add
      .text(0, -122, '', { fontSize: `${ui.overlayTitle}px`, fontStyle: 'bold', color: '#f0f6fc' })
      .setOrigin(0.5);
    this.subText = scene.add
      .text(0, -78, '', {
        fontSize: `${ui.overlayBody}px`,
        color: '#e6edf3',
        align: 'center',
        lineSpacing: 6
      })
      .setOrigin(0.5);
    this.resultText = scene.add
      .text(0, -8, '', {
        fontSize: `${ui.overlayBody}px`,
        color: '#e6edf3',
        align: 'center',
        lineSpacing: 5,
        wordWrap: { width: 580 }
      })
      .setOrigin(0.5);

    const bw = ui.overlayButtonW;
    const bh = ui.overlayButtonH;
    this.retryBtn = this.createButton(scene, -210, 118, bw, bh, '↻ REPETIR [R]', 0x58a6ff, handlers.onRestart, ui.overlayButtonFont);
    this.nextBtn = this.createButton(scene, -70, 118, bw, bh, '▸ SIGUIENTE [N]', 0x00f5d4, handlers.onNext, ui.overlayButtonFont);
    this.rankingBtn = this.createButton(scene, 70, 118, bw, bh, '★ RANKING [T]', 0xffd33d, handlers.onRanking, ui.overlayButtonFont);
    this.menuBtn = this.createButton(scene, 210, 118, bw - 12, bh, '☰ MENÚ', 0x8b949e, handlers.onMenu, ui.overlayButtonFont);

    this.group.add([
      panel,
      this.titleText,
      this.subText,
      this.resultText,
      this.retryBtn.bg,
      this.retryBtn.label,
      this.nextBtn.bg,
      this.nextBtn.label,
      this.rankingBtn.bg,
      this.rankingBtn.label,
      this.menuBtn.bg,
      this.menuBtn.label
    ]);
  }

  public getLastResult(): RunResultView | null {
    return this.lastResult;
  }

  public render(s: HudSnapshot, medalLabel: string, totalMs: number): void {
    const showVictory = s.status === 'victory';
    const showDefeat = s.status === 'defeat';
    if (!showVictory && !showDefeat) {
      this.group.setVisible(false);
      this.lastResult = null;
      return;
    }

    this.group.setVisible(true);
    let showNext = false;

    if (s.mode === 'minibus' && showVictory) {
      const best = s.bestMs ? formatSpeedrunTime(s.bestMs) : formatSpeedrunTime(s.elapsedMs);
      this.titleText.setText('¡LICENCIA APROBADA!').setColor('#00f5d4');
      this.subText.setText(
        `Medalla: ${medalLabel}  |  Tiempo: ${formatSpeedrunTime(s.elapsedMs)}  |  Récord: ${best}`
      );
    } else if (s.mode === 'minibus' && showDefeat) {
      this.titleText.setText('TRÁMITE RECHAZADO').setColor('#f85149');
      this.subText.setText('Los retenes y desvíos frenaron tu minibús.');
    } else if (showVictory && s.fullRun && s.fullRunCompleted) {
      const bestFull = s.fullRunBestMs ? formatSpeedrunTime(s.fullRunBestMs) : formatSpeedrunTime(totalMs);
      this.titleText.setText('¡RUN COMPLETO APROBADO!').setColor('#ffd33d');
      this.subText.setText(
        `Medalla Run: ${medalLabel}  |  Total: ${formatSpeedrunTime(totalMs)}  |  Récord: ${bestFull}\nÚltimo trámite: ${formatSpeedrunTime(s.elapsedMs)}`
      );
    } else if (showVictory && s.fullRun) {
      const stageNum = (s.fullRunStageIndex ?? 0) + 1;
      const stageCount = s.fullRunStageCount ?? 2;
      this.titleText.setText(`¡TRÁMITE ${stageNum}/${stageCount} APROBADO!`).setColor('#00f5d4');
      this.subText.setText(
        `Nivel: ${formatSpeedrunTime(s.elapsedMs)}  |  Acumulado: ${formatSpeedrunTime(totalMs)}\nAvance automático o toca Siguiente.`
      );
      showNext = true;
    } else if (showVictory) {
      const best = s.bestMs ? formatSpeedrunTime(s.bestMs) : formatSpeedrunTime(s.elapsedMs);
      this.titleText.setText('¡TRÁMITE APROBADO!').setColor('#00f5d4');
      this.subText.setText(
        `Medalla: ${medalLabel}  |  Tiempo: ${formatSpeedrunTime(s.elapsedMs)}  |  Récord: ${best}`
      );
      showNext = true;
    } else {
      this.titleText.setText('TRÁMITE RECHAZADO').setColor('#f85149');
      this.subText.setText(
        s.fullRun
          ? 'La burocracia frenó tu Run Completo.'
          : 'La burocracia te venció esta vez.'
      );
    }

    this.lastResult = resultFromSnapshot(s);
    applyRunResultText(this.resultText, this.lastResult);
    this.layoutButtons(showNext);
  }

  private layoutButtons(showNext: boolean): void {
    this.setButtonVisible(this.nextBtn, showNext);
    this.setButtonVisible(this.rankingBtn, true);
    if (showNext) {
      this.setButtonX(this.retryBtn, -210);
      this.setButtonX(this.nextBtn, -70);
      this.setButtonX(this.rankingBtn, 70);
      this.setButtonX(this.menuBtn, 210);
    } else {
      this.setButtonX(this.retryBtn, -150);
      this.setButtonX(this.rankingBtn, 0);
      this.setButtonX(this.menuBtn, 150);
    }
  }

  private createButton(
    scene: Phaser.Scene,
    x: number,
    y: number,
    w: number,
    h: number,
    text: string,
    accent: number,
    onPress: () => void,
    fontSize = 13
  ): OverlayButton {
    const bg = scene.add
      .rectangle(x, y, w, h, 0x161b22, 0.96)
      .setStrokeStyle(1.5, accent, 0.92)
      .setInteractive({ useHandCursor: true });
    const label = scene.add
      .text(x, y, text, { fontSize: `${fontSize}px`, fontStyle: 'bold', color: '#f0f6fc' })
      .setOrigin(0.5);
    bg.on('pointerdown', () => {
      bg.setFillStyle(0x283548, 1);
      onPress();
    });
    bg.on('pointerup', () => bg.setFillStyle(0x161b22, 0.96));
    bg.on('pointerout', () => bg.setFillStyle(0x161b22, 0.96));
    return { bg, label };
  }

  private setButtonVisible(btn: OverlayButton, visible: boolean): void {
    btn.bg.setVisible(visible);
    btn.label.setVisible(visible);
  }

  private setButtonX(btn: OverlayButton, x: number): void {
    btn.bg.setX(x);
    btn.label.setX(x);
  }

  public destroy(): void {
    this.group.destroy(true);
  }
}
