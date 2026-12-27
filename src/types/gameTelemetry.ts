import type { MinibusDebugFields, MinibusHudFields } from './minibus';
import type { GameStatus, LevelId, MedalKind, TrafficLightState } from './game';

export interface HudSnapshot extends MinibusHudFields {
  levelId: LevelId;
  levelTitle: string;
  institution: string;
  hp: number;
  maxHp: number;
  dashReadyRatio: number;
  frozen: boolean;
  slowed: boolean;
  statusNotice: string;
  elapsedMs: number;
  bossActive: boolean;
  bossName: string;
  bossIntroActive?: boolean;
  bossHp: number;
  bossMaxHp: number;
  status: GameStatus;
  bestMs: number | null;
  medal: MedalKind;
  tokensCollected: number;
  tokensTotal: number;
  goldenTokensCollected: number;
  goldenTokensTotal: number;
  hudGoldenText: string;
  bossWarning?: string;
  hudNoticeText?: string;
  tutorialJumpUsed: boolean;
  tutorialDashUsed: boolean;
  tutorialGuideVisible: boolean;
  tutorialSteps?: Array<{ id: string; label: string; done: boolean }>;
  fullRun?: boolean;
  fullRunTotalMs?: number;
  fullRunBestMs?: number | null;
  fullRunStageIndex?: number;
  fullRunStageCount?: number;
  fullRunCompleted?: boolean;
}

export interface GameDebugState extends MinibusDebugFields {
  scene: string;
  levelId: LevelId | null;
  status: GameStatus;
  playerHp: number;
  playerX: number;
  playerY: number;
  frozen: boolean;
  playerSlowed?: boolean;
  playerAnimation?: string;
  playerSheet?: string;
  copyActive?: boolean;
  copyStamped?: boolean;
  copySolved?: boolean;
  copyCounters?: number;
  hudStatusNotice?: string;
  bossActive: boolean;
  bossHp: number;
  elapsedMs: number;
  minionCount: number;
  tokensCollected?: number;
  bossState?: string;
  bossTelegraphActive?: boolean;
  bossInkPuddles?: number;
  bossShielded?: boolean;
  bossFolioActive?: boolean;
  bossFolioHp?: number;
  frontShieldBlocks?: number;
  tramoyistaCount?: number;
  stampPressCount?: number;
  stampPressTelegraph?: number;
  stampPressSlam?: number;
  stampPressHits?: number;
  boostPadCount?: number;
  boostPadUses?: number;
  trafficLightState?: TrafficLightState;
  trafficLightViolations?: number;
  conveyorBeltCount?: number;
  conveyorBeltPushes?: number;
  goldenTokensCollected?: number;
  goldenTokensTotal?: number;
  tutorialJumpUsed?: boolean;
  tutorialDashUsed?: boolean;
  tutorialGuideVisible?: boolean;
  tutorialSteps?: Array<{ id: string; label: string; done: boolean }>;
  bossFlashConeVisible?: boolean;
  bossFlashAlpha?: number;
  bossRoarCount?: number;
  bossRoarActive?: boolean;
  bossRoarPhase?: 'none' | 'perch' | 'descent' | 'land' | 'gate' | 'stare' | 'inhale' | 'roar' | 'recover';
  bossIntroActive?: boolean;
  bossIntroFrame?: number;
  bossFrame?: number;
  bossLanded?: boolean;
  bossArenaShake?: number;
  bossGateClosed?: boolean;
  bossWarning?: string;
  hudGoldenText?: string;
  hudNoticeText?: string;
  fullRun?: boolean;
  fullRunTotalMs?: number;
  fullRunStageIndex?: number;
  fullRunCompleted?: boolean;
  mobileControlsVisible?: boolean;
  mobileAutoShoot?: boolean;
  touchLeft?: boolean;
  touchRight?: boolean;
}

declare global {
  interface Window {
    __GAME_DEBUG__?: GameDebugState;
  }
}
