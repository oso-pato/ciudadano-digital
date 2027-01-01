import type Phaser from 'phaser';
import type { RunResultView } from '../stats/runResult';

export function applyRunResultText(
  text: Phaser.GameObjects.Text,
  result: RunResultView | null
): void {
  if (!result?.summaryText) {
    text.setText('');
    text.setVisible(false);
    return;
  }
  text.setVisible(true);
  text.setText(result.summaryText);
  text.setColor(result.isNewRecord ? '#ffd33d' : '#c9d1d9');
}

export function publishRunResultDebug(result: RunResultView | null): void {
  const debug = window.__GAME_DEBUG__;
  if (!debug) return;
  debug.statsDeltaMs = result?.deltaMs ?? null;
  debug.statsRank = result?.rank ?? null;
  debug.statsMedalGapMs = result?.medalGapMs ?? null;
  debug.statsResultTip = result?.tip ?? '';
  debug.statsResultDelta = result?.deltaLabel ?? '';
}
