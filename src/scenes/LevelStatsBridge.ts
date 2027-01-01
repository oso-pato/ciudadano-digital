import { progressRanking } from '../stats/progressRanking';
import type Phaser from 'phaser';
import { parseDifficulty } from '../stats/difficulty';
import { getLocalStatsRepository } from '../stats/statsStore';
import type { RunOutcome, StatsLevelKey } from '../stats/statsTypes';
import type { GameStatus } from '../types/game';

export class LevelStatsBridge {
  private readonly repo = getLocalStatsRepository();
  public readonly difficulty;
  public readonly milestones;
  public progressPct = 0;
  public maxProgressPct = 0;
  public farthestX = 0;
  public farthestY = 0;
  public statsRunsCount: number;
  public bestMs: number | null;
  public fullRunBestMs: number | null;
  private elapsedMs = 0;
  private tokens = 0;
  private finished = false;

  constructor(scene: Phaser.Scene, private readonly levelId: StatsLevelKey) {
    this.difficulty = parseDifficulty(scene.registry.get('difficulty'));
    const { runs } = this.repo.load();
    this.statsRunsCount = runs.length;
    this.milestones = progressRanking(runs, levelId, this.difficulty);
    this.bestMs = this.best(levelId);
    this.fullRunBestMs = this.best('fullRun');
    const onLeave = (event: PageTransitionEvent) => {
      if (!event.persisted) this.finish('abort');
    };
    window.addEventListener('pagehide', onLeave);
    scene.events.once('shutdown', () => {
      window.removeEventListener('pagehide', onLeave);
      this.finish('abort');
    });
  }

  private best(id: StatsLevelKey): number | null {
    return this.repo.getTopTimes(id, this.difficulty, 1)[0]?.elapsedMs ?? null;
  }

  public update(status: GameStatus, pct: number, x: number, y: number, elapsedMs: number, tokens: number): void {
    if (this.finished) return;
    const progress = status === 'victory' ? 100 : Math.min(99, Math.max(0, pct));
    this.progressPct = progress;
    if (progress >= this.maxProgressPct) {
      this.maxProgressPct = progress;
      this.farthestX = x;
      this.farthestY = y;
    }
    this.elapsedMs = elapsedMs;
    this.tokens = tokens;
    if (status === 'victory' || status === 'defeat') this.finish(status);
  }

  private finish(outcome: RunOutcome): void {
    if (this.finished) return;
    this.finished = true;
    this.statsRunsCount = this.repo.recordRun({
      levelId: this.levelId, difficulty: this.difficulty, outcome, elapsedMs: this.elapsedMs,
      tokens: this.tokens, deaths: Number(outcome === 'defeat'), maxProgressPct: this.maxProgressPct,
      farthestX: this.farthestX, farthestY: this.farthestY
    }).runs.length;
    if (outcome === 'victory') this.bestMs = this.best(this.levelId);
  }

  public completeFullRun(elapsedMs: number, tokens: number): void {
    this.statsRunsCount = this.repo.recordRun({
      levelId: 'fullRun', difficulty: this.difficulty, outcome: 'victory', elapsedMs, tokens, maxProgressPct: 100
    }).runs.length;
    this.fullRunBestMs = this.best('fullRun');
  }
}
