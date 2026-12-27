import Phaser from 'phaser';

/** Owns the Registry Seal tentacle sprites and keeps its curved chain aligned. */
export class SealTentacleFX {
  public readonly head: Phaser.Physics.Arcade.Image;
  private readonly segments: Phaser.GameObjects.Image[] = [];
  private readonly sweepZone: Phaser.GameObjects.Rectangle;
  private readonly sweepLabel: Phaser.GameObjects.Text;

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
    // Recorta el margen transparente de `tentacle_seal` (56×36).
    body.setSize(44, 20);
    body.setOffset(6, 12);

    this.sweepZone = scene.add
      .rectangle(x, y, 40, 14, 0xf85149, 0.28)
      .setStrokeStyle(2, 0xff7b72, 0.9)
      .setDepth(14)
      .setVisible(false);
    this.sweepLabel = scene.add
      .text(x, y - 22, '⚠ BARRIDO', {
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ff7b72',
        stroke: '#0d1117',
        strokeThickness: 3
      })
      .setOrigin(0.5)
      .setDepth(16)
      .setVisible(false);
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
    this.hideSweepTelegraph();
  }

  public showSweepTelegraph(fromX: number, toX: number, floorY: number): void {
    const left = Math.min(fromX, toX);
    const width = Math.max(36, Math.abs(toX - fromX));
    this.sweepZone.setPosition(left + width / 2, floorY).setDisplaySize(width, 14).setVisible(true);
    this.sweepLabel.setPosition(left + width / 2, floorY - 22).setVisible(true);
  }

  public updateSweepTelegraph(progress: number, now: number): void {
    const pulse = 0.5 + 0.5 * Math.sin(now * (0.02 + progress * 0.02));
    this.sweepZone.setFillStyle(0xf85149, 0.18 + 0.4 * pulse);
    this.sweepZone.setStrokeStyle(2, 0xff7b72, 0.55 + 0.4 * pulse);
    this.sweepLabel.setAlpha(0.6 + 0.4 * pulse);
  }

  public hideSweepTelegraph(): void {
    this.sweepZone.setVisible(false);
    this.sweepLabel.setVisible(false);
  }

  public retractToward(x: number, y: number, deltaMs: number): void {
    const blend = 1 - Math.pow(0.8, Math.max(0, deltaMs) / (1000 / 60));
    this.head.x = Phaser.Math.Linear(this.head.x, x, blend);
    this.head.y = Phaser.Math.Linear(this.head.y, y, blend);
  }

  public sync(originX: number, originY: number): void {
    const startX = originX - 16;
    const startY = originY - 10;
    const endX = this.head.x;
    const endY = this.head.y - 12;
    const count = this.segments.length;
    const points: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < count; i += 1) {
      const t = (i + 1) / (count + 1);
      const curveOffset = Math.sin(t * Math.PI) * -28;
      points.push({
        x: Phaser.Math.Linear(startX, endX, t),
        y: Phaser.Math.Linear(startY, endY, t) + curveOffset
      });
    }
    for (let i = 0; i < count; i += 1) {
      const prev = i === 0 ? { x: startX, y: startY } : points[i - 1];
      const next = i === count - 1 ? { x: endX, y: endY } : points[i + 1];
      const t = (i + 1) / (count + 1);
      this.segments[i]
        .setPosition(points[i].x, points[i].y)
        .setRotation(Math.atan2(next.y - prev.y, next.x - prev.x))
        .setScale(1.16 - t * 0.4);
    }
  }

  public destroy(): void {
    if (this.head.active) this.head.destroy();
    this.segments.forEach((segment) => {
      if (segment.active) segment.destroy();
    });
    if (this.sweepZone.active) this.sweepZone.destroy();
    if (this.sweepLabel.active) this.sweepLabel.destroy();
  }
}
