import Phaser from 'phaser';
import { draftLevel, type Draft } from './draft';
import { createEditorBootScene, type SpriteOverrides } from './spriteOverrides';
import { LevelScene } from '../src/scenes/LevelScene';

// BootScene abre MenuScene. En el editor ese destino construye el mundo sin HUD ni controles.
class EditorWorld extends LevelScene {
  private rendered?: Draft;

  constructor(private readDraft: () => Draft) { super('MenuScene'); }

  override create() {
    this.rendered = this.readDraft();
    const level = draftLevel(this.rendered);
    // Cada cámara muestra una pantalla del juego con sus propias capas de paralaje.
    const { worldWidth, worldHeight } = level;
    const width = 960;
    this.cameras.main.setSize(Math.min(width, worldWidth), worldHeight);
    this.buildWorld(level);
    this.physics.pause();
    for (let x = width; x < worldWidth; x += width) {
      this.cameras.add(x, 0, Math.min(width, worldWidth - x), worldHeight).setScroll(x, 0);
    }
    this.game.events.once(Phaser.Core.Events.POST_RENDER, () => {
      this.game.canvas.dataset.level = level.id;
      if (this.readDraft() === this.rendered) this.game.pause();
    });
  }

  override update() {
    // Phaser libera cuerpos, eventos y efectos del borrador anterior en SHUTDOWN.
    if (this.readDraft() !== this.rendered) this.scene.restart();
  }
}

export function createEditorPreviewGame(
  parent: HTMLElement,
  readDraft: () => Draft,
  spriteVersion = 0,
  spriteOverrides?: SpriteOverrides
) {
  const { worldWidth, worldHeight } = draftLevel(readDraft());
  const EditorBootScene = createEditorBootScene(spriteVersion, spriteOverrides);
  return new Phaser.Game({
    preserveDrawingBuffer: true,
    type: Phaser.AUTO, parent, width: worldWidth, height: worldHeight,
    audio: { noAudio: true }, input: { keyboard: false, mouse: false, touch: false },
    physics: { default: 'arcade' },
    scene: [EditorBootScene, new EditorWorld(readDraft)],
    scale: { mode: Phaser.Scale.NONE }
  });
}
