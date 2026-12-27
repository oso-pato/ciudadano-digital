import Phaser from 'phaser';
import { packRegistrySealSheet } from '../assets/RegistrySealSheet';
import { generateProceduralTextures } from '../assets/TextureFactory';
import { GARGOYLE_CELL_H, GARGOYLE_CELL_W } from '../data/levelDefs/gargoyle';
import {
  ACTIONS_KEY,
  PLAYER_FRAME_H,
  PLAYER_FRAME_W,
  PLAYER_SHEET_KEY,
  PLAYER_SHEET_PATH,
  registerPlayerAnimations
} from '../entities/PlayerAnims';

const GENERATED_SPRITES: Array<{ key: string; path: string }> = [
  { key: 'player', path: 'assets/sprites/player.png' },
  { key: 'player_walk_1', path: 'assets/sprites/player_walk_1.png' },
  { key: 'player_walk_2', path: 'assets/sprites/player_walk_2.png' },
  { key: 'player_jump', path: 'assets/sprites/player_jump.png' },
  { key: 'player_dash', path: 'assets/sprites/player_dash.png' },
  { key: 'boss_taxes', path: 'assets/sprites/boss_taxes.png' },
  { key: 'boss_registry', path: 'assets/sprites/boss_registry.png' },
  { key: 'minion_inspector', path: 'assets/sprites/minion_inspector.png' },
  { key: 'minion_cajero', path: 'assets/sprites/minion_cajero.png' },
  { key: 'minion_tramoyista', path: 'assets/sprites/minion_tramoyista.png' }
];

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  public preload(): void {
    this.load.spritesheet('gargola', 'assets/sprites/gargola.webp', {
      frameWidth: GARGOYLE_CELL_W,
      frameHeight: GARGOYLE_CELL_H
    });
    this.load.image('boss_shelf', 'assets/sprites/boss_shelf.webp');
    for (const name of ['funcionarios', 'jefes']) {
      this.load.atlas(name, 'assets/sprites/' + name + '.png', 'assets/sprites/' + name + '.json');
    }
    this.load.spritesheet(ACTIONS_KEY, 'assets/sprites/player_actions.png', {
      frameWidth: PLAYER_FRAME_W, frameHeight: PLAYER_FRAME_H
    });
    this.load.spritesheet(PLAYER_SHEET_KEY, PLAYER_SHEET_PATH, {
      frameWidth: PLAYER_FRAME_W,
      frameHeight: PLAYER_FRAME_H
    });
    for (const sprite of GENERATED_SPRITES) {
      this.load.image(sprite.key, sprite.path);
    }
    this.load.image('boss_nivel_2_src', 'assets/sprites/incoming/boss_nivel_2.png');
  }

  public create(): void {
    for (const name of ['funcionarios', 'jefes']) {
      if (this.textures.exists(name)) this.textures.get(name).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    if (this.textures.exists(ACTIONS_KEY)) {
      this.textures.get(ACTIONS_KEY).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    if (this.textures.exists(PLAYER_SHEET_KEY)) {
      this.textures.get(PLAYER_SHEET_KEY).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    for (const sprite of GENERATED_SPRITES) {
      if (this.textures.exists(sprite.key)) {
        this.textures.get(sprite.key).setFilter(Phaser.Textures.FilterMode.NEAREST);
      }
    }
    packRegistrySealSheet(this);
    // Genera proceduralmente solo las texturas no cargadas desde public/assets/sprites (fallback seguro)
    generateProceduralTextures(this);
    registerPlayerAnimations(this);
    this.scene.start('MenuScene');
  }
}
