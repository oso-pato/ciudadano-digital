import { routePrompt } from '../entities/MinibusRoute';
import type Phaser from 'phaser';
import { getMedalForTime } from '../effects/GameJuice';
import type { MinibusRun } from '../entities/MinibusRun';
import type { LevelDefinition, HudSnapshot } from '../types/game';
import type { MinibusLevelConfig } from '../types/minibus';
import { scaleTargetTimes } from '../stats/difficulty';
import { peekSelectedDifficulty } from '../stats/difficultyStore';
import { getStatsRunsCount } from '../stats/statsSession';
import { DISTRICT_TEXTURE_KEYS } from '../assets/MinibusDistrictArt';

export interface MinibusTelemetryParams {
  game: Phaser.Game;
  sprite: string;
  levelDef: LevelDefinition;
  config: MinibusLevelConfig;
  run: MinibusRun;
  bestMs: number | null;
}

/**
 * Publica el snapshot del HUD y la telemetría aditiva de `window.__GAME_DEBUG__`
 * para el Nivel 5. Conserva todos los campos existentes y añade solo campos
 * opcionales `minibus*` definidos en `src/types/minibus.ts`.
 */
export function emitMinibusTelemetry(params: MinibusTelemetryParams): void {
  const { game, levelDef, config, run, bestMs } = params;
  const elapsedMs = Math.round(run.elapsedMs);
  const progressPct = Math.round(run.progressPct);
  const lane = run.laneIndex + 1;
  const lanes = config.lanes.length;
  const difficulty = peekSelectedDifficulty();
  const medal = getMedalForTime(run.elapsedMs, scaleTargetTimes(levelDef.targetTimes, difficulty));
  const minibusDrinkNotice = run.status === 'playing' ? run.drinks.notice(run.y) : '';
  const hazard = run.crossings.brakeMs ? run.crossings.notice
    : run.hazards.notice || run.drinks.skidNotice || run.crossings.notice;
  const minibusHazardNotice = run.status === 'playing' ? hazard : '';
  const slowed = run.hazards.slowMs > 0;
  const statusNotice = run.duel.active ? '' : routePrompt(run);

  const snapshot: HudSnapshot = {
    mode: 'minibus',
    minibusUseHorn: run.duel.active || !!run.crossings.active,
    levelId: 'minibus',
    levelTitle: levelDef.title,
    institution: run.sector.name,
    hp: run.hp,
    maxHp: config.maxHp,
    dashReadyRatio: run.turboReadyRatio,
    frozen: false,
    slowed,
    statusNotice,
    elapsedMs,
    bossActive: false,
    bossName: '',
    bossHp: 0,
    bossMaxHp: 1,
    status: run.status,
    bestMs,
    medal,
    tokensCollected: run.tokensCollected,
    tokensTotal: config.tokens.length,
    goldenTokensCollected: 0,
    goldenTokensTotal: 0,
    hudGoldenText: '',
    tutorialJumpUsed: false,
    tutorialDashUsed: false,
    tutorialGuideVisible: false,
    minibusDrinkNotice,
    minibusHazardNotice,
    minibusLane: lane,
    minibusLanes: lanes,
    minibusProgressPct: progressPct,
    minibusTickets: run.tickets,
    minibusBribes: run.bribes
  };

  window.__GAME_DEBUG__ = {
    scene: 'MinibusScene',
    levelId: 'minibus',
    status: run.status,
    playerHp: run.hp,
    playerX: Math.round(run.x),
    playerY: Math.round(run.y),
    frozen: false,
    playerSlowed: slowed,
    hudStatusNotice: statusNotice,
    bossActive: false,
    bossHp: 0,
    elapsedMs,
    minionCount: 0,
    tokensCollected: run.tokensCollected,
    goldenTokensCollected: 0,
    goldenTokensTotal: 0,
    hudGoldenText: '',
    tutorialJumpUsed: false,
    tutorialDashUsed: false,
    tutorialGuideVisible: false,
    minibusDrinkNotice,
    minibusHazardNotice,
    minibusLane: lane,
    minibusLanes: lanes,
    minibusDrinks: run.drinks.collected,
    minibusDrinkBonusMs: run.drinks.bonusMs,
    minibusInverted: run.drinks.inverted,
    minibusSkidMs: Math.ceil(run.drinks.remainingMs),
    minibusSkidding: run.drinks.inverted,
    minibusSkids: run.drinks.collected,
    minibusDistancePct: progressPct,
    minibusTickets: run.tickets,
    minibusBribes: run.bribes,
    minibusSignalsPassed: run.signalsPassed,
    minibusBarriersHit: run.barriersHit,
    minibusCheckpointResult: run.retenes.find(r => r.outcomeAt !== undefined &&
      run.traffic.clock - r.outcomeAt < 900)?.outcome,
    minibusConesHit: run.conesHit,
    minibusTokens: run.tokensCollected,
    minibusTurboActive: run.turboActive,
    minibusTurboReady: run.turboReadyRatio >= 1,
    minibusGreenStreak: run.greenStreak,
    minibusSiren: !!run.siren,
    minibusExpress: run.tokens.filter(t => t.collected && t.def.express).length,
    minibusPhase: run.sector.name,
    minibusSprite: params.sprite,
    minibusHudActive: game.scene.isActive('HudScene'),
    minibusSurface: run.hazards.surface,
    minibusSlowed: slowed,
    minibusVehiclesDodged: run.traffic.dodged,
    minibusVehicleHits: run.traffic.hits,
    minibusPotholesBroken: run.hazards.broken,
    minibusCrosswalkLane: run.crossings.active ? run.crossings.active.def.lane + 1 : undefined,
    minibusEmergencyStops: run.crossings.stops,
    minibusPedestriansWarned: run.crossings.warned,
    minibusBraking: run.crossings.brakeMs > 0,
    minibusDuelPhase: run.duel.phase,
    minibusDodgeSide: run.duel.phase === 'dodge' ? run.duel.side : undefined,
    minibusDuelHits: run.duel.hits,
    minibusDuelMisses: run.duel.misses,
    minibusTraffic: run.traffic.vehicles.map(({ x, y, warning, turn, def }) => ({
      x, y, warning, kind: def.kind, route: def.route, turning: turn > 0 && turn < 1, toLane: def.toLane + 1
    })),
    minibusSector: run.sector.name,
    minibusSpeed: Math.round(run.currentSpeed),
    minibusDistrictArt: DISTRICT_TEXTURE_KEYS.every((key) => game.textures.exists(key)),
    difficulty,
    statsRunsCount: getStatsRunsCount()
  };

  game.events.emit('hud:update', snapshot);
}
