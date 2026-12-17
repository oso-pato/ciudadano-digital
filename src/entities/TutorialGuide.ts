import Phaser from 'phaser';

/**
 * Onboarding ligero del primer tramo: detecta el uso de SALTO (Space) y
 * DASH (K/Shift) para ocultar la guía automáticamente. Los eventos de teclado
 * se limpian en `destroy()` al reiniciar o salir del nivel.
 */
export class TutorialGuide {
  private jump = false;
  private dash = false;
  private readonly onJump: () => void;
  private readonly onDash: () => void;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly enabled: boolean
  ) {
    this.onJump = (): void => {
      if (this.enabled) this.jump = true;
    };
    this.onDash = (): void => {
      if (this.enabled) this.dash = true;
    };
    this.scene.input.keyboard?.on('keydown-SPACE', this.onJump);
    this.scene.input.keyboard?.on('keydown-K', this.onDash);
    this.scene.input.keyboard?.on('keydown-SHIFT', this.onDash);
  }

  public get jumpUsed(): boolean {
    return this.jump;
  }

  public get dashUsed(): boolean {
    return this.dash;
  }

  public get bothUsed(): boolean {
    return this.jump && this.dash;
  }

  public destroy(): void {
    this.scene.input.keyboard?.off('keydown-SPACE', this.onJump);
    this.scene.input.keyboard?.off('keydown-K', this.onDash);
    this.scene.input.keyboard?.off('keydown-SHIFT', this.onDash);
  }
}