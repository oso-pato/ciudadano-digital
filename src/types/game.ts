export type LevelId = 'impuestos' | 'derechos_reales' | 'transito' | 'aduana';

export type GameStatus = 'menu' | 'playing' | 'boss' | 'victory' | 'defeat';

export type HazardKind = 'slow_queue' | 'fine_spikes' | 'ink_puddle';

export type MinionKind =
  | 'inspector_maltratador'
  | 'archivador_hostil'
  | 'cajero_impaciente'
  | 'tramoyista_escudo';

export type BossKind = 'tax_monster' | 'registry_seal' | 'traffic_radar' | 'customs_holder';

export type TrafficLightState = 'green' | 'yellow' | 'red';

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

export interface TrafficLightDef {
  /** Centro horizontal del semáforo. */
  x: number;
  /** Y del borde superior del suelo firme donde se apoya el poste. */
  floorY: number;
  /** Duración de la luz verde. */
  greenMs: number;
  /** Duración de la luz amarilla (aviso previo). */
  yellowMs: number;
  /** Duración de la luz roja: moverse dentro de la zona conlleva multa. */
  redMs: number;
  /** Desfase de ciclo para encadenar varios semáforos. */
  offsetMs?: number;
  /** Ancho de la zona de control (luz roja castiga dentro de ella). */
  width?: number;
  /** Tiempo mínimo entre dos multas del mismo semáforo. */
  violationCooldownMs?: number;
  /** Daño de la multa por luz roja. */
  damage?: number;
  label?: string;
}

export interface TrafficRadarConfig {
  /** Aviso previo antes del flash de fotomulta. */
  flashTelegraphMs: number;
  /** Duración del flash activo. */
  flashMs: number;
  /** Alcance horizontal del flash desde el radar. */
  flashRange: number;
  /** Número de conos/infracciones lanzados por ráfaga. */
  coneCount: number;
  /** Aviso previo del barrido de radar de Fase 2. */
  sweepTelegraphMs: number;
  /** Duración del barrido de radar de Fase 2. */
  sweepMs: number;
  /** Daño del barrido de radar. */
  sweepDamage: number;
}

export interface ConveyorBeltDef {
  /** Centro horizontal de la cinta transportadora. */
  x: number;
  /** Y del borde superior del suelo donde se apoya la cinta. */
  floorY: number;
  width: number;
  /** Velocidad de arrastre en px/s (positiva = hacia la derecha, negativa = izquierda). */
  speed: number;
  height?: number;
  label?: string;
}

export interface CustomsHolderConfig {
  /** Aviso previo antes de estampar la carga en el suelo. */
  slamTelegraphMs: number;
  /** Daño del impacto de carga sobre el jugador. */
  slamDamage: number;
  /** Ancho de la zona de impacto del contenedor. */
  slamWidth: number;
  /** Crates lanzados en ráfaga por el boss. */
  burstCount: number;
  /** Crates lanzados en ráfaga durante la Fase 2 (<50% HP). */
  phaseTwoBurstCount: number;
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
  trafficRadar?: TrafficRadarConfig;
  customsHolder?: CustomsHolderConfig;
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
  trafficLights?: TrafficLightDef[];
  conveyors?: ConveyorBeltDef[];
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
  slowed: boolean;
  statusNotice: string;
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
  goldenTokensCollected: number;
  goldenTokensTotal: number;
  /** Texto exacto que pinta el HUD del contador dorado. */
  hudGoldenText: string;
  /** Aviso de ataque telegrafiado del Radar Blindado (vacío si no aplica). */
  bossWarning: string;
  /** Texto final que pinta la línea de estado del HUD. */
  hudNoticeText: string;
  tutorialJumpUsed: boolean;
  tutorialDashUsed: boolean;
  tutorialGuideVisible: boolean;
  tutorialSteps: Array<{ id: string; label: string; done: boolean }>;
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
  playerSlowed?: boolean;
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
  bossWarning?: string;
  hudGoldenText?: string;
  hudNoticeText?: string;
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
