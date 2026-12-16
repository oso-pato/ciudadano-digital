import type Phaser from 'phaser';
import { getMedalForTime } from '../effects/GameJuice';
import type { BaseBoss } from '../entities/bosses/BaseBoss';
import { RegistrySealBoss } from '../entities/bosses/RegistrySealBoss';
import type { Minion } from '../entities/Minion';
import type { Player } from '../entities/Player';
import type { StampPressManager } from '../entities/StampPress';
import type { GameStatus, HudSnapshot, LevelDefinition } from '../types/game';
import { getBestTimeMs } from '../utils/storage';

export interface TelemetryParams {
  game: Phaser.Game;
  levelDef: LevelDefinition;
  status: GameStatus;
  elapsedMs: number;
  tokensCollected: number;
  frontShieldBlocks: number;
  player: Player;
  boss: BaseBoss;
  minions: Minion[];
  stampPresses?: StampPressManager;
}

export function emitLevelTelemetry(params: TelemetryParams): void {
  const {
    game,
    levelDef,
    status,
    elapsedMs,
    tokensCollected,
    frontShieldBlocks,
    player,
    boss,
    minions,
    stampPresses
  } = params;

  const snapshot: HudSnapshot = {
    levelId: levelDef.id,
    levelTitle: levelDef.title,
    institution: levelDef.institution,
    hp: player.hp,
    maxHp: player.maxHp,
    dashReadyRatio: player.dashReadyRatio,
    frozen: player.isFrozen,
    elapsedMs,
    bossActive: boss.isBossActive,
    bossName: levelDef.boss.name,
    bossHp: boss.hp,
    bossMaxHp: boss.maxHp,
    status,
    bestMs: getBestTimeMs(levelDef.id),
    medal: getMedalForTime(elapsedMs, levelDef.targetTimes),
    tokensCollected,
    tokensTotal: levelDef.tokens?.length ?? 0
  };
  game.events.emit('hud:update', snapshot);

  const sealBoss = boss instanceof RegistrySealBoss ? boss : null;
  const pressTelemetry = stampPresses?.getTelemetry();
  window.__GAME_DEBUG__ = {
    scene: 'LevelScene',
    levelId: levelDef.id,
    status,
    playerHp: player.hp,
    playerX: Math.round(player.x),
    playerY: Math.round(player.y),
    frozen: player.isFrozen,
    bossActive: boss.isBossActive,
    bossHp: boss.hp,
    elapsedMs: Math.round(elapsedMs),
    minionCount: minions.filter((m) => m.active).length,
    tokensCollected,
    bossState: sealBoss?.getSealState(),
    bossTelegraphActive: sealBoss?.isTelegraphingSlam(),
    bossInkPuddles: sealBoss?.getActiveInkPuddleCount(),
    bossShielded: sealBoss?.isShieldActive(),
    bossFolioActive: sealBoss?.isFolioActive(),
    bossFolioHp: sealBoss?.getFolioHp(),
    frontShieldBlocks,
    tramoyistaCount: minions.filter((m) => m.active && m.kind === 'tramoyista_escudo').length,
    stampPressCount: pressTelemetry?.count,
    stampPressTelegraph: pressTelemetry?.telegraph,
    stampPressSlam: pressTelemetry?.slam,
    stampPressHits: pressTelemetry?.hits
  };
}
