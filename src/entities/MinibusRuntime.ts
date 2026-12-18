import type {
  MinibusConeDef,
  MinibusPotholeDef,
  MinibusRetenDef,
  MinibusSignalDef,
  MinibusTokenDef
} from '../types/minibus';

export type MinibusRunStatus = 'playing' | 'victory' | 'defeat';

export interface RuntimeSignal {
  def: MinibusSignalDef;
  resolved: boolean;
}

export interface RuntimeCone {
  def: MinibusConeDef;
  resolved: boolean;
}

export interface RuntimeReten {
  def: MinibusRetenDef;
  resolved: boolean;
  bribed: boolean;
  outcome?: 'paid' | 'fined';
  outcomeAt?: number;
  paymentFrom?: { x: number; y: number };
}

export interface RuntimeToken {
  def: MinibusTokenDef;
  resolved: boolean;
  collected: boolean;
}

export interface MinibusRoadEvent {
  type: 'road';
  surface: MinibusPotholeDef['kind'];
  broken: boolean;
  y: number;
}

export type MinibusEvent =
  | { type: 'horn' }
  | { type: 'brake'; x: number; y: number; penaltyMs: number }
  | (MinibusRoadEvent & { x: number })
  | { type: 'collision'; rival: string; x: number; y: number }
  | { type: 'drink'; brand: string; bonusMs: number; x: number; y: number }
  | { type: 'streak'; x: number; y: number }
  | { type: 'turbo'; x: number; y: number }
  | { type: 'signal-green'; x: number; y: number }
  | { type: 'signal-yellow'; x: number; y: number }
  | { type: 'signal-red'; x: number; y: number }
  | { type: 'barrier'; x: number; y: number; penaltyMs: number }
  | { type: 'cone'; x: number; y: number }
  | { type: 'bribe'; x: number; y: number; costMs: number }
  | { type: 'reten'; x: number; y: number }
  | { type: 'token'; x: number; y: number; bonusMs: number }
  | { type: 'finish'; x: number; y: number }
  | { type: 'defeat'; x: number; y: number };
