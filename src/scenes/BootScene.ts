import Phaser from 'phaser';
import { generateProceduralTextures } from '../assets/TextureFactory';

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
    for (const sprite of GENERATED_SPRITES) {
      this.load.image(sprite.key, sprite.path);
    }
  }

  public create(): void {
    for (const sprite of GENERATED_SPRITES) {
      if (this.textures.exists(sprite.key)) {
        this.textures.get(sprite.key).setFilter(Phaser.Textures.FilterMode.NEAREST);
      }
    }
    // Genera proceduralmente solo las texturas no cargadas desde public/assets/sprites (fallback seguro)
    generateProceduralTextures(this);
    this.scene.start('MenuScene');
  }
}
