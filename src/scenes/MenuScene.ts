import Phaser from 'phaser';
import { LEVEL_ORDER, LEVELS } from '../data/levels';
import { formatMedalBadge, getMedalForTime } from '../effects/GameJuice';
import type { LevelId } from '../types/game';
import { formatSpeedrunTime, getBestTimeMs } from '../utils/storage';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  public create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#0d1117');

    this.add
      .text(width / 2, 72, 'CIUDADANO DIGITAL', {
        fontSize: '40px',
        fontStyle: 'bold',
        color: '#58a6ff'
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, 114, 'VS. LA BUROCRACIA — SPEEDRUN EDITION', {
        fontSize: '16px',
        color: '#8b949e'
      })
      .setOrigin(0.5);

    LEVEL_ORDER.forEach((levelId, idx) => {
      const def = LEVELS[levelId];
      const y = 205 + idx * 108;
      const best = getBestTimeMs(levelId);
      const badge = best !== null ? formatMedalBadge(getMedalForTime(best, def.targetTimes)) : null;
      const bestLabel =
        best !== null && badge
          ? `Mejor tiempo: ${formatSpeedrunTime(best)}  (${badge.label})`
          : `Sin récord todavía  •  Oro ≤ ${formatSpeedrunTime(def.targetTimes.goldMs)}`;

      const card = this.add
        .rectangle(width / 2, y, 640, 86, 0x161b22)
        .setStrokeStyle(2, def.accentColor)
        .setInteractive({ useHandCursor: true });

      this.add.text(width / 2 - 295, y - 28, `${def.order}. ${def.institution.toUpperCase()}`, {
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#f0f6fc'
      });

      this.add.text(width / 2 - 295, y - 3, def.description, {
        fontSize: '13px',
        color: '#8b949e'
      });

      this.add.text(width / 2 - 295, y + 18, bestLabel, {
        fontSize: '13px',
        color: badge ? badge.color : '#00f5d4'
      });

      this.add
        .text(width / 2 + 275, y, '[ JUGAR ]', {
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#58a6ff'
        })
        .setOrigin(1, 0.5);

      card.on('pointerover', () => card.setFillStyle(0x1f2937));
      card.on('pointerout', () => card.setFillStyle(0x161b22));
      card.on('pointerdown', () => this.startLevel(levelId));
    });

    this.add
      .text(
        width / 2,
        height - 62,
        'Controles: A/D o Flechas = Mover | W/Espacio = Saltar | Shift/K = Dash | J/F = Disparar | R = Reiniciar',
        { fontSize: '13px', color: '#8b949e' }
      )
      .setOrigin(0.5);

    this.add
      .text(width / 2, height - 34, 'Pulsa [1] para Impuestos, [2] para Derechos Reales, o [ENTER] para empezar', {
        fontSize: '13px',
        color: '#d29922'
      })
      .setOrigin(0.5);

    this.input.keyboard?.on('keydown-ENTER', () => this.startLevel('impuestos'));
    this.input.keyboard?.on('keydown-ONE', () => this.startLevel('impuestos'));
    this.input.keyboard?.on('keydown-TWO', () => this.startLevel('derechos_reales'));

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
      minionCount: 0
    };
  }

  private startLevel(levelId: LevelId): void {
    this.scene.start('LevelScene', { levelId });
  }
}
