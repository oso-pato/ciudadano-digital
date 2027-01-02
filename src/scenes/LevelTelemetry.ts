import type { CarbonCopy } from '../entities/CarbonCopy';
import type Phaser from 'phaser';
import { LEVEL_ORDER } from '../data/levels';
import { getMedalForTime } from '../effects/GameJuice';
import type { BaseBoss } from '../entities/bosses/BaseBoss';
import { CustomsHolderBoss } from '../entities/bosses/CustomsHolderBoss';
import { RegistrySealBoss } from '../entities/bosses/RegistrySealBoss';
import type { Minion } from '../entities/Minion';
import type { Player } from '../entities/Player';
import type { BoostPadManager } from '../entities/BoostPad';
import type { ConveyorBeltManager } from '../entities/ConveyorBelt';
import type { StampPressManager } from '../entities/StampPress';
import type { TrafficLightManager } from '../entities/TrafficLight';
import type { TutorialGuide } from '../entities/TutorialGuide';
import { TrafficRadarBoss } from '../entities/bosses/TrafficRadarBoss';
import { TaxMonsterBoss } from '../entities/bosses/TaxMonsterBoss';
import type { GameStatus, HudSnapshot, LevelDefinition } from '../types/game';
import { getFullRunTargetTimes, getStageIndex } from '../utils/fullRun';
import { getTouchInputState, isMobileControlsEnabled } from '../utils/mobile';
import type { LevelStatsBridge } from './LevelStatsBridge';
import { scaleTargetTimes } from '../stats/difficulty';
import { resolveActors } from '../data/levelDefs/actors';
import { readPresentationDebug } from './LevelPresentation';

export interface TelemetryParams {
  stats: LevelStatsBridge;
  game: Phaser.Game;
  levelDef: LevelDefinition;
  status: GameStatus;
  elapsedMs: number;
  tokensCollected: number;
  goldenTokensCollected: number;
  tutorialGuide?: TutorialGuide | null;
  frontShieldBlocks: number;
  player: Player;
  copy: CarbonCopy;
  boss: BaseBoss;
  minions: Minion[];
  stampPresses?: StampPressManager;
  boostPads?: BoostPadManager;
  trafficLights?: TrafficLightManager;
  conveyors?: ConveyorBeltManager;
  enemyShots?: Phaser.Physics.Arcade.Group;
  fullRun: boolean;
  accumulatedMs: number;
  fullRunCompleted: boolean;
}

