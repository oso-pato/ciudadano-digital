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
      .text(width / 2, 48, 'CIUDADANO DIGITAL', {
        fontSize: '38px',
        fontStyle: 'bold',
        color: '#58a6ff'
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, 84, 'VS. LA BUROCRACIA — SPEEDRUN EDITION', {
        fontSize: '15px',
        color: '#8b949e'
      })
      .setOrigin(0.5);

    LEVEL_ORDER.forEach((levelId, idx) => {
      const def = LEVELS[levelId];
      const y = 152 + idx * 86;
      const best = getBestTimeMs(levelId);
      const badge = best !== null ? formatMedalBadge(getMedalForTime(best, def.targetTimes)) : null;
      const bestLabel =
        best !== null && badge
          ? `Mejor tiempo: ${formatSpeedrunTime(best)}  (${badge.label})`
          : `Sin récord todavía  •  Oro ≤ ${formatSpeedrunTime(def.targetTimes.goldMs)}`;

      const card = this.add
        .rectangle(width / 2, y, 640, 74, 0x161b22)
        .setStrokeStyle(2, def.accentColor)
        .setInteractive({ useHandCursor: true });

      this.add.text(width / 2 - 295, y - 26, `${def.order}. ${def.institution.toUpperCase()}`, {
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#f0f6fc'
      });

      this.add.text(width / 2 - 295, y - 4, def.description, {
        fontSize: '12px',
        color: '#8b949e'
      });

      this.add.text(width / 2 - 295, y + 14, bestLabel, {
        fontSize: '12px',
        color: badge ? badge.color : '#00f5d4'
      });

      this.add
        .text(width / 2 + 275, y, '[ JUGAR ]', {
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#58a6ff'
        })
        .setOrigin(1, 0.5);

      card.on('pointerover', () => card.setFillStyle(0x1f2937));
      card.on('pointerout', () => card.setFillStyle(0x161b22));
      card.on('pointerdown', () => this.startLevel(levelId));
    });

    this.createFullRunCard(width, 344);

    this.add
      .text(
        width / 2,
        height - 62,
        'Controles: A/D o Flechas = Mover | W/Espacio = Saltar | Shift/K = Dash | J/F = Disparar | R = Reiniciar',
        { fontSize: '13px', color: '#8b949e' }
      )
      .setOrigin(0.5);

    this.add
      .text(
        width / 2,
        height - 34,
        'Pulsa [1] Impuestos  •  [2] Derechos Reales  •  [F] Run Completo  •  [ENTER] Empezar',
        { fontSize: '13px', color: '#d29922' }
      )
      .setOrigin(0.5);

    this.input.keyboard?.on('keydown-ENTER', () => this.startLevel('impuestos'));
    this.input.keyboard?.on('keydown-ONE', () => this.startLevel('impuestos'));
    this.input.keyboard?.on('keydown-TWO', () => this.startLevel('derechos_reales'));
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

  private createFullRunCard(width: number, y: number): void {
    const targetTimes = getFullRunTargetTimes();
    const bestFull = getBestFullRunMs();
    const badge = bestFull !== null ? formatMedalBadge(getMedalForTime(bestFull, targetTimes)) : null;
    const bestLabel =
      bestFull !== null && badge
        ? `Récord Run Completo: ${formatSpeedrunTime(bestFull)}  (${badge.label})`
        : `Sin récord todavía  •  Oro ≤ ${formatSpeedrunTime(targetTimes.goldMs)}`;

    const card = this.add
      .rectangle(width / 2, y, 640, 82, 0x102027)
      .setStrokeStyle(2, 0x00f5d4)
      .setInteractive({ useHandCursor: true });

    this.add.text(width / 2 - 295, y - 28, `★ MODO RUN COMPLETO (NIVEL 1 → NIVEL ${LEVEL_ORDER.length})`, {
      fontSize: '17px',
      fontStyle: 'bold',
      color: '#00f5d4'
    });

    this.add.text(width / 2 - 295, y - 4, 'Completa todos los trámites seguidos con cronómetro acumulado total.', {
      fontSize: '12px',
      color: '#c9d1d9'
    });

    this.add.text(width / 2 - 295, y + 16, bestLabel, {
      fontSize: '12px',
      color: badge ? badge.color : '#ffd33d'
    });

    this.add
      .text(width / 2 + 275, y, '[ RUN [F] ]', {
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#00f5d4'
      })
      .setOrigin(1, 0.5);

    card.on('pointerover', () => card.setFillStyle(0x16313a));
    card.on('pointerout', () => card.setFillStyle(0x102027));
    card.on('pointerdown', () => this.startFullRun());
  }

  private startLevel(levelId: LevelId): void {
    this.scene.start('LevelScene', { levelId, fullRun: false, accumulatedMs: 0 });
  }

  private startFullRun(): void {
    this.scene.start('LevelScene', { levelId: LEVEL_ORDER[0], fullRun: true, accumulatedMs: 0 });
  }
}
