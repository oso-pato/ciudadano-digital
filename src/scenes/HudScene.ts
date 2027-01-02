import { HudProgress } from './HudProgress';
import Phaser from 'phaser';
import { formatMedalBadge } from '../effects/GameJuice';
import { MobileControls } from '../entities/MobileControls';
import type { HudSnapshot } from '../types/game';
import { formatSpeedrunTime } from '../utils/storage';
import { HudOverlay } from './HudOverlay';
import { publishRunResultDebug } from './HudResultView';
import { openRankingFromPlay } from './openRanking';
import { hudPortraitScale } from './HudPortrait';
import { isPortraitViewport } from '../utils/mobile';

export class HudScene extends Phaser.Scene {
  private progress!: HudProgress;
  private hpText!: Phaser.GameObjects.Text;
  private dashBarFill!: Phaser.GameObjects.Rectangle;
  private meterLabel!: Phaser.GameObjects.Text;
  private qrText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private medalText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private runBadgeText!: Phaser.GameObjects.Text;
  private statusNotice!: Phaser.GameObjects.Text;
  private reshieldText!: Phaser.GameObjects.Text;
  private goldenTokenText!: Phaser.GameObjects.Text;
  private tutorialGroup!: Phaser.GameObjects.Container;
  private tutorialPanel!: Phaser.GameObjects.Rectangle;
  private tutorialHeader!: Phaser.GameObjects.Text;
  private tutorialStepTexts: Phaser.GameObjects.Text[] = [];

  private bossGroup!: Phaser.GameObjects.Container;
  private bossNameText!: Phaser.GameObjects.Text;
  private bossBarFill!: Phaser.GameObjects.Rectangle;
  private mobileControls!: MobileControls;
  private overlay!: HudOverlay;

  constructor() {
    super({ key: 'HudScene' });
  }

