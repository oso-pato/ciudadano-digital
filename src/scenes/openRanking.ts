import type Phaser from 'phaser';
import type { RunResultView } from '../stats/runResult';

export function openRankingFromPlay(game: Phaser.Game, result: RunResultView | null): void {
  if (!result) return;
  game.scene.stop('HudScene');
  if (game.scene.isActive('LevelScene')) game.scene.stop('LevelScene');
  if (game.scene.isActive('MinibusScene')) game.scene.stop('MinibusScene');
  game.scene.start('StatsScene', { levelId: result.levelId, difficulty: result.difficulty });
}