export function emitLevelTelemetry(params: TelemetryParams): void {
  const {
    game,
    levelDef,
    status,
    elapsedMs,
    tokensCollected,
    goldenTokensCollected,
    tutorialGuide,
    frontShieldBlocks,
    player,
    boss,
    minions,
    stampPresses,
    boostPads,
    trafficLights,
    conveyors,
    enemyShots,
    fullRun,
    accumulatedMs,
    fullRunCompleted
  } = params;

  const tutorialJumpUsed = tutorialGuide?.isStepDone('jump') ?? false;
  const tutorialDashUsed = tutorialGuide?.isStepDone('dash') ?? false;
  const tutorialGuideVisible = tutorialGuide?.visible ?? false;
  const tutorialSteps = tutorialGuide
    ? tutorialGuide.steps.map((step) => ({
        id: step.id,
        label: step.label,
        done: tutorialGuide.isStepDone(step.id)
      }))
    : [];
  const fullRunTotalMs = accumulatedMs + elapsedMs;
  const fullRunStageIndex = getStageIndex(levelDef.id);
  const medalTargets = fullRun
    ? scaleTargetTimes(getFullRunTargetTimes(), params.stats.difficulty)
    : levelDef.targetTimes;
  const medal = fullRun
    ? getMedalForTime(fullRunTotalMs, medalTargets)
    : getMedalForTime(elapsedMs, medalTargets);
  const statusNotice = player.isFrozen
    ? '❄ ¡CUENTA CONGELADA! ❄'
    : player.isSlowed
      ? '¡MARCHA LENTA! SALTA O USA DASH'
      : player.scene.data.get('fichaDraining') === true
        ? '¡FICHA AGOTADA! RECOGE UN TURNO'
        : '';
  const goldenTokensTotal = levelDef.tokens?.filter((t) => t.golden).length ?? 0;
  const hudGoldenText =
    goldenTokensTotal > 0
      ? `${levelDef.tokens?.find((token) => token.golden)?.hudLabel ?? 'TURNO EXTRA'} ${goldenTokensCollected}/${goldenTokensTotal}  -${((levelDef.goldenBonusMs ?? 1500) / 1000).toFixed(1)}s`
      : '';

  const sealBoss = boss instanceof RegistrySealBoss ? boss : null;
  const sealMotion = sealBoss?.getMotionDebug();
  const sealArena = sealBoss?.getArenaDestructionTelemetry();
  const sealOctopus = sealBoss?.getOctopusTelemetry();
  const radarBoss = boss instanceof TrafficRadarBoss ? boss : null;
  const customsBoss = boss instanceof CustomsHolderBoss ? boss : null;
  const taxBoss = boss instanceof TaxMonsterBoss ? boss : null;
  const taxRoar = taxBoss?.getRoarTelemetry();
  const taxWarning = taxBoss?.getWarningText() ?? '';
  const sealWarning = sealBoss?.getWarningText() ?? '';
  const radarWarning = radarBoss?.isFlashConeVisible()
    ? radarBoss.getRadarState() === 'flashing'
      ? '⚠ FOTOMULTA: ¡YA!'
      : '⚠ FOTOMULTA: PREPARATE'
    : '';
  const bossWarning = radarWarning || taxWarning || sealWarning;
  const copyHint = boss.isBossActive && boss.bossDef.counterDamage && params.copy.counters === 0
    ? 'DASH · Tu copia devuelve ' + (sealBoss ? 'el sello' : radarBoss ? 'conos' : customsBoss ? 'cajas' : levelDef.boss.kind === 'receta_ilegible' ? 'ondas' : 'facturas')
    : levelDef.copyPuzzle && !params.copy.solved && player.x < 380
      ? params.copy.stamped ? 'Copia en I · Salta al sello II' : 'DASH sobre I · Deja una copia y alcanza II'
      : '';
  const hudNoticeText = bossWarning || statusNotice || copyHint;

  const snapshot: HudSnapshot = {
    milestones: params.stats.milestones, routeProgressPct: params.stats.progressPct,
    levelId: levelDef.id,
    levelTitle: levelDef.title,
    institution: levelDef.institution,
    hp: player.hp,
    maxHp: player.maxHp,
    dashReadyRatio: player.dashReadyRatio,
    frozen: player.isFrozen,
    slowed: player.isSlowed,
    statusNotice,
    elapsedMs,
    bossActive: boss.isBossActive,
    bossName: levelDef.boss.name,
    bossIntroActive: taxBoss?.inIntro,
    bossHp: boss.hp,
    bossMaxHp: boss.maxHp,
    status,
    bestMs: params.stats.bestMs,
    medal,
    tokensCollected,
    tokensTotal: levelDef.tokens?.length ?? 0,
    goldenTokensCollected,
    goldenTokensTotal,
    hudGoldenText,
    bossWarning,
    hudNoticeText,
    bossReshieldMs: sealBoss?.getReshieldMs() ?? 0,
    bossRevealStage: sealBoss?.getRevealStage() ?? 0,
    bossRevealFrame: sealBoss?.getRevealFrame() ?? 0,
    bossShownFrame: sealBoss?.getShownFrame(),
    registryPropCount: Number(game.scene.getScene('LevelScene')?.data.get('registryPropCount') ?? 0),
    tutorialJumpUsed,
    tutorialDashUsed,
    tutorialGuideVisible,
    tutorialSteps,
    fullRun,
    fullRunTotalMs,
    fullRunBestMs: fullRun ? params.stats.fullRunBestMs : null,
    fullRunStageIndex,
    fullRunStageCount: LEVEL_ORDER.length,
    fullRunCompleted
  };

  const pressTelemetry = stampPresses?.getTelemetry();
  const boostPadTelemetry = boostPads?.getTelemetry();
  const trafficTelemetry = trafficLights?.getTelemetry();
  const conveyorTelemetry = conveyors?.getTelemetry();
  const touchState = getTouchInputState();
  const mobileVisible = isMobileControlsEnabled() && !taxBoss?.inIntro;
  const actors = resolveActors(levelDef.actors);
  const { difficulty, maxProgressPct, statsRunsCount } = params.stats;
  window.__GAME_DEBUG__ = {
    difficulty, maxProgressPct, statsRunsCount,
    scene: 'LevelScene',
    levelId: levelDef.id,
    status,
    playerHp: player.hp,
    playerMaxHp: player.maxHp,
    playerGravity: actors.gravity,
    playerMoveSpeed: actors.moveSpeed,
    playerJumpSpeed: actors.jumpSpeed,
    playerDashSpeed: actors.dashSpeed,
    playerDashMs: actors.dashMs,
    playerPatrolSpeed: actors.patrolSpeed,
    playerAttackMs: actors.attackMs,
    minionLeadX: minions.find((minion) => minion.active)?.x,
    enemyShotCount: Number(game.scene.getScene('LevelScene')?.data.get('enemyShotsFired') ?? enemyShots?.countActive(true) ?? 0),
    playerAnimation: player.anims.currentAnim?.key,
    playerSheet: player.texture.key,
    playerScale: Math.round(player.scaleX * 100),
    playerOpacity: Math.round(player.alpha * 100),
    playerTint: player.tintTopLeft,
    playerFrame: String(player.frame.name),
    bgFarParallax: readPresentationDebug(player.scene)?.bgFarParallax,
    bgMidParallax: readPresentationDebug(player.scene)?.bgMidParallax,
    bgNearParallax: readPresentationDebug(player.scene)?.bgNearParallax,
    bgFarOpacity: readPresentationDebug(player.scene)?.bgFarOpacity,
    presentationFallback: readPresentationDebug(player.scene)?.presentationFallback,
    copyActive: params.copy.active,
    copyStamped: params.copy.stamped,
    copySolved: params.copy.solved,
    copyCounters: params.copy.counters,
    playerX: Math.round(player.x),
    playerY: Math.round(player.y),
    frozen: player.isFrozen,
    playerSlowed: player.isSlowed,
    hudStatusNotice: statusNotice,
    bossActive: boss.isBossActive,
    bossHp: boss.hp,
    bossMaxHp: boss.maxHp,
    bossTriggerX: levelDef.boss.triggerX,
    bossArenaLeftX: levelDef.boss.arenaLeftX,
    bossPhaseTwoHp: levelDef.boss.phaseTwoHp,
    medalGoldMs: medalTargets.goldMs,
    medalSilverMs: medalTargets.silverMs,
    medalBronzeMs: medalTargets.bronzeMs,
    copyBonusMs: levelDef.copyPuzzle?.bonusMs,
    qrBonusMs: levelDef.qrBonusMs,
    elapsedMs: Math.round(elapsedMs),
    minionCount: minions.filter((m) => m.active).length,
    tokensCollected,
    goldenTokensCollected,
    goldenTokensTotal,
    hudGoldenText,
    bossWarning,
    hudNoticeText,
    tutorialJumpUsed,
    tutorialDashUsed,
    tutorialGuideVisible,
    tutorialSteps,
    bossFlashConeVisible: radarBoss?.isFlashConeVisible() ?? false,
    bossFlashAlpha: radarBoss?.getFlashAlpha() ?? 0,
    bossRoarCount: taxRoar?.roarCount,
    bossRoarActive: taxRoar?.roarActive,
    bossRoarPhase: taxRoar?.roarPhase,
    bossIntroActive: false,
    bossIntroFrame: taxRoar?.introFrame,
    bossFrame: taxBoss?.currentFrameIndex,
    bossLanded: taxRoar?.landed,
    bossArenaShake: taxRoar?.arenaShake,
    bossGateClosed: taxRoar?.gateClosed,
    bossState:
      sealBoss?.getSealState() ?? radarBoss?.getRadarState() ?? customsBoss?.getCustomsState(),
    bossTelegraphActive: sealBoss?.isTelegraphingSlam(),
    bossInkPuddles: sealBoss?.getActiveInkPuddleCount(),
    bossInkFx: sealBoss?.getInkFxCount(),
    bossShielded: sealBoss?.isShieldActive(),
    bossFolioActive: sealBoss?.isFolioActive(),
    bossFolioHp: sealBoss?.getFolioHp(),
    bossFolioLink: sealBoss?.isFolioLinkVisible() ?? false,
    bossShieldBounces: sealBoss?.getShieldBounces() ?? 0,
    bossReshieldMs: sealBoss?.getReshieldMs() ?? 0,
    bossRevealStage: sealBoss?.getRevealStage() ?? 0,
    bossRevealFrame: sealBoss?.getRevealFrame() ?? 0,
    bossShownFrame: sealBoss?.getShownFrame(),
    bossX: sealBoss ? Math.round(sealBoss.x) : undefined,
    registryPropCount: Number(game.scene.getScene('LevelScene')?.data.get('registryPropCount') ?? 0),
    sealArenaTotalProps: sealArena?.total,
    sealArenaDestroyedProps: sealArena?.destroyed,
    sealRampageBursts: sealArena?.bursts,
    sealOctopusSurface: sealOctopus?.surface,
    sealOctopusWallTransitions: sealOctopus?.transitions,
    bossFloatPx: sealMotion?.floatPx,
    bossSquashMilli: sealMotion?.squashMilli,
    bossSquashPeakMilli: sealMotion?.squashPeakMilli,
    bossHitPulses: sealMotion?.hitPulses,
    bossPhaseTwo: sealBoss?.isPhaseTwo() ?? false,
    bossPhaseAura: sealMotion?.auraVisible ?? false,
    frontShieldBlocks,
    tramoyistaCount: minions.filter((m) => m.active && m.kind === 'tramoyista_escudo').length,
    stampPressCount: pressTelemetry?.count,
    stampPressTelegraph: pressTelemetry?.telegraph,
    stampPressSlam: pressTelemetry?.slam,
    stampPressHits: pressTelemetry?.hits,
    boostPadCount: boostPadTelemetry?.count,
    boostPadUses: boostPadTelemetry?.uses,
    trafficLightState: trafficTelemetry?.state ?? undefined,
    trafficLightViolations: trafficTelemetry?.violations ?? 0,
    conveyorBeltCount: conveyorTelemetry?.count ?? 0,
    conveyorBeltPushes: conveyorTelemetry?.pushes ?? 0,
    fullRun,
    fullRunTotalMs: Math.round(fullRunTotalMs),
    fullRunStageIndex,
    fullRunCompleted,
    mobileControlsVisible: mobileVisible,
    mobileAutoShoot: touchState.autoShoot,
    touchLeft: touchState.left,
    touchRight: touchState.right,
    trapVisuals: true
  };

  game.events.emit('hud:update', snapshot);
}
