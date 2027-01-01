import type Phaser from 'phaser';
import { SoundFX } from '../audio/SoundFX';
import type { GameStatus, LevelId } from '../types/game';
import {
  buildNextLevelData,
  buildRestartData,
  FULL_RUN_AUTO_ADVANCE_MS,
  saveBestFullRunMs
} from '../utils/fullRun';
import { saveBestTimeMs } from '../utils/storage';

import type { LevelStatsBridge } from './LevelStatsBridge';

export interface LevelFlowContext {
  stats: LevelStatsBridge;
  getTotalTokens: () => number;
  scene: Phaser.Scene;
  getLevelId: () => LevelId;
  getStatus: () => GameStatus;
  isFullRun: () => boolean;
  getElapsedMs: () => number;
  getAccumulatedMs: () => number;
}

export function bindLevelHotkeys(ctx: LevelFlowContext): void {
  const advance = (): void => {
    if (ctx.getStatus() !== 'victory') return;
    const totalMs = ctx.getAccumulatedMs() + ctx.getElapsedMs();
    const nextData = buildNextLevelData(ctx.getLevelId(), ctx.isFullRun(), totalMs);
    if (nextData && ctx.isFullRun()) nextData.priorTokens = ctx.getTotalTokens();
    if (!nextData) ctx.scene.scene.stop('HudScene');
    ctx.scene.scene.start(nextData ? 'LevelScene' : 'MenuScene', nextData ?? undefined);
  };

  ctx.scene.input.keyboard?.on('keydown-R', () => {
    ctx.scene.scene.restart(buildRestartData(ctx.getLevelId(), ctx.isFullRun()));
  });
  ctx.scene.input.keyboard?.on('keydown-ESC', () => {
    ctx.scene.scene.stop('HudScene');
    ctx.scene.scene.start('MenuScene');
  });
  ctx.scene.input.keyboard?.on('keydown-N', advance);
  ctx.scene.input.keyboard?.on('keydown-ENTER', () => {
    if (ctx.isFullRun()) advance();
  });
}

export function resolveBossVictory(ctx: LevelFlowContext): {
  fullRunCompleted: boolean;
  advanceTimer?: Phaser.Time.TimerEvent;
} {
  const levelId = ctx.getLevelId();
  const elapsedMs = ctx.getElapsedMs();
  if (ctx.stats.difficulty === 'normal') saveBestTimeMs(levelId, elapsedMs);
  SoundFX.getInstance().playVictory();

  if (!ctx.isFullRun()) {
    return { fullRunCompleted: false };
  }

  const totalMs = ctx.getAccumulatedMs() + elapsedMs;
  const nextData = buildNextLevelData(levelId, true, totalMs);
  if (nextData) {
    nextData.priorTokens = ctx.getTotalTokens();
    const advanceTimer = ctx.scene.time.delayedCall(FULL_RUN_AUTO_ADVANCE_MS, () => {
      if (ctx.getStatus() === 'victory') {
        ctx.scene.scene.start('LevelScene', nextData);
      }
    });
    return { fullRunCompleted: false, advanceTimer };
  }

  ctx.stats.completeFullRun(totalMs, ctx.getTotalTokens());
  if (ctx.stats.difficulty === 'normal') saveBestFullRunMs(totalMs);
  return { fullRunCompleted: true };
}

export function sweepExpiredProjectiles(
  now: number,
  worldWidth: number,
  groups: Array<{ group: Phaser.Physics.Arcade.Group; ttlMs: number }>
): void {
  for (const { group, ttlMs } of groups) {
    for (const child of group.getChildren()) {
      const sprite = child as Phaser.Physics.Arcade.Sprite;
      const bornAt = (sprite.getData('bornAt') as number | undefined) ?? now;
      if (now - bornAt > ttlMs || sprite.x < 0 || sprite.x > worldWidth) {
        sprite.destroy();
      }
    }
  }
}
