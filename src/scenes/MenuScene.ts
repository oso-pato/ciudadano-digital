import Phaser from 'phaser';
import { LEVEL_ORDER, LEVELS } from '../data/levels';
import { formatMedalBadge, getMedalForTime } from '../effects/GameJuice';
import type { LevelId } from '../types/game';
import { getBestFullRunMs, getFullRunTargetTimes } from '../utils/fullRun';
import { formatSpeedrunTime, getBestTimeMs } from '../utils/storage';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  public create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#0d1117');

    this.add
      .text(width / 2, 46, 'CIUDADANO DIGITAL', {
        fontSize: '38px',
        fontStyle: 'bold',
        color: '#58a6ff'
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, 82, 'VS. LA BUROCRACIA — SPEEDRUN EDITION', {
        fontSize: '15px',
        color: '#8b949e'
      })
      .setOrigin(0.5);

    const cardWidth = 720;
    const leftX = width / 2 - cardWidth / 2 + 22;
    const btnX = width / 2 + cardWidth / 2 - 22;

    const menuLevels: LevelId[] = [...LEVEL_ORDER, 'minibus'];
    menuLevels.forEach((levelId, idx) => {
      const def = LEVELS[levelId];
      const y = 114 + idx * 50;
      const best = getBestTimeMs(levelId);
      const badge = best !== null ? formatMedalBadge(getMedalForTime(best, def.targetTimes)) : null;
      const bestLabel =
        best !== null && badge
          ? `Mejor tiempo: ${formatSpeedrunTime(best)}  (${badge.label})`
          : `Sin récord todavía  •  Oro ≤ ${formatSpeedrunTime(def.targetTimes.goldMs)}`;

      const card = this.add
        .rectangle(width / 2, y, cardWidth, 48, 0x161b22)
        .setStrokeStyle(2, def.accentColor)
        .setInteractive({ useHandCursor: true });

      this.add.text(leftX, y - 20, `${def.order}. ${def.institution.toUpperCase()}`, {
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#f0f6fc'
      });

      this.add.text(leftX, y - 3, def.description, {
        fontSize: '10px',
        color: '#8b949e',
        wordWrap: { width: 530 }
      });

      this.add.text(leftX, y + 11, bestLabel, {
        fontSize: '10px',
        color: badge ? badge.color : '#00f5d4'
      });

      const pill = this.add
        .rectangle(btnX - 52, y, 104, 24, 0x1f2937)
        .setStrokeStyle(1, def.accentColor, 0.85);
      this.add
        .text(btnX - 52, y, 'JUGAR ▸', {
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#58a6ff'
        })
        .setOrigin(0.5);

      card.on('pointerover', () => {
        card.setFillStyle(0x1f2937);
        pill.setFillStyle(0x283548);
      });
      card.on('pointerout', () => {
        card.setFillStyle(0x161b22);
        pill.setFillStyle(0x1f2937);
      });
      card.on('pointerdown', () => this.startLevel(levelId));
    });

    this.createFullRunCard(width, 366, cardWidth, leftX, btnX);

    this.add
      .text(
        width / 2,
        height - 58,
        'Controles: A/D = Mover/Carril | Espacio = Saltar/Turbo | Shift/K = Dash | J/F = Disparar | R = Reiniciar',
        { fontSize: '11px', color: '#8b949e' }
      )
      .setOrigin(0.5);

    this.add
      .text(
        width / 2,
        height - 32,
        'Pulsa [1] Impuestos • [2] Derechos Reales • [3] Tránsito • [4] Aduana • [5] Minibús • [F] Run Completo • [ENTER] Empezar',
        { fontSize: '11px', color: '#d29922' }
      )
      .setOrigin(0.5);

    this.input.keyboard?.on('keydown-ENTER', () => this.startLevel('impuestos'));
    this.input.keyboard?.on('keydown-ONE', () => this.startLevel('impuestos'));
    this.input.keyboard?.on('keydown-TWO', () => this.startLevel('derechos_reales'));
    this.input.keyboard?.on('keydown-THREE', () => this.startLevel('transito'));
    this.input.keyboard?.on('keydown-FOUR', () => this.startLevel('aduana'));
    this.input.keyboard?.on('keydown-FIVE', () => this.startLevel('minibus'));
    this.input.keyboard?.on('keydown-F', () => this.startFullRun());

    window.__GAME_DEBUG__ = {
      scene: 'MenuScene',
      levelId: null,
      status: 'menu',
      playerHp: 0,
      playerX: 0,
      playerY: 0,
      frozen: false,
      bossActive: false,
      bossHp: 0,
      elapsedMs: 0,
      minionCount: 0,
      fullRun: false,
      fullRunTotalMs: 0
    };
  }

  private createFullRunCard(
    width: number,
    y: number,
    cardWidth: number,
    leftX: number,
    btnX: number
  ): void {
    const targetTimes = getFullRunTargetTimes();
    const bestFull = getBestFullRunMs();
    const badge = bestFull !== null ? formatMedalBadge(getMedalForTime(bestFull, targetTimes)) : null;
    const bestLabel =
      bestFull !== null && badge
        ? `Récord Run Completo: ${formatSpeedrunTime(bestFull)}  (${badge.label})`
        : `Sin récord todavía  •  Oro ≤ ${formatSpeedrunTime(targetTimes.goldMs)}`;

    const card = this.add
      .rectangle(width / 2, y, cardWidth, 48, 0x102027)
      .setStrokeStyle(2, 0x00f5d4)
      .setInteractive({ useHandCursor: true });

    this.add.text(leftX, y - 19, `★ MODO RUN COMPLETO (NIVEL 1 → NIVEL ${LEVEL_ORDER.length})`, {
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#00f5d4'
    });

    this.add.text(leftX, y - 3, 'Completa todos los trámites seguidos con cronómetro acumulado.', {
      fontSize: '10px',
      color: '#c9d1d9',
      wordWrap: { width: 520 }
    });

    this.add.text(leftX, y + 11, bestLabel, {
      fontSize: '10px',
      color: badge ? badge.color : '#ffd33d'
    });

    const pill = this.add
      .rectangle(btnX - 58, y, 116, 24, 0x16313a)
      .setStrokeStyle(1, 0x00f5d4, 0.9);
    this.add
      .text(btnX - 58, y, 'RUN [F] ▸', {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#00f5d4'
      })
      .setOrigin(0.5);

    card.on('pointerover', () => {
      card.setFillStyle(0x16313a);
      pill.setFillStyle(0x1d4350);
    });
    card.on('pointerout', () => {
      card.setFillStyle(0x102027);
      pill.setFillStyle(0x16313a);
    });
    card.on('pointerdown', () => this.startFullRun());
  }

  private startLevel(levelId: LevelId): void {
    if (levelId === 'minibus') {
      this.scene.start('MinibusScene');
      return;
    }
    this.scene.start('LevelScene', { levelId, fullRun: false, accumulatedMs: 0 });
  }

  private startFullRun(): void {
    this.scene.start('LevelScene', { levelId: LEVEL_ORDER[0], fullRun: true, accumulatedMs: 0 });
  }
}
