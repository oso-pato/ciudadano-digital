import type { BuiltinLevelId, LevelDefinition } from '../types/game';
import { isMapId } from './levelDefs/mapCatalog';

export function visualLevelId(level: Pick<LevelDefinition, 'id' | 'templateId'>): BuiltinLevelId {
  if (level.templateId) return level.templateId;
  if (level.id === 'minibus') return 'minibus';
  if (level.id === 'salud') return 'salud';
  if (isMapId(level.id)) return level.id;
  return 'impuestos';
}
