export type SpriteCategory = 'player' | 'minions' | 'bosses' | 'sheets';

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
    description: 'Pose base del protagonista.',
    nanoPrompt: `Side-view arcade hero "Ciudadano Digital" standing idle facing right, compact slightly chubby silhouette, cyan glowing visor helmet, blue-slate jumpsuit, small digital blaster. Exact proportions to fit 44x46 pixels. ${STYLE_TAIL}`
  },
  {
    file: 'player_walk_1.png',
    label: 'Ciudadano (Paso 1)',
    category: 'player',
    kind: 'single',
    mime: 'image/png',
    width: 44,
    height: 46,
    description: 'Primer cuadro de caminata.',
    nanoPrompt: `Same side-view hero "Ciudadano Digital" facing right, mid-stride walking frame 1 (left foot forward), cyan visor helmet, digital blaster. Exact proportions for 44x46 pixels. ${STYLE_TAIL}`
  },
  {
    file: 'player_walk_2.png',
    label: 'Ciudadano (Paso 2)',
    category: 'player',
    kind: 'single',
    mime: 'image/png',
    width: 44,
    height: 46,
    description: 'Segundo cuadro de caminata.',
    nanoPrompt: `Same side-view hero "Ciudadano Digital" facing right, mid-stride walking frame 2 (right foot forward), cyan visor helmet, digital blaster. Exact proportions for 44x46 pixels. ${STYLE_TAIL}`
  },
  {
    file: 'player_jump.png',
    label: 'Ciudadano (Salto)',
    category: 'player',
    kind: 'single',
    mime: 'image/png',
    width: 44,
    height: 46,
    description: 'Pose en el aire.',
    nanoPrompt: `Same side-view hero "Ciudadano Digital" jumping upward facing right, tucked legs, cyan visor glowing, small blaster ready. Exact proportions for 44x46 pixels. ${STYLE_TAIL}`
  },
  {
    file: 'player_dash.png',
    label: 'Ciudadano (Dash)',
    category: 'player',
    kind: 'single',
    mime: 'image/png',
    width: 44,
    height: 46,
    description: 'Pose de impulso rápido.',
    nanoPrompt: `Same side-view hero "Ciudadano Digital" dashing forward horizontally to the right with energetic cyan motion streaks, cyan visor, blaster forward. Exact proportions for 44x46 pixels. ${STYLE_TAIL}`
  },
  {
    file: 'minion_inspector.png',
    label: 'Inspector Maltratador',
    category: 'minions',
    kind: 'single',
    mime: 'image/png',
    width: 42,
    height: 46,
    description: 'Esbirro burocrático básico.',
    nanoPrompt: `Grumpy bureaucratic inspector enemy sprite facing left, grey suit, glasses, holding red clipboard and rubber stamp, comedic retro arcade villain. Exact proportions for 42x46 pixels. ${STYLE_TAIL}`
  },
  {
    file: 'minion_cajero.png',
    label: 'Cajero Impaciente',
    category: 'minions',
    kind: 'single',
    mime: 'image/png',
    width: 46,
    height: 46,
    description: 'Lanza ondas de "Vuelva mañana".',
    nanoPrompt: `Impatient bank teller bureaucratic enemy sprite facing left, vest and tie, angry eyebrows, slamming a giant stamp pad toward left. Exact proportions for 46x46 pixels. ${STYLE_TAIL}`
  },
  {
    file: 'minion_tramoyista.png',
    label: 'Tramoyista con Escudo',
    category: 'minions',
    kind: 'single',
    mime: 'image/png',
    width: 52,
    height: 46,
    description: 'Bloquea ataques frontales.',
    nanoPrompt: `Armored office clerk enemy sprite facing left holding a heavy metallic bureaucratic folder shield in front, intimidating silhouette. Exact proportions for 52x46 pixels. ${STYLE_TAIL}`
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
    nanoPrompt: `Imposing 16-bit boss monster made of stacked tax folders, red glowing eyes, horned filing-cabinet crown, flying invoice papers around, amber and crimson accents. Fits 104x104 pixels. ${STYLE_TAIL}`
  },
  {
    file: 'boss_registry.png',
    label: 'Jefe 2 · Sello de Derechos Reales',
    category: 'bosses',
    kind: 'single',
    mime: 'image/png',
    width: 96,
    height: 108,
    description: 'Armadura/sello del Nivel 2 (respaldo individual).',
    nanoPrompt: `Giant ornate purple-and-gold bureaucratic rubber stamp boss with glowing eyes, cracked armor hinting at purple ink tentacles inside, dramatic 16-bit pixel art. Fits 96x108 pixels. ${STYLE_TAIL}`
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
    nanoPrompt: `Improve pixel shading, contrast, and visor glow of this exact 39-frame 56x52 horizontal sprite sheet while keeping EVERY character position, frame boundary, and alignment strictly identical.`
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
    nanoPrompt: `Improve pixel shading, contrast, and visor glow of this exact 12-frame 56x52 horizontal action sprite sheet (jump, fall, land, dash) while keeping every frame boundary and foot anchor identical.`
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
    nanoPrompt: `Enhance pixel art shading and outlines on this packed sprite atlas without moving, scaling, or cropping any frame.`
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
    nanoPrompt: `Enhance pixel art contrast and outlines on this packed boss sprite atlas without shifting any frame.`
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
    nanoPrompt: `Enhance crispness and shading of this 30-frame 240x208 gargoyle boss spritesheet while preserving every cell position exactly.`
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
    nanoPrompt: `Weathered gothic wooden office archive shelf packed with crooked dusty tax folders, warm amber rim lighting, 16-bit pixel art prop. ${STYLE_TAIL}`
  }
];

export const SPRITE_BY_FILE = new Map(SPRITE_CATALOG.map((entry) => [entry.file, entry]));

export const CATEGORY_LABELS: Record<SpriteCategory, string> = {
  player: 'Ciudadano',
  minions: 'Funcionarios',
  bosses: 'Jefes',
  sheets: 'Hojas / Atlas'
};
