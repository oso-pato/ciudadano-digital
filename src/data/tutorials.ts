import type { TutorialDef } from '../entities/TutorialGuide';

/**
 * Guías breves por nivel. El Nivel 1/2 usan las mismas acciones de salto/dash
 * con etiquetas de contexto; el Nivel 3 añade un paso de detenerse en luz roja.
 */
export const TUTORIALS: Record<string, TutorialDef> = {
  impuestos: {
    clearX: 950,
    steps: [
      { id: 'jump', label: 'SALTA: ESPACIO', actions: [{ kind: 'key', key: 'SPACE' }] },
      {
        id: 'dash',
        label: 'DASH: SHIFT / K',
        actions: [
          { kind: 'key', key: 'K' },
          { kind: 'key', key: 'SHIFT' }
        ]
      }
    ]
  },
  derechos_reales: {
    clearX: 950,
    steps: [
      { id: 'jump', label: 'SALTA: ESPACIO · TINTA', actions: [{ kind: 'key', key: 'SPACE' }] },
      {
        id: 'dash',
        label: 'DASH: SHIFT / K · PRENSAS',
        actions: [
          { kind: 'key', key: 'K' },
          { kind: 'key', key: 'SHIFT' }
        ]
      }
    ]
  },
  transito: {
    clearX: 950,
    steps: [{ id: 'red_light', label: 'DETENTE EN LUZ ROJA', actions: [{ kind: 'red_light' }] }]
  },
  salud: {
    clearX: 950,
    steps: [
      { id: 'jump', label: 'SALTA: ESPACIO · FICHA', actions: [{ kind: 'key', key: 'SPACE' }] },
      {
        id: 'dash',
        label: 'DASH: SHIFT / K · TURNO',
        actions: [
          { kind: 'key', key: 'K' },
          { kind: 'key', key: 'SHIFT' }
        ]
      }
    ]
  }
};