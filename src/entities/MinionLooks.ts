import type { MinionKind } from '../types/game';

export function minionTextureKey(kind: MinionKind): string {
  if (kind === 'inspector_maltratador') return 'minion_inspector';
  if (kind === 'cajero_impaciente') return 'minion_cajero';
  if (kind === 'tramoyista_escudo') return 'minion_tramoyista';
  if (kind === 'recepcionista_ficha') return 'minion_recepcionista';
  return 'minion_archivador';
}

export function minionChaseSpeed(kind: MinionKind): number {
  if (kind === 'inspector_maltratador') return 85;
  if (kind === 'cajero_impaciente') return 70;
  if (kind === 'recepcionista_ficha') return 62;
  return 55;
}
