import Phaser from 'phaser';
import { generateProceduralTextures } from '../assets/TextureFactory';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  public create(): void {
    generateProceduralTextures(this);
    this.scene.start('MenuScene');
  }
}
