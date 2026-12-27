export type SpriteCategory = 'player' | 'minions' | 'bosses' | 'sheets';
export type SpriteRole = 'active' | 'fallback' | 'prop';

export interface SpriteRuntimeInfo {
  role: SpriteRole;
  textureKey: string;
  activeFile: string;
  activeAtlas?: string;
  activeFrames: string;
  note?: string;
}

export interface SpriteEntry {
  file: string;
  label: string;
  category: SpriteCategory;
  kind: 'single' | 'sheet' | 'atlas';
  mime: 'image/png' | 'image/webp';
  width: number;
  height: number;
  description: string;
  nanoPrompt: string;
  runtime: SpriteRuntimeInfo;
  readOnly?: boolean;
}

const STYLE_TAIL =
  '16-bit crisp pixel art game sprite, dark ink outline, transparent-friendly solid bright magenta #ff00ff flat background, no shadows on background, no text, centered with clean padding.';

export const SPRITE_CATALOG: SpriteEntry[] = [
  {
    file: 'player.png',
    label: 'Ciudadano Digital (Quietud)',
    category: 'player',
    kind: 'single',
    mime: 'image/png',
    width: 44,
    height: 46,
    description: 'Pose base individual de respaldo del protagonista.',
    nanoPrompt: `Side-view arcade hero "Ciudadano Digital" standing idle facing right, compact slightly chubby silhouette, cyan glowing visor helmet, blue-slate jumpsuit, small digital blaster. Exact proportions to fit 44x46 pixels. ${STYLE_TAIL}`,
    runtime: {
      role: 'fallback',
      textureKey: 'player',
      activeFile: 'player_sheet.png',
      activeAtlas: 'player_sheet',
      activeFrames: 'idle [0, 1, 3, 4] · shoot [15..18] · hurt [20..24] · turn [33..38]',
      note: 'Respaldo individual: solo se usa si falta player_sheet.png o el cuadro 38.'
    }
  },
  {
    file: 'player_walk_1.png',
    label: 'Ciudadano (Paso 1)',
    category: 'player',
    kind: 'single',
    mime: 'image/png',
    width: 44,
    height: 46,
    description: 'Primer cuadro individual de caminata (respaldo).',
    nanoPrompt: `Same side-view hero "Ciudadano Digital" facing right, mid-stride walking frame 1 (left foot forward), cyan visor helmet, digital blaster. Exact proportions for 44x46 pixels. ${STYLE_TAIL}`,
    runtime: {
      role: 'fallback',
      textureKey: 'player_walk_1',
      activeFile: 'player_sheet.png',
      activeAtlas: 'player_sheet',
      activeFrames: 'walk [6..12] · run [27..32]',
      note: 'Respaldo individual: solo se usa si falta player_sheet.png o el cuadro 38.'
    }
  },
  {
    file: 'player_walk_2.png',
    label: 'Ciudadano (Paso 2)',
    category: 'player',
    kind: 'single',
    mime: 'image/png',
    width: 44,
    height: 46,
    description: 'Segundo cuadro individual de caminata (respaldo).',
    nanoPrompt: `Same side-view hero "Ciudadano Digital" facing right, mid-stride walking frame 2 (right foot forward), cyan visor helmet, digital blaster. Exact proportions for 44x46 pixels. ${STYLE_TAIL}`,
    runtime: {
      role: 'fallback',
      textureKey: 'player_walk_2',
      activeFile: 'player_sheet.png',
      activeAtlas: 'player_sheet',
      activeFrames: 'walk [6..12] · run [27..32]',
      note: 'Respaldo individual: solo se usa si falta player_sheet.png o el cuadro 38.'
    }
  },
  {
    file: 'player_jump.png',
    label: 'Ciudadano (Salto)',
    category: 'player',
    kind: 'single',
    mime: 'image/png',
    width: 44,
    height: 46,
    description: 'Pose individual en el aire (respaldo).',
    nanoPrompt: `Same side-view hero "Ciudadano Digital" jumping upward facing right, tucked legs, cyan visor glowing, small blaster ready. Exact proportions for 44x46 pixels. ${STYLE_TAIL}`,
    runtime: {
      role: 'fallback',
      textureKey: 'player_jump',
      activeFile: 'player_actions.png',
      activeAtlas: 'player_actions',
      activeFrames: 'jump [1, 2] · apex [3] · fall [4, 5] · land [6, 0, 7]',
      note: 'Respaldo individual: si falta player_actions.png, PlayerAnims.ts recurre a player_sheet.png.'
    }
  },
  {
    file: 'player_dash.png',
    label: 'Ciudadano (Dash)',
    category: 'player',
    kind: 'single',
    mime: 'image/png',
    width: 44,
    height: 46,
    description: 'Pose individual de impulso rápido (respaldo).',
    nanoPrompt: `Same side-view hero "Ciudadano Digital" dashing forward horizontally to the right with energetic cyan motion streaks, cyan visor, blaster forward. Exact proportions for 44x46 pixels. ${STYLE_TAIL}`,
    runtime: {
      role: 'fallback',
      textureKey: 'player_dash',
      activeFile: 'player_actions.png',
      activeAtlas: 'player_actions',
      activeFrames: 'dash [8..11]',
      note: 'Respaldo individual: si falta player_actions.png, PlayerAnims.ts recurre a player_sheet.png [31].'
    }
  },
  {
    file: 'minion_inspector.png',
    label: 'Inspector Maltratador',
    category: 'minions',
    kind: 'single',
    mime: 'image/png',
    width: 42,
    height: 46,
    description: 'Esbirro burocrático básico (respaldo individual).',
    nanoPrompt: `Grumpy bureaucratic inspector enemy sprite facing left, grey suit, glasses, holding red clipboard and rubber stamp, comedic retro arcade villain. Exact proportions for 42x46 pixels. ${STYLE_TAIL}`,
    runtime: {
      role: 'fallback',
      textureKey: 'minion_inspector',
      activeFile: 'funcionarios.png',
      activeAtlas: 'funcionarios',
      activeFrames: 'minion_inspector0..3 (reposo: minion_inspector1)',
      note: 'Respaldo individual: solo se usa si falta el atlas funcionarios o minion_inspector3.'
    }
  },
  {
    file: 'minion_cajero.png',
    label: 'Cajero Impaciente',
    category: 'minions',
    kind: 'single',
    mime: 'image/png',
    width: 46,
    height: 46,
    description: 'Lanza ondas de "Vuelva mañana" (respaldo individual).',
    nanoPrompt: `Impatient bank teller bureaucratic enemy sprite facing left, vest and tie, angry eyebrows, slamming a giant stamp pad toward left. Exact proportions for 46x46 pixels. ${STYLE_TAIL}`,
    runtime: {
      role: 'fallback',
      textureKey: 'minion_cajero',
      activeFile: 'funcionarios.png',
      activeAtlas: 'funcionarios',
      activeFrames: 'minion_cajero0..3 (reposo: minion_cajero1)',
      note: 'Respaldo individual: solo se usa si falta el atlas funcionarios o minion_cajero3.'
    }
  },
  {
    file: 'minion_tramoyista.png',
    label: 'Tramoyista con Escudo',
    category: 'minions',
    kind: 'single',
    mime: 'image/png',
    width: 52,
    height: 46,
    description: 'Bloquea ataques frontales (respaldo individual).',
    nanoPrompt: `Armored office clerk enemy sprite facing left holding a heavy metallic bureaucratic folder shield in front, intimidating silhouette. Exact proportions for 52x46 pixels. ${STYLE_TAIL}`,
    runtime: {
      role: 'fallback',
      textureKey: 'minion_tramoyista',
      activeFile: 'funcionarios.png',
      activeAtlas: 'funcionarios',
      activeFrames: 'minion_tramoyista0..3 (reposo: minion_tramoyista1)',
      note: 'Respaldo individual: solo se usa si falta el atlas funcionarios o minion_tramoyista3.'
    }
  },
  {
    file: 'boss_taxes.png',
    label: 'Jefe 1 · Impuestos (Respaldo)',
    category: 'bosses',
    kind: 'single',
    mime: 'image/png',
    width: 104,
    height: 104,
    description: 'Sprite respaldo del Monstruo de Impuestos.',
    nanoPrompt: `Imposing 16-bit boss monster made of stacked tax folders, red glowing eyes, horned filing-cabinet crown, flying invoice papers around, amber and crimson accents. Fits 104x104 pixels. ${STYLE_TAIL}`,
    runtime: {
      role: 'fallback',
      textureKey: 'boss_taxes',
      activeFile: 'gargola.webp',
      activeAtlas: 'gargola',
      activeFrames: '0..29 (240×208 · vuelo 24..25 · ataque 26..28 · daño 29)',
      note: 'Excepción Gárgola: Nivel 1 prioriza gargola.webp sobre el atlas jefes y este PNG.'
    }
  },
  {
    file: 'boss_registry.png',
    label: 'Jefe 2 · Sello (Respaldo)',
    category: 'bosses',
    kind: 'single',
    mime: 'image/png',
    width: 96,
    height: 108,
    description: 'Armadura/sello del Nivel 2 (respaldo individual).',
    nanoPrompt: `Giant ornate purple-and-gold bureaucratic rubber stamp boss with glowing eyes, cracked armor hinting at purple ink tentacles inside, dramatic 16-bit pixel art. Fits 96x108 pixels. ${STYLE_TAIL}`,
    runtime: {
      role: 'fallback',
      textureKey: 'boss_registry',
      activeFile: 'incoming/boss_nivel_2.png',
      activeAtlas: 'boss_nivel_2',
      activeFrames: '0..29 (184×164 reempaquetados desde boss_nivel_2_src)',
      note: 'Excepción Sello: Nivel 2 reempaqueta incoming/boss_nivel_2.png y omite jefes y este PNG.'
    }
  },
  {
    file: 'player_sheet.png',
    label: 'Hoja animada · Ciudadano',
    category: 'sheets',
    kind: 'sheet',
    mime: 'image/png',
    width: 2184,
    height: 52,
    description: '39 cuadros de 56×52 (idle, walk, shoot, hurt, run, turn).',
    nanoPrompt: `Improve pixel shading, contrast, and visor glow of this exact 39-frame 56x52 horizontal sprite sheet while keeping EVERY character position, frame boundary, and alignment strictly identical.`,
    runtime: {
      role: 'active',
      textureKey: 'player_sheet',
      activeFile: 'player_sheet.png',
      activeAtlas: 'player_sheet',
      activeFrames: 'idle [0,1,3,4] · walk [6..12] · shoot [15..18] · hurt [20..24] · run [27..32] · turn [33..38]',
      note: 'También se usa como conductor en Nivel 5 (cuadros 0–3, 20–23, 28 y 31).'
    }
  },
  {
    file: 'player_actions.png',
    label: 'Hoja de acciones · Ciudadano',
    category: 'sheets',
    kind: 'sheet',
    mime: 'image/png',
    width: 672,
    height: 52,
    description: '12 cuadros de 56×52 (salto, ápice, caída, aterrizaje y dash).',
    nanoPrompt: `Improve pixel shading, contrast, and visor glow of this exact 12-frame 56x52 horizontal action sprite sheet (jump, fall, land, dash) while keeping every frame boundary and foot anchor identical.`,
    runtime: {
      role: 'active',
      textureKey: 'player_actions',
      activeFile: 'player_actions.png',
      activeAtlas: 'player_actions',
      activeFrames: 'jump [1, 2] · apex [3] · fall [4, 5] · land [6, 0, 7] · dash [8..11]',
      note: 'Si falta esta hoja o el cuadro 11, PlayerAnims.ts recurre a cuadros de player_sheet.png.'
    }
  },
  {
    file: 'funcionarios.png',
    label: 'Atlas · Funcionarios',
    category: 'sheets',
    kind: 'atlas',
    mime: 'image/png',
    width: 416,
    height: 432,
    description: 'Hoja empaquetada de los 4 esbirros (4 cuadros c/u).',
    nanoPrompt: `Enhance pixel art shading and outlines on this packed sprite atlas without moving, scaling, or cropping any frame.`,
    runtime: {
      role: 'active',
      textureKey: 'funcionarios',
      activeFile: 'funcionarios.png',
      activeAtlas: 'funcionarios',
      activeFrames: 'minion_inspector0..3 · minion_cajero0..3 · minion_archivador0..3 · minion_tramoyista0..3',
      note: 'Emparejado con funcionarios.json. Reposo en el cuadro 1 de cada fila.'
    }
  },
  {
    file: 'jefes.png',
    label: 'Atlas · Jefes',
    category: 'sheets',
    kind: 'atlas',
    mime: 'image/png',
    width: 416,
    height: 432,
    description: 'Hoja empaquetada de los 4 jefes (4 cuadros c/u).',
    nanoPrompt: `Enhance pixel art contrast and outlines on this packed boss sprite atlas without shifting any frame.`,
    runtime: {
      role: 'active',
      textureKey: 'jefes',
      activeFile: 'jefes.png',
      activeAtlas: 'jefes',
      activeFrames: 'Activos: boss_traffic_radar0..3 (N3) · boss_customs_holder0..3 (N4). Omitidos: boss_taxes* y boss_registry*',
      note: 'Emparejado con jefes.json. Gárgola (N1) usa gargola.webp y Sello (N2) usa incoming/boss_nivel_2.png.'
    }
  },
  {
    file: 'gargola.webp',
    label: 'Hoja · Funcionario Gárgola',
    category: 'sheets',
    kind: 'sheet',
    mime: 'image/webp',
    width: 1440,
    height: 1040,
    description: '30 cuadros de 240×208 para el Jefe 1.',
    nanoPrompt: `Enhance crispness and shading of this 30-frame 240x208 gargoyle boss spritesheet while preserving every cell position exactly.`,
    runtime: {
      role: 'active',
      textureKey: 'gargola',
      activeFile: 'gargola.webp',
      activeAtlas: 'gargola',
      activeFrames: '0..2 estante · 3..5 descenso · 6..9 aterrizaje · 10..17 rugido · 18..23 guardia · 24..29 combate',
      note: 'Excepción Gárgola: Nivel 1 prioriza esta hoja sobre el atlas jefes y boss_taxes.png.'
    }
  },
  {
    file: 'incoming/boss_nivel_2.png',
    label: 'Hoja · Sello (Nivel 2)',
    category: 'sheets',
    kind: 'sheet',
    mime: 'image/png',
    width: 1104,
    height: 820,
    description: 'Hoja fuente 6×5 reempaquetada por Phaser a 30 cuadros de 184×164.',
    nanoPrompt: `Enhance pixel art contrast and outlines of this 6x5 boss spritesheet while keeping every pose silhouette inside its cell.`,
    readOnly: true,
    runtime: {
      role: 'active',
      textureKey: 'boss_nivel_2_src → boss_nivel_2',
      activeFile: 'incoming/boss_nivel_2.png',
      activeAtlas: 'boss_nivel_2',
      activeFrames: '0..2 sano · 6..8 grietas · 12 quiebre · 13..15 / 16 / 20..22 / 28 pulpo',
      note: 'Excepción Sello: BootScene carga boss_nivel_2_src y packRegistrySealSheet genera el atlas en memoria boss_nivel_2 (omite jefes y boss_registry.png).'
    }
  },
  {
    file: 'boss_shelf.webp',
    label: 'Estante del Funcionario Gárgola',
    category: 'bosses',
    kind: 'single',
    mime: 'image/webp',
    width: 180,
    height: 140,
    description: 'Estante superior de la arena de Impuestos.',
    nanoPrompt: `Weathered gothic wooden office archive shelf packed with crooked dusty tax folders, warm amber rim lighting, 16-bit pixel art prop. ${STYLE_TAIL}`,
    runtime: {
      role: 'prop',
      textureKey: 'boss_shelf',
      activeFile: 'boss_shelf.webp',
      activeFrames: 'Imagen fija (180×140)',
      note: 'Prop de escenario de la arena de Impuestos (no es un personaje).'
    }
  }
];

export const SPRITE_BY_FILE = new Map(SPRITE_CATALOG.map((entry) => [entry.file, entry]));

export const CATEGORY_LABELS: Record<SpriteCategory, string> = {
  player: 'Ciudadano',
  minions: 'Funcionarios',
  bosses: 'Jefes',
  sheets: 'Hojas / Atlas'
};

export const ROLE_LABELS: Record<SpriteRole, string> = {
  active: 'ACTIVO',
  fallback: 'RESPALDO',
  prop: 'ESCENARIO'
};
