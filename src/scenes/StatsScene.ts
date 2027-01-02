import Phaser from 'phaser';
import { DIFFICULTY_ORDER, parseDifficulty, type DifficultyId } from '../stats/difficulty';
import { peekSelectedDifficulty } from '../stats/difficultyStore';
import { getStatsRunsCount } from '../stats/statsSession';
import { listStatsLevels } from '../stats/statsQuery';
import { getLocalStatsRepository } from '../stats/statsStore';
import {
  downloadStatsBackup,
  exportStatsBackup,
  importStatsBackup
} from '../stats/statsBackup';
import type { StatsLevelKey } from '../stats/statsTypes';
import { mountStatsBackupControls } from './StatsBackupView';
import { renderStatsBoard } from './StatsBoardView';
import { mountStatsFilters, type StatsFilterState } from './StatsFiltersView';

export interface StatsSceneData {
  levelId?: StatsLevelKey;
  difficulty?: DifficultyId;
  backupStatus?: string;
  lastExportJson?: string;
}

export class StatsScene extends Phaser.Scene {
  private levelId: StatsLevelKey = 'impuestos';
  private difficulty: DifficultyId = 'normal';
  private backupStatus = '';
  private lastExportJson = '';
  private readonly shortcuts: Array<[string, () => void]> = [];

  constructor() {
    super({ key: 'StatsScene' });
  }

  public init(data?: StatsSceneData): void {
    const levels = listStatsLevels().map((item) => item.id);
    this.levelId = data?.levelId && levels.includes(data.levelId) ? data.levelId : 'impuestos';
    this.difficulty = parseDifficulty(data?.difficulty ?? peekSelectedDifficulty());
    this.backupStatus = data?.backupStatus ?? '';
    this.lastExportJson = data?.lastExportJson ?? '';
  }

  public create(): void {
    this.cameras.main.setBackgroundColor('#0b1622');
    this.add.rectangle(480, 270, 960, 540, 0x0b1622, 1);
    this.add
      .text(480, 32, 'RANKING Y ESTADÍSTICAS', {
        fontFamily: 'Georgia, serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#ffce78'
      })
      .setOrigin(0.5);

    const apply = (next: StatsFilterState): void => {
      this.scene.restart({ levelId: next.levelId, difficulty: next.difficulty });
    };
    mountStatsFilters(this, { levelId: this.levelId, difficulty: this.difficulty }, apply);

    const repo = window.__STATS__ ?? getLocalStatsRepository();
    const board = renderStatsBoard(this, {
      repo,
      levelId: this.levelId,
      difficulty: this.difficulty
    });

    const aliasHit = this.children.list.find(
      (child) => child instanceof Phaser.GameObjects.Rectangle && child.getData('role') === 'alias'
    ) as Phaser.GameObjects.Rectangle | undefined;
    aliasHit?.on('pointerdown', () => this.editAlias());

    const back = this.add
      .rectangle(860, 500, 150, 36, 0x192f40)
      .setStrokeStyle(1, 0xebbf80)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(860, 500, '☰ MENÚ  [Esc]', {
        fontFamily: 'Arial, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffedca'
      })
      .setOrigin(0.5);
    back.on('pointerdown', () => this.leave());

    mountStatsBackupControls(
      this,
      { onExport: () => this.exportBackup(), onImport: () => this.importBackup() },
      this.backupStatus,
      board.remoteLabel
    );

    this.bind('ESC', () => this.leave());
    this.bind('A', () => this.editAlias());
    this.bind('E', () => this.exportBackup());
    this.bind('I', () => this.importBackup());
    this.bind('G', () => {
      const index = DIFFICULTY_ORDER.indexOf(this.difficulty);
      const next = DIFFICULTY_ORDER[(index + 1) % DIFFICULTY_ORDER.length] ?? 'normal';
      apply({ levelId: this.levelId, difficulty: next });
    });
    this.bind('LEFT', () => this.cycleLevel(-1));
    this.bind('RIGHT', () => this.cycleLevel(1));

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.publishDebug(board.alias, board.topMs, board.headline, board.remoteLabel);
  }

  private exportBackup(): void {
    const repo = window.__STATS__ ?? getLocalStatsRepository();
    const json = exportStatsBackup(repo);
    downloadStatsBackup(json);
    this.scene.restart({
      levelId: this.levelId,
      difficulty: this.difficulty,
      backupStatus: 'Respaldo exportado.',
      lastExportJson: json
    });
  }

  private importBackup(): void {
    const raw = window.prompt('Pega el respaldo JSON de estadísticas', '');
    if (raw === null) return;
    const repo = window.__STATS__ ?? getLocalStatsRepository();
    const result = importStatsBackup(repo, raw);
    this.scene.restart({
      levelId: this.levelId,
      difficulty: this.difficulty,
      backupStatus: result.message,
      lastExportJson: this.lastExportJson
    });
  }

  private cycleLevel(step: number): void {
    const levels = listStatsLevels();
    const index = Math.max(0, levels.findIndex((item) => item.id === this.levelId));
    const next = levels[(index + step + levels.length) % levels.length];
    if (next) this.scene.restart({ levelId: next.id, difficulty: this.difficulty });
  }

  private editAlias(): void {
    const repo = window.__STATS__ ?? getLocalStatsRepository();
    const next = window.prompt('Alias del Ciudadano', repo.getAlias());
    if (next === null) return;
    repo.setAlias(next);
    this.scene.restart({ levelId: this.levelId, difficulty: this.difficulty });
  }

  private leave(): void {
    this.scene.start('MenuScene');
  }

  private bind(key: string, action: () => void): void {
    const event = 'keydown-' + key;
    this.input.keyboard?.on(event, action);
    this.shortcuts.push([event, action]);
  }

  private cleanup(): void {
    for (const [event, action] of this.shortcuts) this.input.keyboard?.off(event, action);
    this.shortcuts.length = 0;
  }

  private publishDebug(alias: string, topMs: number | null, headline: string, remoteLabel: string): void {
    window.__GAME_DEBUG__ = {
      scene: 'StatsScene',
      levelId: this.levelId === 'fullRun' ? null : this.levelId,
      status: 'menu',
      playerHp: 0,
      playerX: 0,
      playerY: 0,
      frozen: false,
      bossActive: false,
      bossHp: 0,
      elapsedMs: 0,
      minionCount: 0,
      difficulty: this.difficulty,
      statsRunsCount: getStatsRunsCount(),
      statsLevel: this.levelId,
      statsAlias: alias,
      statsTopMs: topMs,
      statsHeadline: headline,
      statsBackupStatus: this.backupStatus,
      statsLastExport: this.lastExportJson,
      statsRemoteStub: remoteLabel
    };
  }
}
