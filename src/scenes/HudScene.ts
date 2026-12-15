import Phaser from 'phaser';
import { formatMedalBadge } from '../effects/GameJuice';
import type { HudSnapshot } from '../types/game';
import { formatSpeedrunTime } from '../utils/storage';

export class HudScene extends Phaser.Scene {
  private hpText!: Phaser.GameObjects.Text;
  private dashBarFill!: Phaser.GameObjects.Rectangle;
  private qrText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private medalText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private statusNotice!: Phaser.GameObjects.Text;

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

    this.add.text(18, 37, 'DASH', { fontSize: '11px', color: '#8b949e' });
    this.add.rectangle(98, 43, 92, 10, 0x21262d).setStrokeStyle(1, 0x30363d);
    this.dashBarFill = this.add.rectangle(52, 43, 92, 8, 0x00f5d4).setOrigin(0, 0.5);

    this.qrText = this.add.text(162, 36, '', {
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#00f5d4'
    });

    this.levelText = this.add
      .text(width / 2, 14, '', { fontSize: '14px', fontStyle: 'bold', color: '#f0f6fc' })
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
    const panel = this.add.rectangle(0, 0, 520, 200, 0x0d1117, 0.94).setStrokeStyle(2, 0x58a6ff);
    this.overlayTitle = this.add
      .text(0, -48, '', { fontSize: '28px', fontStyle: 'bold', color: '#f0f6fc' })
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
    this.qrText.setText(s.tokensTotal > 0 ? `QR: ${s.tokensCollected}/${s.tokensTotal}` : '');
    this.levelText.setText(`${s.institution.toUpperCase()} — ${s.levelTitle}`);
    this.timerText.setText(formatSpeedrunTime(s.elapsedMs));

    const badge = formatMedalBadge(s.medal);
    this.medalText.setText(badge.label).setColor(badge.color);
    this.statusNotice.setText(s.frozen ? '❄ ¡CUENTA CONGELADA! ❄' : '');

    if (s.bossActive && s.status === 'boss') {
      this.bossGroup.setVisible(true);
      this.bossNameText.setText(s.bossName);
      this.bossBarFill.width = 416 * Math.max(0, s.bossHp / s.bossMaxHp);
    } else {
      this.bossGroup.setVisible(false);
    }

    if (s.status === 'victory') {
      this.overlayGroup.setVisible(true);
      this.overlayTitle.setText('¡TRÁMITE APROBADO!').setColor('#00f5d4');
      const best = s.bestMs ? formatSpeedrunTime(s.bestMs) : formatSpeedrunTime(s.elapsedMs);
      this.overlaySub.setText(
        `Medalla: ${badge.label}  |  Tiempo: ${formatSpeedrunTime(s.elapsedMs)}  |  Récord: ${best}\n[N] Siguiente Nivel  •  [R] Repetir Speedrun  •  [ESC] Menú`
      );
    } else if (s.status === 'defeat') {
      this.overlayGroup.setVisible(true);
      this.overlayTitle.setText('TRÁMITE RECHAZADO').setColor('#f85149');
      this.overlaySub.setText(
        'La burocracia te venció esta vez.\n[R] Reinicio Rápido  •  [ESC] Menú'
      );
    } else {
      this.overlayGroup.setVisible(false);
    }
  }
}
