// Fracción del rugido en la que se acentúa el segundo pulso vocal.
export const ROAR_ACCENT = 0.64;

export const GARGOYLE_CELL_W = 240;
export const GARGOYLE_CELL_H = 208;
export const GARGOYLE_SCALE = 0.76;

/**
 * Índices de fotograma en la hoja `gargola.webp` (6 columnas × 5 filas = 30 fotogramas de 240×208):
 * - 0..2: Postura en el estante superior y salto inicial
 * - 3..5: Descenso aéreo planeando y caída rápida
 * - 6..9: Aterrizaje pesado con polvo/papeles, agachado e incorporación
 * - 10..12: Inhalación profunda, retención y bufido de vapor
 * - 13..17: Embestida y superrugido (4 cuadros con ondas sónicas y carpetas volando)
 * - 18..21: Jadeo con vapor, mirada furiosa y ajuste de lentes (#21)
 * - 22..23: Guardia de combate en suelo
 * - 24..25: Vuelo / aleteo en combate (alas arriba / alas abajo)
 * - 26..27: Preparación con carpeta roja y lanzamiento de deudas / citación
 * - 28: Ataque de congelamiento de cuenta (lentes cian + cristal de hielo)
 * - 29: Reacción de daño (retroceso con lentes torcidos)
 */
export const GARGOYLE_FRAMES = {
  PERCH_IDLE: 0,
  PERCH_WINGS: 1,
  PERCH_LEAP: 2,
  DESCENT_GLIDE_1: 3,
  DESCENT_GLIDE_2: 4,
  DESCENT_DIVE: 5,
  LAND_IMPACT: 6,
  LAND_SETTLE: 7,
  LAND_CROUCH: 8,
  STAND_UP: 9,
  INHALE_OPEN: 10,
  INHALE_HOLD: 11,
  INHALE_STEAM: 12,
  ROAR_LUNGE: 13,
  ROAR_BLAST_1: 14,
  ROAR_BLAST_2: 15,
  ROAR_BLAST_3: 16,
  ROAR_BLAST_4: 17,
  RECOVER_STEAM: 18,
  RECOVER_BREATH: 19,
  RECOVER_GLARE: 20,
  RECOVER_GLASSES: 21,
  GROUND_READY_1: 22,
  GROUND_READY_2: 23,
  HOVER_UP: 24,
  HOVER_DOWN: 25,
  ATTACK_WINDUP: 26,
  ATTACK_THROW: 27,
  ATTACK_FREEZE: 28,
  HURT_RECOIL: 29
} as const;

export const ROAR_WIND = { reach: 740, travelMs: 300, speed: 164, rageSpeed: 202 };
export const TAX_ARCHIVES = [
  { x: 2010, shelfH: 192 },
  { x: 2205, shelfH: 240 },
  { x: 2410, shelfH: 192 }
];
export const TAX_CLOCKS = [2138, 2352];
export const PLASTER_BREAKS = [2470, 2160];
