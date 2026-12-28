import Phaser from 'phaser';

export const ACTIONS_KEY = 'player_actions';
export const PLAYER_SHEET_KEY = 'player_sheet';
export const PLAYER_SHEET_PATH = 'assets/sprites/player_sheet.png';
export const PLAYER_FRAME_W = 56;
export const PLAYER_FRAME_H = 52;
export const PLAYER_ANCHOR_X = 26;

export interface PlayerKeys {
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
  up: Phaser.Input.Keyboard.Key;
  jumpSpace: Phaser.Input.Keyboard.Key;
  dashShift: Phaser.Input.Keyboard.Key;
  dashAlt: Phaser.Input.Keyboard.Key;
  shootPrimary: Phaser.Input.Keyboard.Key;
  shootAlt: Phaser.Input.Keyboard.Key;
}

export function createPlayerKeys(kb: Phaser.Input.Keyboard.KeyboardPlugin): PlayerKeys {
  return {
    left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
    right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    up: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
    jumpSpace: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
    dashShift: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
    dashAlt: kb.addKey(Phaser.Input.Keyboard.KeyCodes.K),
    shootPrimary: kb.addKey(Phaser.Input.Keyboard.KeyCodes.J),
    shootAlt: kb.addKey(Phaser.Input.Keyboard.KeyCodes.F)
  };
}

export interface PlayerAnimState {
  onFloor: boolean;
  moving: boolean;
  slowed: boolean;
  dashing: boolean;
  velocityY: number;
  landingMs: number;
  hurtAnimTimerMs: number;
  shootAnimTimerMs: number;
  walkAnimTimerMs: number;
}

interface AnimDef {
  key: string;
  frames: number[] | { start: number; end: number };
  frameRate: number;
  repeat: number;
  sheet?: string;
}

const PLAYER_ANIM_DEFS: AnimDef[] = [
  // Ciclos curados sin frames duplicados en el cierre del loop ni poses atípicas
  { key: 'player_idle', frames: [0, 1, 3, 4], frameRate: 5, repeat: -1 },
  { key: 'player_walk', frames: [6, 7, 8, 9, 10, 11, 12], frameRate: 10, repeat: -1 },
  { key: 'player_shoot', frames: [15, 16, 17, 18], frameRate: 16, repeat: 0 },
  { key: 'player_hurt', frames: { start: 20, end: 24 }, frameRate: 13, repeat: 0 },
  { key: 'player_run', frames: [27, 28, 29, 30, 31, 32], frameRate: 16, repeat: -1 },

  { key: 'player_turn', frames: { start: 33, end: 38 }, frameRate: 14, repeat: 0 }
];

const ACTIONS: AnimDef[] = [
  { key: 'player_dash', frames: [8, 9, 10, 11], frameRate: 24, repeat: 0 },
  { key: 'player_jump', frames: [1, 2], frameRate: 12, repeat: 0 },
  { key: 'player_apex', frames: [3], frameRate: 1, repeat: 0 },
  { key: 'player_fall', frames: [4, 5], frameRate: 9, repeat: 0 },
  { key: 'player_land', frames: [6, 0, 7], frameRate: 24, repeat: 0 }
];

export function hasPlayerSpritesheet(scene: Phaser.Scene): boolean {
  return scene.textures.exists(PLAYER_SHEET_KEY) && scene.textures.get(PLAYER_SHEET_KEY).has('38');
}

export function registerPlayerAnimations(scene: Phaser.Scene): boolean {
  if (!hasPlayerSpritesheet(scene)) return false;

  const actions = scene.textures.exists(ACTIONS_KEY) && scene.textures.get(ACTIONS_KEY).has('11')
    ? ACTIONS.map(def => ({ ...def, sheet: ACTIONS_KEY }))
    : ACTIONS.map((def, i) => ({ ...def, frames: [[31], [28], [29], [31], [0]][i] }));
  for (const def of [...PLAYER_ANIM_DEFS, ...actions]) {
    if (scene.anims.exists(def.key)) continue;
    const frames = Array.isArray(def.frames)
      ? scene.anims.generateFrameNumbers(def.sheet ?? PLAYER_SHEET_KEY, { frames: def.frames })
      : scene.anims.generateFrameNumbers(PLAYER_SHEET_KEY, def.frames);
    scene.anims.create({
      key: def.key,
      frames,
      frameRate: def.frameRate,
      repeat: def.repeat
    });
  }
  return true;
}

export function syncPlayerAnimation(
  player: Phaser.Physics.Arcade.Sprite,
  state: PlayerAnimState
): void {
  const customKey = player.getData('presentationKey');
  if (typeof customKey === 'string' && customKey && player.scene.textures.exists(customKey)) {
    if (player.anims.isPlaying) player.anims.stop();
    if (player.texture.key !== customKey) player.setTexture(customKey);
    const frame = player.getData('presentationFrame');
    if (typeof frame === 'number' && player.texture.has(String(frame))) player.setFrame(frame);
    return;
  }

  if (hasPlayerSpritesheet(player.scene)) {
    let targetKey = 'player_idle';
    if (state.dashing) targetKey = 'player_dash';
    else if (state.hurtAnimTimerMs > 0) targetKey = 'player_hurt';
    else if (!state.onFloor || state.velocityY < 0) {
      targetKey = Math.abs(state.velocityY) < 112 ? 'player_apex' :
        state.velocityY < 0 ? 'player_jump' : 'player_fall';
    } else if (state.landingMs > 0) targetKey = 'player_land';
    else if (!state.moving && state.shootAnimTimerMs > 0) targetKey = 'player_shoot';
    else if (state.moving && state.slowed) targetKey = 'player_walk';
    else if (state.moving) targetKey = 'player_run';

    if (player.anims.currentAnim?.key !== targetKey) {
      player.play(targetKey, true);
    }
    return;
  }

  // Fallback automático a texturas individuales/procedurales si falta player_sheet.png
  if (state.dashing) {
    player.setTexture('player_dash');
    return;
  }
  if (!state.onFloor) {
    player.setTexture('player_jump');
    return;
  }
  if (state.moving) {
    player.setTexture(Math.floor(state.walkAnimTimerMs / 110) % 2 === 0 ? 'player_walk_1' : 'player_walk_2');
    return;
  }
  player.setTexture('player');
}
