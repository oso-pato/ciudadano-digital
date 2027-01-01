import type Phaser from 'phaser';
import { DIFFICULTIES, DIFFICULTY_ORDER, type DifficultyId } from '../stats/difficulty';
import type { StatsLevelKey } from '../stats/statsTypes';
import { listStatsLevels } from '../stats/statsQuery';

const PAPER = '#ffedca';
const GOLD = '#ffce78';

export interface StatsFilterState {
  levelId: StatsLevelKey;
  difficulty: DifficultyId;
}

export function mountStatsFilters(
  scene: Phaser.Scene,
  state: StatsFilterState,
  onChange: (next: StatsFilterState) => void
): void {
  const levels = listStatsLevels();
  levels.forEach((level, index) => {
    const col = index % 7;
    const row = Math.floor(index / 7);
    const x = 78 + col * 128;
    const y = 78 + row * 32;
    const active = level.id === state.levelId;
    const chip = scene.add
      .rectangle(x, y, 120, 26, active ? 0x375467 : 0x192f40)
      .setStrokeStyle(1, active ? 0xebbf80 : 0x789798)
      .setInteractive({ useHandCursor: true });
    scene.add
      .text(x, y, level.label, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: active ? GOLD : PAPER
      })
      .setOrigin(0.5);
    chip.on('pointerdown', () => onChange({ ...state, levelId: level.id }));
  });

  DIFFICULTY_ORDER.forEach((id, index) => {
    const x = 150 + index * 120;
    const y = 118;
    const active = id === state.difficulty;
    const chip = scene.add
      .rectangle(x, y, 110, 26, active ? 0x375467 : 0x192f40)
      .setStrokeStyle(1, active ? 0xebbf80 : 0x789798)
      .setInteractive({ useHandCursor: true });
    scene.add
      .text(x, y, DIFFICULTIES[id].label, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: active ? GOLD : PAPER
      })
      .setOrigin(0.5);
    chip.on('pointerdown', () => onChange({ ...state, difficulty: id }));
  });
}
