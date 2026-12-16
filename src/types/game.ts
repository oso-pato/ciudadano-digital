export type LevelId = 'impuestos' | 'derechos_reales';

export type GameStatus = 'menu' | 'playing' | 'boss' | 'victory' | 'defeat';

export type HazardKind = 'slow_queue' | 'fine_spikes' | 'ink_puddle';

export type MinionKind =
  | 'inspector_maltratador'
  | 'archivador_hostil'
  | 'cajero_impaciente'
  | 'tramoyista_escudo';

export type BossKind = 'tax_monster' | 'registry_seal';

export type MedalKind = 'gold' | 'silver' | 'bronze' | null;

export interface PlatformDef {
  x: number;
  y: number;
  width: number;
  height: number;
  tint?: number;
  temporary?: boolean;
  label?: string;
}

export interface TokenDef {
  x: number;
  y: number;
  bonusMs?: number;
}

export interface HazardDef {
  x: number;
  y: number;
  width: number;
  height: number;
  kind: HazardKind;
  label?: string;
}

export interface MinionSpawnDef {
  x: number;
  y: number;
  kind: MinionKind;
  patrolMinX: number;
  patrolMaxX: number;
}

export interface RegistrySealConfig {
  telegraphMs: number;
  inkPuddleDurationMs: number;
  inkPuddleWidth: number;
  folioMaxHp: number;
  folioReshieldMs: number;
  folioSpawns: Array<{ x: number; y: number }>;
}

export interface BossDef {
  kind: BossKind;
  name: string;
  subtitle: string;
  maxHp: number;
  spawnX: number;
  spawnY: number;
  triggerX: number;
  arenaLeftX: number;
  arenaRightX: number;
  registrySeal?: RegistrySealConfig;
}

export interface TargetTimes {
  goldMs: number;
  silverMs: number;
  bronzeMs: number;
}

export interface LevelDefinition {
  id: LevelId;
  order: number;
  title: string;
  institution: string;
  description: string;
  worldWidth: number;
  worldHeight: number;
  backgroundColor: string;
  accentColor: number;
  spawnX: number;
  spawnY: number;
  targetTimes: TargetTimes;
  platforms: PlatformDef[];
  tokens?: TokenDef[];
  hazards: HazardDef[];
  minions: MinionSpawnDef[];
  boss: BossDef;
}

export interface HudSnapshot {
  levelId: LevelId;
  levelTitle: string;
  institution: string;
  hp: number;
  maxHp: number;
  dashReadyRatio: number;
  frozen: boolean;
  elapsedMs: number;
  bossActive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  status: GameStatus;
  bestMs: number | null;
  medal: MedalKind;
  tokensCollected: number;
  tokensTotal: number;
  fullRun?: boolean;
  fullRunTotalMs?: number;
  fullRunBestMs?: number | null;
  fullRunStageIndex?: number;
  fullRunStageCount?: number;
  fullRunCompleted?: boolean;
}

export interface GameDebugState {
  scene: string;
  levelId: LevelId | null;
  status: GameStatus;
  playerHp: number;
  playerX: number;
  playerY: number;
  frozen: boolean;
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
  fullRun?: boolean;
  fullRunTotalMs?: number;
  fullRunStageIndex?: number;
  fullRunCompleted?: boolean;
}

declare global {
  interface Window {
    __GAME_DEBUG__?: GameDebugState;
  }
}
