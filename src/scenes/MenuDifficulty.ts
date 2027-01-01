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
  bind: (key: string, action: () => void) => void
): MenuDifficultyControls {
  hydrateSelectedDifficulty();
  const title = scene.add
    .text(461, 418, 'Dificultad  [G]', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: PAPER
    })
    .setOrigin(0, 0.5);

  const chips = DIFFICULTY_ORDER.map((id, index) => {
    const x = 620 + index * 100;
    const bg = scene.add
      .rectangle(x, 418, 92, 26, 0x192f40)
      .setStrokeStyle(1, 0x789798)
      .setInteractive({ useHandCursor: true });
    const label = scene.add
      .text(x, 418, DIFFICULTIES[id].label, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '12px',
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
    title.setText(`Dificultad  [G]  ${DIFFICULTIES[current].label}`);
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
