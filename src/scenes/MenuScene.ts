import { scaleTargetTimes } from '../stats/difficulty';
import { getLocalStatsRepository } from '../stats/statsStore';
import Phaser from 'phaser';
import { buildMenuBackground } from '../assets/EnvironmentFactory';
import { CUSTOM_LEVEL_ORDER, LEVEL_ORDER, LEVELS } from '../data/levels';
import { formatMedalBadge, getMedalForTime } from '../effects/GameJuice';
import type { LevelId } from '../types/game';
import { getFullRunTargetTimes } from '../utils/fullRun';
import {
  cycleMobileModePreference, getMobileModePreference, isAutoShootPreferenceEnabled,
  isMobileControlsEnabled, isPortraitViewport
} from '../utils/mobile';
import { formatSpeedrunTime } from '../utils/storage';
import { peekSelectedDifficulty } from '../stats/difficultyStore';
import { getStatsRunsCount } from '../stats/statsSession';
import { mountMenuDifficulty } from './MenuDifficulty';
import { menuPortraitLayout } from './MenuPortrait';

const PAPER = '#ffedca';
const GOLD = '#ffce78';
const keys = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'];

export class MenuScene extends Phaser.Scene {
  constructor() { super({ key: 'MenuScene' }); }

  public create(): void {
    buildMenuBackground(this);
    const extras = CUSTOM_LEVEL_ORDER.filter(id => LEVELS[id]);
    const idsPreview = LEVEL_ORDER.length + 2 + extras.length;
    const layout = menuPortraitLayout(isPortraitViewport(), extras.length > 0 || idsPreview > 5);
    const heading = (y: number, title: string, size: number, color: string) => {
      this.add.text(layout.titleX, y, title, {
        fontFamily: 'Georgia, serif', fontStyle: 'bold', fontSize: size + 'px', color,
        shadow: { offsetY: 3, blur: 4, color: '#081325', fill: true }
      }).setOrigin(0.5);
    };
    heading(layout.titleY, 'CIUDADANO', layout.titleSize, PAPER);
    heading(layout.portrait ? 46 : 135, 'DIGITAL', layout.portrait ? 30 : 64, GOLD);
    heading(layout.subtitleY, 'vs. la burocracia', layout.portrait ? 18 : 23, PAPER);
    const rankingBtn = this.add.rectangle(layout.rankingX, layout.rankingY, layout.rankingW, layout.rankingH, 0x192f40)
      .setStrokeStyle(1, 0xebbf80).setInteractive({ useHandCursor: true });
    this.add.text(layout.rankingX, layout.rankingY, 'RANKING  [T]', {
      fontFamily: 'Arial, sans-serif', fontSize: layout.rankingFont + 'px', fontStyle: 'bold', color: GOLD
    }).setOrigin(0.5);
    rankingBtn.on('pointerdown', () => this.scene.start('StatsScene'));

    const panel = this.add.graphics();
    panel.fillStyle(0x0c1d2c, 0.93).fillRoundedRect(layout.panelX, layout.panelY, layout.panelW, layout.panelH, 13);
    panel.lineStyle(1, 0xebbf80, 0.8).strokeRoundedRect(
      layout.panelX + 6, layout.panelY + 6, layout.panelW - 12, layout.panelH - 12, 10
    );
    const label = (x: number, y: number, text: string, size: number, color = PAPER) =>
      this.add.text(x, y, text, {
        fontFamily: 'Arial, sans-serif', fontSize: size + 'px', fontStyle: 'bold', color
      }).setOrigin(0, 0.5);
    if (!layout.portrait) label(layout.listX, 60, 'Elige tu trámite', 25);
    const toggleX = layout.portrait ? 820 : 842;
    const toggleY = layout.portrait ? 148 : 57;
    const toggle = this.add.rectangle(toggleX, toggleY, layout.portrait ? 150 : 134, layout.portrait ? 40 : 36, 0x192f40)
      .setStrokeStyle(1, 0x789798).setInteractive({ useHandCursor: true });
    const mobileLabel = label(toggleX, toggleY, '', layout.portrait ? 16 : 14).setOrigin(0.5);
    const help = label(layout.portrait ? 52 : 461, layout.helpY, '', layout.helpFont).setOrigin(0, 0.5).setLineSpacing(3);
    const detail = label(layout.portrait ? 52 : 461, layout.portrait ? 514 : 492, '', layout.portrait ? 14 : 13, GOLD)
      .setOrigin(0, 0.5);
    const ids: LevelId[] = [...LEVEL_ORDER, 'minibus', 'salud', ...extras];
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
      const y = layout.cardStartY + i * layout.cardStep + (full ? (layout.portrait ? 8 : 14) : 0);
      const accent = full ? 0xf4c783 : level.accentColor;
      const base = full ? 0x493928 : 0x1b3343;
      const card = this.add.rectangle(layout.cardX, y, layout.cardW, layout.cardH, base)
        .setStrokeStyle(1, accent, 0.56).setInteractive({ useHandCursor: true });
      this.add.rectangle(layout.portrait ? 68 : 461, y, 5, layout.cardH, accent);
      label(layout.portrait ? 84 : 477, y, full ? 'F' : extras.length ? String(i + 1) : '0' + level.order, layout.cardFont, GOLD);
      const title = full ? 'Carrera completa  ·  1–4'
        : id === 'minibus' ? 'Minibús  ·  La Paz'
        : extras.includes(id) ? level.title : level.institution;
      label(layout.portrait ? 124 : 516, y, title, layout.cardFont);
      const medalX = layout.portrait ? 860 : 875;
      label(medalX, y - 8, medal?.label ?? 'ORO', layout.portrait ? 13 : 11, medal?.color ?? GOLD).setOrigin(1, 0.5);
      label(medalX, y + 8, formatSpeedrunTime(best ?? targets.goldMs), layout.portrait ? 15 : 13).setOrigin(1, 0.5);
      label(layout.portrait ? 888 : 887, y - 1, '›', layout.portrait ? 24 : 22, GOLD);
      const open = () => choose(id, full);
      card.on('pointerover', () => card.setFillStyle(0x375467));
      card.on('pointerout', () => card.setFillStyle(base));
      card.on('pointerdown', open);
      bind(full ? 'F' : keys[i], open);
    }
    const difficultyUi = mountMenuDifficulty(this, bind, layout.portrait
      ? { y: layout.difficultyY, titleX: 56, chipX: 280, chipW: 110, chipH: 32, font: 15 }
      : undefined);
    const onViewport = (): void => {
      if (isPortraitViewport() !== layout.portrait) this.scene.restart();
    };
    this.scale.on('resize', onViewport);
    window.addEventListener('orientationchange', onViewport);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const [event, action] of shortcuts) keyboard?.off(event, action);
      this.scale.off('resize', onViewport);
      window.removeEventListener('orientationchange', onViewport);
    });
    window.__GAME_DEBUG__ = {
      scene: 'MenuScene', levelId: null, status: 'menu', playerHp: 0, playerX: 0, playerY: 0,
      frozen: false, bossActive: false, bossHp: 0, elapsedMs: 0, minionCount: 0, fullRun: false, fullRunTotalMs: 0,
      difficulty: peekSelectedDifficulty(), statsRunsCount: getStatsRunsCount(), portraitUi: layout.portrait
    };
    difficultyUi.refresh();
    const sync = () => {
      const mobile = isMobileControlsEnabled();
      mobileLabel.setText('MÓVIL  ' + getMobileModePreference().toUpperCase()).setColor(mobile ? '#71eddb' : PAPER);
      help.setText(layout.portrait
        ? (mobile ? 'Mover · Saltar · Dash     Minibús: Izq · Der · Turbo' : 'A/D Mover · Espacio Saltar · Shift Dash · R Repetir')
        : (mobile ? 'Mover  ·  Saltar  ·  Dash con copia\nMinibús     Izquierda, derecha y turbo / bocina'
          : 'A/D   Mover      Espacio   Saltar      Shift   Dash\nJ   Disparar       R   Repetir       Esc   Menú'));
      detail.setText(mobile ? 'Toca un trámite para empezar'
        : extras.length ? '1–9   Elegir nivel       F   Carrera       Enter   Empezar'
        : '1–6   Elegir nivel       F   Carrera       T   Ranking');
      if (window.__GAME_DEBUG__) {
        window.__GAME_DEBUG__.mobileControlsVisible = mobile;
        window.__GAME_DEBUG__.mobileAutoShoot = mobile && isAutoShootPreferenceEnabled();
        window.__GAME_DEBUG__.difficulty = peekSelectedDifficulty();
        window.__GAME_DEBUG__.statsRunsCount = getStatsRunsCount();
        window.__GAME_DEBUG__.portraitUi = layout.portrait;
      }
    };
    toggle.on('pointerdown', () => { cycleMobileModePreference(); sync(); });
    sync();
  }
}
