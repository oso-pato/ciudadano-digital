import type Phaser from 'phaser';
import { DIFFICULTIES, type DifficultyId } from '../stats/difficulty';
import { countMedals, successRateLabel, tipsForSelection } from '../stats/statsQuery';
import { createDefaultLeaderboards, mergeLeaderboards } from '../stats/leaderboardProvider';
import type { StatsLevelKey, StatsRepository } from '../stats/statsTypes';
import { formatSpeedrunTime } from '../utils/storage';

const PAPER = '#ffedca';
const GOLD = '#ffce78';
const MUTED = '#9fb3c8';

export interface StatsBoardModel {
  repo: StatsRepository;
  levelId: StatsLevelKey;
  difficulty: DifficultyId;
}

export function renderStatsBoard(scene: Phaser.Scene, model: StatsBoardModel): {
  headline: string;
  topMs: number | null;
  alias: string;
  remoteLabel: string;
} {
  const { repo, levelId, difficulty } = model;
  const alias = repo.getAlias();
  const boards = createDefaultLeaderboards(repo);
  const top = mergeLeaderboards(
    boards.local.listTop(levelId, difficulty),
    boards.remote.listTop(levelId, difficulty)
  );
  const summary = repo.getSummary({ levelId, difficulty });
  const medals = countMedals(repo, levelId, difficulty);
  const tips = tipsForSelection(repo, levelId, difficulty);

  const aliasHit = scene.add
    .rectangle(196, 164, 320, 28, 0x192f40, 0.01)
    .setInteractive({ useHandCursor: true });
  aliasHit.setData('role', 'alias');
  scene.add.text(36, 156, `Alias: ${alias}   ·   toca para editar  [A]`, {
    fontFamily: 'Arial, sans-serif',
    fontSize: '14px',
    fontStyle: 'bold',
    color: GOLD
  });

  scene.add.text(36, 184, `Mejores tiempos · ${DIFFICULTIES[difficulty].label}`, {
    fontFamily: 'Arial, sans-serif',
    fontSize: '15px',
    fontStyle: 'bold',
    color: PAPER
  });

  if (top.length === 0) {
    scene.add.text(36, 214, 'Aún no hay victorias en este filtro.', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '13px',
      color: MUTED
    });
  } else {
    top.forEach((entry, index) => {
      const y = 214 + index * 22;
      scene.add.text(36, y, `#${entry.rank}`, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: GOLD
      });
      scene.add.text(78, y, formatSpeedrunTime(entry.elapsedMs), {
        fontFamily: 'Arial, sans-serif',
        fontSize: '13px',
        color: PAPER
      });
      scene.add.text(180, y, entry.playerAlias, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '13px',
        color: MUTED
      });
    });
  }

  const rate = successRateLabel(summary.attempts, summary.victories);
  const lines = [
    `Partidas: ${summary.attempts}`,
    `Victorias: ${summary.victories}`,
    `Tasa de éxito: ${rate}`,
    `Tiempo jugado: ${formatSpeedrunTime(summary.totalPlayMs)}`,
    `Medallas: ${medals.total}  (O${medals.gold} P${medals.silver} B${medals.bronze})`,
    `Mejor racha: ${summary.bestStreak}`
  ];
  scene.add.text(520, 156, 'Estadísticas del jugador', {
    fontFamily: 'Arial, sans-serif',
    fontSize: '15px',
    fontStyle: 'bold',
    color: PAPER
  });
  lines.forEach((line, index) => {
    scene.add.text(520, 184 + index * 22, line, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '13px',
      color: PAPER
    });
  });

  scene.add.text(520, 330, 'Sugerencia', {
    fontFamily: 'Arial, sans-serif',
    fontSize: '15px',
    fontStyle: 'bold',
    color: GOLD
  });
  scene.add
    .text(520, 356, tips.headline, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '13px',
      color: PAPER,
      wordWrap: { width: 400 }
    })
    .setData('role', 'tip');

  return {
    headline: tips.headline,
    topMs: top[0]?.elapsedMs ?? null,
    alias,
    remoteLabel: `${boards.local.label} + ${boards.remote.label}`
  };
}
