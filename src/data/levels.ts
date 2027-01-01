import { mapSchema } from './levelDefs/mapSchema';
import { applyMapToLevel } from './levelDefs/mapWorld';
import impuestosMap from './levelDefs/maps/impuestos.json' with { type: 'json' };
import derechos_realesMap from './levelDefs/maps/derechos_reales.json' with { type: 'json' };
import type { LevelDefinition, LevelId } from '../types/game';
import { ADUANA_LEVEL } from './levelDefs/aduana';
import { MINIBUS_LEVEL } from './levelDefs/minibus';
import { TRANSITO_LEVEL } from './levelDefs/transito';
import { SALUD_LEVEL } from './levelDefs/salud';
import { LEVEL_TEMPLATES } from './levelTemplates';

export { LEVEL_TEMPLATES };

export const LEVELS: Record<string, LevelDefinition> = {
  impuestos: applyMapToLevel(LEVEL_TEMPLATES.impuestos, mapSchema.parse(impuestosMap)),
  derechos_reales: applyMapToLevel(LEVEL_TEMPLATES.derechos_reales, mapSchema.parse(derechos_realesMap)),
  transito: TRANSITO_LEVEL,
  aduana: ADUANA_LEVEL,
  minibus: MINIBUS_LEVEL,
  salud: SALUD_LEVEL
};

export const LEVEL_ORDER: LevelId[] = ['impuestos', 'derechos_reales', 'transito', 'aduana'];

export { CUSTOM_LEVEL_ORDER } from './customMaps';
