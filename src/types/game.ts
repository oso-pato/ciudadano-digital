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
  /** Token dorado de la "Ventanilla de Turno Extra" (recompensa grande en plataforma elevada). */
  golden?: boolean;
  /** Etiqueta flotante opcional que acompaña al token (ej.: "TURNO EXTRA -1.5s"). */
  label?: string;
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

export interface StampPressDef {
  /** Centro horizontal de la prensa. */
  x: number;
  /** Y del punto de impacto contra el suelo (centro de la zona de peligro). */
  floorY: number;
  /** Duración total de un ciclo rítmico completo. */
  periodMs: number;
  /** Tiempo de aviso (zona pulsante) antes del golpe. */
  telegraphMs: number;
  /** Ventana en la que el sello está abajo y hace daño. */
  slamMs: number;
  /** Desfase de fase para encadenar varias prensas sin solaparse. */
  offsetMs?: number;
  plateWidth?: number;
  travel?: number;
  damage?: number;
  label?: string;
}

export interface BoostPadDef {
  /** Centro horizontal del impulsor "Trámite Express". */
  x: number;
  /** Y del borde superior del suelo firme donde se apoya el impulsor. */
  floorY: number;
  /** Velocidad vertical del impulso (negativa = hacia arriba). */
  launchVelocityY: number;
  width?: number;
  height?: number;
  /** Tiempo mínimo entre dos impulsos del mismo pad. */
  cooldownMs?: number;
  label?: string;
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
  stampPresses?: StampPressDef[];
  boostPads?: BoostPadDef[];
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
  stampPressCount?: number;
  stampPressTelegraph?: number;
  stampPressSlam?: number;
  stampPressHits?: number;
  boostPadCount?: number;
  boostPadUses?: number;
  goldenTokensCollected?: number;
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
