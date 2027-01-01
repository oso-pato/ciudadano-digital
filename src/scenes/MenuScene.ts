import { scaleTargetTimes } from '../stats/difficulty';
import { getLocalStatsRepository } from '../stats/statsStore';
import Phaser from 'phaser';
import { buildMenuBackground } from '../assets/EnvironmentFactory';
import { CUSTOM_LEVEL_ORDER, LEVEL_ORDER, LEVELS } from '../data/levels';
import { formatMedalBadge, getMedalForTime } from '../effects/GameJuice';
import type { LevelId } from '../types/game';
import { getFullRunTargetTimes } from '../utils/fullRun';
import {
  cycleMobileModePreference, getMobileModePreference, isAutoShootPreferenceEnabled, isMobileControlsEnabled
} from '../utils/mobile';
import { formatSpeedrunTime } from '../utils/storage';
import { peekSelectedDifficulty } from '../stats/difficultyStore';
import { getStatsRunsCount } from '../stats/statsSession';
import { mountMenuDifficulty } from './MenuDifficulty';

const PAPER = '#ffedca';
const GOLD = '#ffce78';
const keys = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'];

export class MenuScene extends Phaser.Scene {
  constructor() { super({ key: 'MenuScene' }); }

  public create(): void {
    buildMenuBackground(this);
    const heading = (y: number, title: string, size: number, color: string) => {
      this.add.text(210, y, title, {
        fontFamily: 'Georgia, serif', fontStyle: 'bold', fontSize: size + 'px', color,
        shadow: { offsetY: 3, blur: 4, color: '#081325', fill: true }
      }).setOrigin(0.5);
    };
    heading(80, 'CIUDADANO', 46, PAPER);
    heading(135, 'DIGITAL', 64, GOLD);
    heading(186, 'vs. la burocracia', 23, PAPER);
    const rankingBtn = this.add.rectangle(210, 250, 188, 40, 0x192f40)
      .setStrokeStyle(1, 0xebbf80).setInteractive({ useHandCursor: true });
    this.add.text(210, 250, 'RANKING  [T]', {
      fontFamily: 'Arial, sans-serif', fontSize: '16px', fontStyle: 'bold', color: GOLD
    }).setOrigin(0.5);
    rankingBtn.on('pointerdown', () => this.scene.start('StatsScene'));

    const panel = this.add.graphics();
    panel.fillStyle(0x0c1d2c, 0.93).fillRoundedRect(432, 21, 502, 498, 13);
    panel.lineStyle(1, 0xebbf80, 0.8).strokeRoundedRect(438, 27, 490, 486, 10);
    const label = (x: number, y: number, text: string, size: number, color = PAPER) =>
      this.add.text(x, y, text, {
        fontFamily: 'Arial, sans-serif', fontSize: size + 'px', fontStyle: 'bold', color
      }).setOrigin(0, 0.5);
    label(464, 60, 'Elige tu trámite', 25);
    const toggle = this.add.rectangle(842, 57, 134, 36, 0x192f40)
      .setStrokeStyle(1, 0x789798).setInteractive({ useHandCursor: true });
    const mobileLabel = label(842, 57, '', 14).setOrigin(0.5);
    const help = label(461, 443, '', 15).setLineSpacing(6);
    const detail = label(461, 485, '', 14, GOLD);
    const extras = CUSTOM_LEVEL_ORDER.filter(id => LEVELS[id]);
    const ids: LevelId[] = [...LEVEL_ORDER, 'minibus', ...extras];
    const step = extras.length ? 40 : 50;
    const cardH = extras.length ? 36 : 46;
    const startY = extras.length ? 104 : 114;
    const shortcuts: [string, () => void][] = [];
    const keyboard = this.input.keyboard;
    const bind = (key: string, action: () => void) => {
      const event = 'keydown-' + key;
      keyboard?.on(event, action);
      shortcuts.push([event, action]);
    };
    const choose = (id: LevelId, fullRun = false) => {
      if (id === 'minibus') this.scene.start('MinibusScene');
      else this.scene.start('LevelScene', { levelId: id, fullRun, accumulatedMs: 0 });
    };
    bind('ENTER', () => choose('impuestos'));
    bind('T', () => this.scene.start('StatsScene'));
    for (let i = 0; i <= ids.length; i++) {
      const full = i === ids.length;
      const id = full ? LEVEL_ORDER[0] : ids[i];
      const level = LEVELS[id];
      if (!level) continue;
      const difficulty = peekSelectedDifficulty();
      const targets = scaleTargetTimes(full ? getFullRunTargetTimes() : level.targetTimes, difficulty);
      const best = getLocalStatsRepository().getTopTimes(full ? 'fullRun' : id, difficulty, 1)[0]?.elapsedMs ?? null;
      const medal = best === null ? null : formatMedalBadge(getMedalForTime(best, targets));
      const y = extras.length ? startY + i * step + (full ? 10 : 0) : 114 + i * 50 + (full ? 14 : 0);
      const accent = full ? 0xf4c783 : level.accentColor;
      const base = full ? 0x493928 : 0x1b3343;
      const card = this.add.rectangle(683, y, 450, cardH, base)
        .setStrokeStyle(1, accent, 0.56).setInteractive({ useHandCursor: true });
      this.add.rectangle(461, y, 5, cardH, accent);
      label(477, y, full ? 'F' : extras.length ? String(i + 1) : '0' + level.order, 17, GOLD);
      const title = full ? 'Carrera completa  ·  1–4'
        : id === 'minibus' ? 'Minibús  ·  La Paz'
        : extras.includes(id) ? level.title : level.institution;
      label(516, y, title, 17);
      label(875, y - 8, medal?.label ?? 'ORO', 11, medal?.color ?? GOLD).setOrigin(1, 0.5);
      label(875, y + 8, formatSpeedrunTime(best ?? targets.goldMs), 13).setOrigin(1, 0.5);
      label(887, y - 1, '›', 22, GOLD);
      const open = () => choose(id, full);
      card.on('pointerover', () => card.setFillStyle(0x375467));
      card.on('pointerout', () => card.setFillStyle(base));
      card.on('pointerdown', open);
      bind(full ? 'F' : keys[i], open);
    }
    const difficultyUi = mountMenuDifficulty(this, bind);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const [event, action] of shortcuts) keyboard?.off(event, action);
    });
    window.__GAME_DEBUG__ = {
      scene: 'MenuScene', levelId: null, status: 'menu', playerHp: 0, playerX: 0, playerY: 0,
      frozen: false, bossActive: false, bossHp: 0, elapsedMs: 0, minionCount: 0, fullRun: false, fullRunTotalMs: 0,
      difficulty: peekSelectedDifficulty(), statsRunsCount: getStatsRunsCount()
    };
    difficultyUi.refresh();
    const sync = () => {
      const mobile = isMobileControlsEnabled();
      mobileLabel.setText('MÓVIL  ' + getMobileModePreference().toUpperCase()).setColor(mobile ? '#71eddb' : PAPER);
      help.setText(mobile ? 'Mover  ·  Saltar  ·  Dash con copia\nMinibús     Izquierda, derecha y turbo / bocina'
        : 'A/D   Mover      Espacio   Saltar      Shift   Dash\nJ   Disparar       R   Repetir       Esc   Menú');
      detail.setText(mobile ? 'Toca un trámite para empezar'
        : extras.length ? '1–9   Elegir nivel       F   Carrera       Enter   Empezar'
        : '1–5   Elegir nivel       F   Carrera       T   Ranking');
      if (window.__GAME_DEBUG__) {
        window.__GAME_DEBUG__.mobileControlsVisible = mobile;
        window.__GAME_DEBUG__.mobileAutoShoot = mobile && isAutoShootPreferenceEnabled();
        window.__GAME_DEBUG__.difficulty = peekSelectedDifficulty();
        window.__GAME_DEBUG__.statsRunsCount = getStatsRunsCount();
      }
    };
    toggle.on('pointerdown', () => { cycleMobileModePreference(); sync(); });
    sync();
  }
}
