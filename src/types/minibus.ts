export type MinibusLaneSignal = 'green' | 'yellow' | 'red';

export type MinibusVehicleDef = (
  | { kind: 'taxi'; route?: never }
  | { kind: 'trufi'; route: '21' | '42' }
) & {
  /** Posición de salida. El vehículo arranca al acercarse el jugador. */
  y: number;
  speed: number;
  lane: number;
  toLane: number;
  warningPx: number;
  warningMs: number;
  slideMs: number;
};

export interface MinibusPotholeDef {
  kind: 'oil' | 'pothole' | 'calamina' | 'asphalt';
  /** Longitud jugable del tramo, centrado en y. Sin longitud es un impacto puntual. */
  lengthPx?: number;
  y: number;
  lane: number;
  slowMs: number;
}

export interface MinibusSignalDef {
  cycleMs?: number;
  phaseOffsetMs?: number;
  /** Y del mundo donde cruza la línea del semáforo (el minibús avanza hacia Y menor). */
  y: number;
  /** Estado de cada carril (índice 0..lanes-1): rojo multa, amarillo penaliza tiempo, verde seguro. */
  lanes: MinibusLaneSignal[];
  label?: string;
}

export interface MinibusConeDef {
  y: number;
  /** Carril bloqueado por obras (índice 0..lanes-1). */
  lane: number;
  /** Señal engañosa que apunta hacia el carril bloqueado. */
  signLabel?: string;
}

export interface MinibusBarrierDef {
  y: number;
  lane: number;
  label: string;
  penaltyMs: number;
}

export interface MinibusRetenDef {
  secondLane?: number;
  sirenRange?: number;
  y: number;
  lane: number;
  /** Coste en milisegundos de pagar la coima con la bocina para pasar el retén. */
  bribeCostMs: number;
  label?: string;
}

export interface MinibusTokenDef {
  y: number;
  lane: number;
  express?: boolean;
  bonusMs: number;
}

export interface MinibusDrinkDef {
  brand: 'PACEÑA' | 'HUARI';
  y: number;
  lane: number;
  bonusMs: number;
  durationMs: number;
  driftPx: number;
  warningPx: number;
}

export interface MinibusBeerDef extends Omit<MinibusDrinkDef, 'brand'> {
  brand: 'pacena' | 'huari';
  skidDirection: -1 | 1;
}

export type MinibusDuelPhase = 'road' | 'ready' | 'dodge' | 'counter' | 'hit' | 'miss' | 'won' | 'done' | 'lost';

export interface MinibusLevelConfig {
  duel: {
    y: number;
    dodges: (-1 | 1)[];
    readyMs: number;
    dodgeMs: number;
    counterMs: number;
    reactionMs: number;
    maxMisses: number;
  };
  drinks: MinibusBeerDef[];
  worldHeight: number;
  startY: number;
  finishY: number;
  lanes: number[];
  sectors: { name: string; startY: number; speedFactor: number }[];
  streakRechargeMs: number;
  streakBonusMs: number;
  cruiseSpeed: number;
  turboMultiplier: number;
  turboDurationMs: number;
  turboCooldownMs: number;
  maxHp: number;
  hitCooldownMs: number;
  yellowPenaltyMs: number;
  crossings: { y: number; lane: number; warningPx: number; stopPx: number; brakeMs: number; penaltyMs: number }[];
  trafficStartPx: number;
  vehicles: MinibusVehicleDef[];
  potholes: MinibusPotholeDef[];
  slowFactor: number;
  signals: MinibusSignalDef[];
  cones: MinibusConeDef[];
  barriers: MinibusBarrierDef[];
  retenes: MinibusRetenDef[];
  tokens: MinibusTokenDef[];
}

/** Campos aditivos de solo lectura en `window.__GAME_DEBUG__` para el Nivel 5. */
export interface MinibusDebugFields {
  minibusDuelPhase?: MinibusDuelPhase;
  minibusDodgeSide?: -1 | 1;
  minibusDuelHits?: number;
  minibusDuelMisses?: number;
  minibusLane?: number;
  minibusDrinkNotice?: string;
  minibusHazardNotice?: string;
  minibusLanes?: number;
  minibusDrinks?: number;
  minibusDrinkBonusMs?: number;
  minibusInverted?: boolean;
  minibusSkidMs?: number;
  minibusSkidding?: boolean;
  minibusSkids?: number;
  minibusDistancePct?: number;
  minibusTickets?: number;
  minibusBribes?: number;
  minibusSignalsPassed?: number;
  minibusBarriersHit?: number;
  minibusCheckpointResult?: 'paid' | 'fined';
  minibusConesHit?: number;
  minibusTokens?: number;
  minibusTurboActive?: boolean;
  minibusTurboReady?: boolean;
  minibusSiren?: boolean;
  minibusExpress?: number;
  minibusPhase?: string;
  minibusSprite?: string;
  minibusHudActive?: boolean;
  minibusSurface?: MinibusPotholeDef['kind'];
  minibusSlowed?: boolean;
  minibusVehiclesDodged?: number;
  minibusVehicleHits?: number;
  minibusPotholesBroken?: number;
  minibusCrosswalkLane?: number;
  minibusPedestriansWarned?: number;
  minibusEmergencyStops?: number;
  minibusBraking?: boolean;
  minibusTraffic?: {
    x: number; y: number; warning: boolean;
    kind?: MinibusVehicleDef['kind']; route?: string; turning?: boolean; toLane?: number;
  }[];
  minibusSector?: string;
  minibusGreenStreak?: number;
  minibusSpeed?: number;
  minibusDistrictArt?: boolean;
}

/** Campos aditivos del snapshot del HUD para el modo minibús. */
export interface MinibusHudFields {
  minibusUseHorn?: boolean;
  mode?: 'platformer' | 'minibus';
  minibusLane?: number;
  minibusDrinkNotice?: string;
  minibusHazardNotice?: string;
  minibusLanes?: number;
  minibusProgressPct?: number;
  minibusTickets?: number;
  minibusBribes?: number;
}