  public create(): void {
    const { width, height } = this.scale;
    const ui = hudPortraitScale();

    // Top translucent bar for crisp contrast over parallax background
    this.add.rectangle(width / 2, ui.portrait ? 40 : 32, width, ui.portrait ? 80 : 64, 0x0d1117, 0.72).setDepth(0);

    this.progress = new HudProgress(this);
    this.hpText = this.add.text(18, 12, '♥♥♥♥♥ 5/5', {
      fontSize: `${ui.hp}px`,
      fontStyle: 'bold',
      color: '#58a6ff'
    });

    this.meterLabel = this.add.text(18, ui.portrait ? 40 : 37, 'DASH', {
      fontSize: ui.portrait ? '13px' : '11px',
      color: '#8b949e'
    });
    this.add.rectangle(98, ui.portrait ? 46 : 43, 92, 10, 0x21262d).setStrokeStyle(1, 0x30363d);
    this.dashBarFill = this.add.rectangle(52, ui.portrait ? 46 : 43, 92, 8, 0x00f5d4).setOrigin(0, 0.5);

    this.qrText = this.add.text(162, ui.portrait ? 38 : 36, '', {
      fontSize: ui.portrait ? '14px' : '12px',
      fontStyle: 'bold',
      color: '#00f5d4'
    });

    this.goldenTokenText = this.add
      .text(162, ui.portrait ? 54 : 51, '', {
        fontSize: ui.portrait ? '12px' : '10px',
        fontStyle: 'bold',
        color: '#ffd33d',
        stroke: '#0d1117',
        strokeThickness: 2
      })
      .setOrigin(0, 0);

    this.levelText = this.add
      .text(width / 2, 12, '', { fontSize: `${ui.level}px`, fontStyle: 'bold', color: '#f0f6fc' })
      .setOrigin(0.5, 0);

    this.runBadgeText = this.add
      .text(width / 2, ui.portrait ? 38 : 35, '', {
        fontSize: ui.portrait ? '14px' : '12px',
        fontStyle: 'bold',
        color: '#00f5d4'
      })
      .setOrigin(0.5, 0);

    this.timerText = this.add
      .text(width - 18, 10, '00:00.00', {
        fontSize: `${ui.timer}px`,
        fontStyle: 'bold',
        color: '#00f5d4'
      })
      .setOrigin(1, 0);

    this.medalText = this.add
      .text(width - 18, ui.portrait ? 40 : 36, '★ ORO', {
        fontSize: `${ui.medal}px`,
        fontStyle: 'bold',
        color: '#ffd33d'
      })
      .setOrigin(1, 0);

    this.statusNotice = this.add
      .text(width / 2, ui.portrait ? 82 : 72, '', {
        fontSize: `${ui.notice}px`,
        fontStyle: 'bold',
        color: '#7dd3fc',
        stroke: '#0d1117',
        strokeThickness: 3
      })
      .setOrigin(0.5, 0);
    this.reshieldText = this.add
      .text(width / 2, ui.portrait ? 102 : 92, '', {
        fontSize: ui.portrait ? '14px' : '12px',
        fontStyle: 'bold',
        color: '#7ee787',
        stroke: '#0d1117',
        strokeThickness: 3
      })
      .setOrigin(0.5, 0);

    // Guía breve por nivel: salto/dash o detención en luz roja (despejada sobre controles táctiles).
    this.mobileControls = new MobileControls(this);
    const tutorialY = this.mobileControls.isEnabled ? height - 166 : height - 148;
    this.tutorialGroup = this.add.container(151, tutorialY - 78);
    this.tutorialPanel = this.add
      .rectangle(0, 0, 272, 62, 0x0d1117, 0.8)
      .setStrokeStyle(1, 0x58a6ff, 0.65);
    this.tutorialHeader = this.add.text(-124, -20, 'GUÍA DE TRÁMITE', {
      fontSize: ui.portrait ? '12px' : '10px',
      fontStyle: 'bold',
      color: '#ffd33d'
    });
    this.tutorialStepTexts = [0, 1, 2].map(
      () =>
        this.add.text(-124, 0, '', {
          fontSize: ui.portrait ? '14px' : '12px',
          fontStyle: 'bold',
          color: '#ffdda0'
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

    this.overlay = new HudOverlay(this, {
      onRestart: () => this.mobileControls.triggerOverlayAction('keydown-R'),
      onNext: () => this.mobileControls.triggerOverlayAction('keydown-N'),
      onMenu: () => this.mobileControls.triggerOverlayAction('keydown-ESC'),
      onRanking: () => this.openRanking()
    });

    this.input.keyboard?.on('keydown-T', this.openRanking, this);
    this.game.events.on('hud:update', this.handleHudUpdate, this);
    if (window.__GAME_DEBUG__) window.__GAME_DEBUG__.portraitUi = ui.portrait;
    const onViewport = (): void => {
      if (isPortraitViewport() !== ui.portrait) this.scene.restart();
    };
    this.scale.on('resize', onViewport);
    window.addEventListener('orientationchange', onViewport);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off('keydown-T', this.openRanking, this);
      this.game.events.off('hud:update', this.handleHudUpdate, this);
      this.scale.off('resize', onViewport);
      window.removeEventListener('orientationchange', onViewport);
      this.mobileControls.destroy();
      this.overlay.destroy();
    });
  }

  public override update(): void {
    if (this.scene.isActive('MenuScene')) {
      this.scene.stop();
    }
  }

  private handleHudUpdate(s: HudSnapshot): void {
    this.cameras.main.setVisible(!s.bossIntroActive);
    this.mobileControls.sync(s);
    if (s.bossIntroActive) return;
    if (s.milestones) this.progress.update(s.milestones, s.routeProgressPct ?? 0);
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
    const title = this.mobileControls.isEnabled || s.institution.length + s.levelTitle.length > 50
      ? s.levelTitle : s.institution.toUpperCase() + ' — ' + s.levelTitle;
    this.levelText.setText(s.minibusHazardNotice || title)
      .setColor(s.minibusHazardNotice ? '#ffcf65' : '#f0f6fc');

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
      const recovery = minibus && s.slowed ? (s.dashReadyRatio >= 1 ? 'TURBO PARA SALIR' : 'VELOCIDAD REDUCIDA') : '';
      this.runBadgeText.setText(s.minibusDrinkNotice || recovery).setColor('#ffcf65');
      this.medalText.setText(badge.label).setColor(badge.color);
    }
    // En pantalla táctil quedan 300 px entre los contadores y el botón de reinicio.
    const compact = minibus && this.mobileControls.isEnabled;
    this.runBadgeText.setX(compact ? 470 : this.scale.width / 2)
      .setScale(compact && this.runBadgeText.width > 300 ? 300 / this.runBadgeText.width : 1);

    this.statusNotice.setText(s.hudNoticeText ?? s.statusNotice);
    this.statusNotice.setColor(s.bossWarning ? '#ff927c' : '#affbf3');
    const reshieldMs = s.bossReshieldMs ?? 0;
    const showReshield = reshieldMs > 0 && !s.bossWarning;
    this.reshieldText.setText(showReshield ? `FOLIO EN ${Math.ceil(reshieldMs / 1000)}s` : '');

    this.renderTutorial(s);

    if (s.bossActive && s.status === 'boss') {
      this.bossGroup.setVisible(true);
      this.bossNameText.setText(s.bossName);
      this.bossBarFill.width = 416 * Math.max(0, s.bossHp / s.bossMaxHp);
    } else {
      this.bossGroup.setVisible(false);
    }

    this.overlay.render(s, badge.label, totalMs);
    publishRunResultDebug(this.overlay.getLastResult());
    if (window.__GAME_DEBUG__) window.__GAME_DEBUG__.portraitUi = isPortraitViewport();
  }

  private openRanking(): void {
    openRankingFromPlay(this.game, this.overlay.getLastResult());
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
    this.tutorialPanel.setSize(272, height);
    this.tutorialHeader.setY(-height / 2 + padding + 8);
    const startY = -height / 2 + padding + headerHeight + rowHeight / 2;
    this.tutorialStepTexts.forEach((text, index) => {
      const step = steps[index];
      if (!step) {
        text.setVisible(false);
        return;
      }
      text.setVisible(true).setY(startY + index * rowHeight);
      const label = this.mobileControls.isEnabled
        ? step.label.replace('SALTA: ESPACIO', 'TOCA SALTAR').replace('DASH: SHIFT / K', 'TOCA DASH')
        : step.label;
      text.setText((step.done ? '✔ ' : '▰ ') + label);
      text.setColor(step.done ? '#67f2ce' : '#ffebc4');
    });
  }
}
