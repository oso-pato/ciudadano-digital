export type { GameDebugState, HudSnapshot } from './gameTelemetry';

export type BuiltinLevelId = 'impuestos' | 'derechos_reales' | 'transito' | 'aduana' | 'minibus' | 'salud';
export type LevelId = BuiltinLevelId | (string & {});

export type GameStatus = 'menu' | 'playing' | 'boss' | 'victory' | 'defeat';

export type HazardKind = 'slow_queue' | 'fine_spikes' | 'ink_puddle';

export type MinionKind =
  | 'inspector_maltratador'
  | 'archivador_hostil'
  | 'cajero_impaciente'
  | 'tramoyista_escudo'
  | 'recepcionista_ficha';

export type BossKind = 'tax_monster' | 'registry_seal' | 'traffic_radar' | 'customs_holder' | 'minibus_road' | 'receta_ilegible';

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
  labelOffsetY?: number;
}
export interface TokenDef {
  x: number;
  y: number;
  bonusMs?: number;
  /** Token dorado de la "Ventanilla de Turno Extra" (recompensa grande en plataforma elevada). */
  golden?: boolean;
  /** Etiqueta flotante opcional que acompaña al token (ej.: "TURNO EXTRA -1.5s"). */
  label?: string;
  /** Nombre corto que se muestra en el contador HUD de tokens dorados. */
  hudLabel?: string;
}

export interface HazardDef {
  x: number;
  y: number;
  width: number;
  height: number;
  kind: HazardKind;
  label?: string;
  labelOffsetX?: number;
  labelOffsetY?: number;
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
  labelOffsetY?: number;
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
  sweepTelegraphMs?: number;
  inkPuddleDurationMs: number;
  inkPuddleWidth: number;
  folioMaxHp: number;
  folioReshieldMs: number;
  folioSpawns: Array<{ x: number; y: number }>;
  octopusSpeed?: number;
  octopusStandoff?: number;
  octopusHopMs?: number;
}

export interface BossRoarConfig {
  enabled: boolean;
  /** Usa la hoja de la gárgola con respaldo procedural. */
  useGargoyleVisual?: boolean;
  /** Tiempos en vivo de bajada del estante, aterrizaje y rugido en la arena (sin cinemática). */
  entrance?: {
    perchMs: number;
    descentMs: number;
    landMs: number;
    inhaleMs: number;
    roarMs: number;
    recoverMs: number;
  };
  /** Duración de la inhalación/aviso previo antes de abrir las fauces. */
  inhaleMs: number;
  /** Duración del rugido activo con ondas sónicas y sacudida del escenario. */
  roarMs: number;
  /** Si el boss vuelve a rugir (variante furiosa) al entrar en Fase 2. */
  phaseTwoRoar?: boolean;
  warningLabel?: string;
}

export interface BossDef {
  kind: BossKind;
  name: string;
  subtitle: string;
  maxHp: number;
  phaseTwoHp?: number;
  spawnX: number;
  spawnY: number;
  triggerX: number;
  arenaLeftX: number;
  arenaRightX: number;
  counterDamage?: number;
  roar?: BossRoarConfig;
  registrySeal?: RegistrySealConfig;
  trafficRadar?: TrafficRadarConfig;
  customsHolder?: CustomsHolderConfig;
  recetaIlegible?: RecetaIlegibleConfig;
}

export interface RecetaIlegibleConfig {
  teleportTelegraphMs: number;
  spiralCount: number;
  phaseTwoSpiralCount: number;
  camillaXs: number[];
}

export interface TargetTimes {
  goldMs: number;
  silverMs: number;
  bronzeMs: number;
}

export interface ActorParams {
  gravity?: number;
  moveSpeed?: number;
  jumpSpeed?: number;
  dashSpeed?: number;
  dashMs?: number;
  maxHp?: number;
  patrolSpeed?: number;
  attackMs?: number;
}

export interface PresentationParams {
  farKey?: string; midKey?: string; nearKey?: string;
  farParallax?: number; midParallax?: number; nearParallax?: number;
  farOpacity?: number; midOpacity?: number; nearOpacity?: number;
  farTint?: number; midTint?: number; nearTint?: number;
  farDepth?: number; midDepth?: number; nearDepth?: number;
  playerKey?: string; playerFrame?: number; playerScale?: number;
  playerAnchorX?: number; playerAnchorY?: number; playerTint?: number;
  playerOpacity?: number; playerDepth?: number;
  minionKey?: string; minionFrame?: number; minionScale?: number;
  minionAnchorX?: number; minionAnchorY?: number; minionTint?: number;
  minionOpacity?: number; minionDepth?: number;
  bossKey?: string; bossFrame?: number; bossScale?: number;
  bossAnchorX?: number; bossAnchorY?: number; bossTint?: number;
  bossOpacity?: number; bossDepth?: number;
}

export interface LevelDefinition {
  id: LevelId;
  templateId?: 'impuestos' | 'derechos_reales' | 'transito' | 'aduana' | 'salud';
  actors?: ActorParams;
  presentation?: PresentationParams;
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
  qrBonusMs?: number;
  goldenBonusMs?: number;
  platforms: PlatformDef[];
  copyPuzzle?: {
    source: { x: number; y: number };
    target: { x: number; y: number };
    bonusMs: number;
  };
  tokens?: TokenDef[];
  hazards: HazardDef[];
  minions: MinionSpawnDef[];
  stampPresses?: StampPressDef[];
  boostPads?: BoostPadDef[];
  trafficLights?: TrafficLightDef[];
  conveyors?: ConveyorBeltDef[];
  fichaClock?: { windowMs: number; drainPerSec: number };
  boss: BossDef;
}
