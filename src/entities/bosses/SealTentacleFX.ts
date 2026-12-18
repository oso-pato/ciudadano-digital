import Phaser from 'phaser';

/** Owns the Registry Seal tentacle sprites and keeps its curved chain aligned. */
export class SealTentacleFX {
  public readonly head: Phaser.Physics.Arcade.Image;
  private readonly segments: Phaser.GameObjects.Image[] = [];

  constructor(scene: Phaser.Scene, x: number, y: number) {
    for (let i = 0; i < 8; i += 1) {
      this.segments.push(
        scene.add.image(x, y, 'tentacle_segment').setDepth(17).setVisible(false)
      );
    }

    this.head = scene.physics.add
      .image(x, y, 'tentacle_seal')
      .setDepth(21)
      .setVisible(false);
    const body = this.head.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.enable = false;
  }

  public show(x: number, y: number, originX: number, originY: number): void {
    this.head.setPosition(x, y).setVisible(true);
    this.segments.forEach((segment) => segment.setVisible(true));
    this.sync(originX, originY);
  }

  public hide(): void {
    this.head.setVisible(false);
    const body = this.head.body as Phaser.Physics.Arcade.Body;
    body.enable = false;
    body.setVelocity(0, 0);
    this.segments.forEach((segment) => segment.setVisible(false));
  }

  public sync(originX: number, originY: number): void {
    const startX = originX - 16;
    const startY = originY - 10;
    const endX = this.head.x;
    const endY = this.head.y - 12;
    const count = this.segments.length;
    for (let i = 0; i < count; i += 1) {
      const t = (i + 1) / (count + 1);
      const curveOffset = Math.sin(t * Math.PI) * -28;
      this.segments[i].setPosition(
        Phaser.Math.Linear(startX, endX, t),
        Phaser.Math.Linear(startY, endY, t) + curveOffset
      );
    }
  }

  public destroy(): void {
    if (this.head.active) this.head.destroy();
    this.segments.forEach((segment) => {
      if (segment.active) segment.destroy();
    });
  }
}
