import type Phaser from 'phaser';
import { DIFFICULTIES, DIFFICULTY_ORDER, type DifficultyId } from '../stats/difficulty';
import {
  cycleSelectedDifficulty,
  hydrateSelectedDifficulty,
  peekSelectedDifficulty,
  setSelectedDifficulty
} from '../stats/difficultyStore';

const PAPER = '#ffedca';
const GOLD = '#ffce78';

export interface MenuDifficultyControls {
  refresh: () => void;
}

export function mountMenuDifficulty(
  scene: Phaser.Scene,
  bind: (key: string, action: () => void) => void,
  layout: { y?: number; titleX?: number; chipX?: number; chipW?: number; chipH?: number; font?: number } = {}
): MenuDifficultyControls {
  hydrateSelectedDifficulty();
  const y = layout.y ?? 418;
  const titleX = layout.titleX ?? 461;
  const chipX = layout.chipX ?? 620;
  const chipW = layout.chipW ?? 92;
  const chipH = layout.chipH ?? 26;
  const font = layout.font ?? 12;
  const title = scene.add
    .text(titleX, y, 'Dificultad  [G]', {
      fontFamily: 'Arial, sans-serif',
      fontSize: `${Math.max(13, font)}px`,
      fontStyle: 'bold',
      color: PAPER
    })
    .setOrigin(0, 0.5);

  const chips = DIFFICULTY_ORDER.map((id, index) => {
    const x = chipX + index * (chipW + 8);
    const bg = scene.add
      .rectangle(x, y, chipW, chipH, 0x192f40)
      .setStrokeStyle(1, 0x789798)
      .setInteractive({ useHandCursor: true });
    const label = scene.add
      .text(x, y, DIFFICULTIES[id].label, {
        fontFamily: 'Arial, sans-serif',
        fontSize: `${font}px`,
        fontStyle: 'bold',
        color: PAPER
      })
      .setOrigin(0.5);
    bg.on('pointerdown', () => {
      setSelectedDifficulty(id);
      scene.scene.restart();
    });
    return { id, bg, label };
  });

  const refresh = (): void => {
    const current = peekSelectedDifficulty();
    for (const chip of chips) {
      const active = chip.id === current;
      chip.bg.setFillStyle(active ? 0x375467 : 0x192f40);
      chip.bg.setStrokeStyle(1, active ? 0xebbf80 : 0x789798);
      chip.label.setColor(active ? GOLD : PAPER);
    }
    title.setText('Dificultad  [G]');
    if (window.__GAME_DEBUG__) window.__GAME_DEBUG__.difficulty = current;
  };

  bind('G', () => {
    cycleSelectedDifficulty();
    scene.scene.restart();
  });
  refresh();
  return { refresh };
}

export function difficultyLabel(id: DifficultyId = peekSelectedDifficulty()): string {
  return DIFFICULTIES[id].label;
}
