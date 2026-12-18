import Phaser from 'phaser';
import { formatMedalBadge } from '../effects/GameJuice';
import type { HudSnapshot } from '../types/game';
import { formatSpeedrunTime } from '../utils/storage';

export class HudScene extends Phaser.Scene {
  private hpText!: Phaser.GameObjects.Text;
  private dashBarFill!: Phaser.GameObjects.Rectangle;
  private meterLabel!: Phaser.GameObjects.Text;
  private qrText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private medalText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private runBadgeText!: Phaser.GameObjects.Text;
  private statusNotice!: Phaser.GameObjects.Text;
  private goldenTokenText!: Phaser.GameObjects.Text;
  private tutorialGroup!: Phaser.GameObjects.Container;
  private tutorialPanel!: Phaser.GameObjects.Rectangle;
  private tutorialHeader!: Phaser.GameObjects.Text;
  private tutorialStepTexts: Phaser.GameObjects.Text[] = [];

  private bossGroup!: Phaser.GameObjects.Container;
  private bossNameText!: Phaser.GameObjects.Text;
  private bossBarFill!: Phaser.GameObjects.Rectangle;

  private overlayGroup!: Phaser.GameObjects.Container;
  private overlayTitle!: Phaser.GameObjects.Text;
  private overlaySub!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'HudScene' });
  }

  public create(): void {
    const { width, height } = this.scale;

    // Top translucent bar for crisp contrast over parallax background
    this.add.rectangle(width / 2, 32, width, 64, 0x0d1117, 0.72).setDepth(0);

    this.hpText = this.add.text(18, 12, '♥♥♥♥♥ 5/5', {
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#58a6ff'
    });

    this.meterLabel = this.add.text(18, 37, 'DASH', { fontSize: '11px', color: '#8b949e' });
    this.add.rectangle(98, 43, 92, 10, 0x21262d).setStrokeStyle(1, 0x30363d);
    this.dashBarFill = this.add.rectangle(52, 43, 92, 8, 0x00f5d4).setOrigin(0, 0.5);

    this.qrText = this.add.text(162, 36, '', {
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#00f5d4'
    });

    this.goldenTokenText = this.add
      .text(162, 51, '', {
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#ffd33d',
        stroke: '#0d1117',
        strokeThickness: 2
      })
      .setOrigin(0, 0);

    this.levelText = this.add
      .text(width / 2, 12, '', { fontSize: '14px', fontStyle: 'bold', color: '#f0f6fc' })
      .setOrigin(0.5, 0);

    this.runBadgeText = this.add
      .text(width / 2, 35, '', { fontSize: '12px', fontStyle: 'bold', color: '#00f5d4' })
      .setOrigin(0.5, 0);

    this.timerText = this.add
      .text(width - 18, 10, '00:00.00', {
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#00f5d4'
      })
      .setOrigin(1, 0);

    this.medalText = this.add
      .text(width - 18, 36, '★ ORO', {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffd33d'
      })
      .setOrigin(1, 0);

    this.statusNotice = this.add
      .text(width / 2, 72, '', {
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#7dd3fc',
        stroke: '#0d1117',
        strokeThickness: 3
      })
      .setOrigin(0.5, 0);

    // Guía breve por nivel: salto/dash o detención en luz roja.
    this.tutorialGroup = this.add.container(170, height - 148);
    this.tutorialPanel = this.add
      .rectangle(0, 0, 380, 62, 0x0d1117, 0.8)
      .setStrokeStyle(1, 0x58a6ff, 0.65);
    this.tutorialHeader = this.add.text(-180, -20, 'ONBOARDING', {
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#ffd33d'
    });
    this.tutorialStepTexts = [0, 1, 2].map(
      () =>
        this.add.text(-180, 0, '', {
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#58a6ff'
        })
    );
    this.tutorialGroup.add([
      this.tutorialPanel,
      this.tutorialHeader,
      ...this.tutorialStepTexts
    ]);
    this.tutorialGroup.setVisible(false);

    // Boss HP Bar (bottom)
    this.bossGroup = this.add.container(width / 2, height - 34).setVisible(false);
    this.bossNameText = this.add
      .text(0, -18, 'BOSS', { fontSize: '13px', fontStyle: 'bold', color: '#ff7b72' })
      .setOrigin(0.5);
    const bossBg = this.add.rectangle(0, 0, 420, 14, 0x21262d).setStrokeStyle(1, 0xf85149);
    this.bossBarFill = this.add.rectangle(-208, 0, 416, 10, 0xf85149).setOrigin(0, 0.5);
    this.bossGroup.add([this.bossNameText, bossBg, this.bossBarFill]);

    // Victory / Defeat overlay
    this.overlayGroup = this.add.container(width / 2, height / 2).setVisible(false);
    const panel = this.add.rectangle(0, 0, 560, 210, 0x0d1117, 0.94).setStrokeStyle(2, 0x58a6ff);
    this.overlayTitle = this.add
      .text(0, -52, '', { fontSize: '26px', fontStyle: 'bold', color: '#f0f6fc' })
      .setOrigin(0.5);
    this.overlaySub = this.add
      .text(0, 22, '', { fontSize: '14px', color: '#c9d1d9', align: 'center', lineSpacing: 6 })
      .setOrigin(0.5);
    this.overlayGroup.add([panel, this.overlayTitle, this.overlaySub]);

    this.game.events.on('hud:update', this.handleHudUpdate, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off('hud:update', this.handleHudUpdate, this);
    });
  }

  private handleHudUpdate(s: HudSnapshot): void {
    const filled = '♥'.repeat(Math.max(0, s.hp));
    const empty = '♡'.repeat(Math.max(0, s.maxHp - s.hp));
    this.hpText.setText(`${filled}${empty} ${s.hp}/${s.maxHp}`);
    this.dashBarFill.width = 92 * s.dashReadyRatio;
    const minibus = s.mode === 'minibus';
    this.meterLabel.setText(minibus ? 'TURBO' : 'DASH');
    this.qrText.setText(
      minibus
        ? `CARRIL ${s.minibusLane ?? 2}/${s.minibusLanes ?? 3} • RUTA ${s.minibusProgressPct ?? 0}%`
        : s.tokensTotal > 0
          ? `QR: ${s.tokensCollected}/${s.tokensTotal}`
          : ''
    );
    this.goldenTokenText.setText(
      minibus
        ? `MULTAS ${s.minibusTickets ?? 0} • COIMAS ${s.minibusBribes ?? 0}`
        : s.hudGoldenText
    );
    this.levelText.setText(`${s.institution.toUpperCase()} — ${s.levelTitle}`);

    const totalMs = s.fullRun ? (s.fullRunTotalMs ?? s.elapsedMs) : s.elapsedMs;
    this.timerText.setText(formatSpeedrunTime(totalMs));

    const badge = formatMedalBadge(s.medal);
    if (s.fullRun) {
      const stageNum = (s.fullRunStageIndex ?? 0) + 1;
      const stageCount = s.fullRunStageCount ?? 2;
      this.runBadgeText.setColor('#00f5d4').setText(`★ RUN COMPLETO • TRÁMITE ${stageNum}/${stageCount}`);
      this.medalText
        .setText(`Nivel ${formatSpeedrunTime(s.elapsedMs)}  •  ${badge.label}`)
        .setColor(badge.color);
    } else {
      this.runBadgeText.setText(s.minibusDrinkNotice ?? '').setColor('#ffcf65');
      this.medalText.setText(badge.label).setColor(badge.color);
    }

    this.statusNotice.setText(s.hudNoticeText ?? s.statusNotice);
    this.statusNotice.setColor(s.bossWarning ? '#ff7b72' : '#7dd3fc');

    this.renderTutorial(s);

    if (s.bossActive && s.status === 'boss') {
      this.bossGroup.setVisible(true);
      this.bossNameText.setText(s.bossName);
      this.bossBarFill.width = 416 * Math.max(0, s.bossHp / s.bossMaxHp);
    } else {
      this.bossGroup.setVisible(false);
    }

    this.renderOverlay(s, badge.label, totalMs);
  }

  private renderTutorial(s: HudSnapshot): void {
    const steps = s.tutorialSteps ?? [];
    const visible = s.tutorialGuideVisible && steps.length > 0;
    this.tutorialGroup.setVisible(visible);
    if (!visible) return;

    const rowHeight = 24;
    const headerHeight = 18;
    const padding = 10;
    const height = padding + headerHeight + steps.length * rowHeight + padding;
    this.tutorialPanel.setSize(380, height);
    this.tutorialHeader.setY(-height / 2 + padding + 8);
    const startY = -height / 2 + padding + headerHeight + rowHeight / 2;
    this.tutorialStepTexts.forEach((text, index) => {
      const step = steps[index];
      if (!step) {
        text.setVisible(false);
        return;
      }
      text.setVisible(true).setY(startY + index * rowHeight);
      text.setText(`${step.done ? '✔' : '▰'} ${step.label}`);
      text.setColor(step.done ? '#3fb950' : '#58a6ff');
    });
  }

  private renderOverlay(s: HudSnapshot, medalLabel: string, totalMs: number): void {
    if (s.mode === 'minibus' && s.status === 'victory') {
      const best = s.bestMs ? formatSpeedrunTime(s.bestMs) : formatSpeedrunTime(s.elapsedMs);
      this.overlayGroup.setVisible(true);
      this.overlayTitle.setText('¡LICENCIA APROBADA!').setColor('#00f5d4');
      this.overlaySub.setText(
        `Medalla: ${medalLabel}  |  Tiempo: ${formatSpeedrunTime(s.elapsedMs)}  |  Récord: ${best}\n[R] Repetir Viaje  •  [ESC] Menú`
      );
    } else if (s.mode === 'minibus' && s.status === 'defeat') {
      this.overlayGroup.setVisible(true);
      this.overlayTitle.setText('TRÁMITE RECHAZADO').setColor('#f85149');
      this.overlaySub.setText(
        'Los retenes y desvíos frenaron tu minibús.\n[R] Reinicio Rápido  •  [ESC] Menú'
      );
    } else if (s.status === 'victory') {
      this.overlayGroup.setVisible(true);
      if (s.fullRun && s.fullRunCompleted) {
        const bestFull = s.fullRunBestMs ? formatSpeedrunTime(s.fullRunBestMs) : formatSpeedrunTime(totalMs);
        this.overlayTitle.setText('¡RUN COMPLETO APROBADO!').setColor('#ffd33d');
        this.overlaySub.setText(
          `Medalla Run: ${medalLabel}  |  Total: ${formatSpeedrunTime(totalMs)}  |  Récord: ${bestFull}\nÚltimo trámite: ${formatSpeedrunTime(s.elapsedMs)}\n[R] Nuevo Run Completo  •  [ESC] Menú`
        );
      } else if (s.fullRun) {
        const stageNum = (s.fullRunStageIndex ?? 0) + 1;
        const stageCount = s.fullRunStageCount ?? 2;
        this.overlayTitle.setText(`¡TRÁMITE ${stageNum}/${stageCount} APROBADO!`).setColor('#00f5d4');
        this.overlaySub.setText(
          `Nivel: ${formatSpeedrunTime(s.elapsedMs)}  |  Acumulado: ${formatSpeedrunTime(totalMs)}\n[N] o [ENTER] Siguiente Trámite (auto)  •  [R] Reiniciar Run  •  [ESC] Menú`
        );
      } else {
        const best = s.bestMs ? formatSpeedrunTime(s.bestMs) : formatSpeedrunTime(s.elapsedMs);
        this.overlayTitle.setText('¡TRÁMITE APROBADO!').setColor('#00f5d4');
        this.overlaySub.setText(
          `Medalla: ${medalLabel}  |  Tiempo: ${formatSpeedrunTime(s.elapsedMs)}  |  Récord: ${best}\n[N] Siguiente Nivel  •  [R] Repetir Speedrun  •  [ESC] Menú`
        );
      }
    } else if (s.status === 'defeat') {
      this.overlayGroup.setVisible(true);
      this.overlayTitle.setText('TRÁMITE RECHAZADO').setColor('#f85149');
      this.overlaySub.setText(
        s.fullRun
          ? 'La burocracia frenó tu Run Completo.\n[R] Reiniciar Run Completo  •  [ESC] Menú'
          : 'La burocracia te venció esta vez.\n[R] Reinicio Rápido  •  [ESC] Menú'
      );
    } else {
      this.overlayGroup.setVisible(false);
    }
  }
}
