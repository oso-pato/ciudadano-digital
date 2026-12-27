import Phaser from 'phaser';
import { SoundFX } from '../../audio/SoundFX';
import { spawnBurst, spawnFloatingText, spawnShockwaveRing } from '../../effects/GameJuice';

interface ActiveInkPuddle {
  sprite: Phaser.Physics.Arcade.Image;
  remainingMs: number;
}

/**
 * Manages the Registry Seal Boss ground telegraph (pulsing red warning zone + countdown bar)
 * and persistent ink puddles left on impact.
 */
export class SealSlamFX {
  private readonly scene: Phaser.Scene;
  private readonly floorSurfaceY: number;
  private readonly puddleWidth: number;
  private readonly puddleDurationMs: number;

  private readonly telegraphBeam: Phaser.GameObjects.Rectangle;
  private readonly telegraphZone: Phaser.GameObjects.Rectangle;
  private readonly telegraphFill: Phaser.GameObjects.Rectangle;
  private readonly telegraphLabel: Phaser.GameObjects.Text;
  private readonly inkPuddles: Phaser.Physics.Arcade.Group;
  private activePuddles: ActiveInkPuddle[] = [];
  private destroyed = false;

  constructor(
    scene: Phaser.Scene,
    originX: number,
    floorSurfaceY: number,
    puddleWidth: number,
    puddleDurationMs: number
  ) {
    this.scene = scene;
    this.floorSurfaceY = floorSurfaceY;
    this.puddleWidth = puddleWidth;
    this.puddleDurationMs = puddleDurationMs;

    this.telegraphBeam = scene.add
      .rectangle(originX, 330, 56, 320, 0xf85149, 0.14)
      .setDepth(13)
      .setVisible(false);
    this.telegraphZone = scene.add
      .rectangle(originX, floorSurfaceY - 8, puddleWidth, 16, 0xf85149, 0.35)
      .setStrokeStyle(2, 0xff7b72, 0.95)
      .setDepth(14)
      .setVisible(false);
    this.telegraphFill = scene.add
      .rectangle(originX, floorSurfaceY - 8, 4, 12, 0xff7b72, 0.55)
      .setDepth(15)
      .setVisible(false);
    this.telegraphLabel = scene.add
      .text(originX, floorSurfaceY - 28, '⚠ SELLO', {
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ff7b72',
        stroke: '#0d1117',
        strokeThickness: 3
      })
      .setOrigin(0.5)
      .setDepth(16)
      .setVisible(false);

    this.inkPuddles = scene.physics.add.group({ allowGravity: false, immovable: true });
  }

  public getInkPuddlesGroup(): Phaser.Physics.Arcade.Group {
    return this.inkPuddles;
  }

  public getActiveInkPuddleCount(): number {
    return this.activePuddles.length;
  }

  public showTelegraph(targetX: number): void {
    this.telegraphBeam.setPosition(targetX, 330);
    this.telegraphZone.setPosition(targetX, this.floorSurfaceY - 8);
    this.telegraphFill.setPosition(targetX, this.floorSurfaceY - 8).setDisplaySize(4, 12);
    this.telegraphLabel.setPosition(targetX, this.floorSurfaceY - 28);
    this.setTelegraphVisible(true);
    SoundFX.getInstance().playSealTelegraph();
  }

  public updateTelegraph(progress: number): number {
    const pulse = 0.5 + 0.5 * Math.sin(this.scene.time.now * (0.022 + progress * 0.016));
    this.telegraphZone.setFillStyle(0xf85149, 0.25 + 0.45 * pulse);
    this.telegraphZone.setStrokeStyle(2, 0xff7b72, 0.65 + 0.35 * pulse);
    this.telegraphFill.setDisplaySize(Math.max(4, this.puddleWidth * progress), 12);
    this.telegraphFill.setAlpha(0.35 + 0.45 * progress);
    this.telegraphBeam.setAlpha(0.08 + 0.14 * pulse);
    this.telegraphLabel.setAlpha(0.65 + 0.35 * pulse);
    return pulse;
  }

  public hideTelegraph(): void {
    this.setTelegraphVisible(false);
  }

  public triggerImpact(impactX: number, labelY: number): void {
    const impactY = this.floorSurfaceY - 4;
    SoundFX.getInstance().playSealSlam();
    this.scene.cameras.main.shake(150, 0.011);
    spawnBurst(this.scene, impactX, impactY, 0xa371f7, 12, 150, 5);
    spawnBurst(this.scene, impactX, impactY, 0xf85149, 8, 120, 4);
    spawnShockwaveRing(this.scene, impactX, impactY, 0xf85149, 48);
    spawnFloatingText(this.scene, impactX, labelY, '¡DENEGADO!', '#ff7b72', '13px');
    this.spawnInkPuddle(impactX);
  }

  public updatePuddles(deltaMs: number): void {
    const remaining: ActiveInkPuddle[] = [];
    for (const p of this.activePuddles) {
      if (!p.sprite.active) continue;
      p.remainingMs -= deltaMs;
      if (p.remainingMs <= 0) {
        p.sprite.destroy();
        continue;
      }
      const fadeAlpha =
        p.remainingMs < 450
          ? (p.remainingMs / 450) * 0.9
          : 0.88 + 0.08 * Math.sin(this.scene.time.now * 0.012);
      p.sprite.setAlpha(fadeAlpha);
      remaining.push(p);
    }
    this.activePuddles = remaining;
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.telegraphBeam.destroy();
    this.telegraphZone.destroy();
    this.telegraphFill.destroy();
    this.telegraphLabel.destroy();
    for (const p of this.activePuddles) {
      if (p.sprite.active) p.sprite.destroy();
    }
    this.activePuddles = [];
  }

  private spawnInkPuddle(x: number): void {
    const puddle = this.inkPuddles.create(
      x,
      this.floorSurfaceY - 6,
      'boss_ink_puddle'
    ) as Phaser.Physics.Arcade.Image | undefined;
    if (!puddle) return;

    puddle.setDisplaySize(this.puddleWidth, 16).setDepth(12).setAlpha(0.95);
    const body = puddle.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);
    // El sprite mide 96×18; el charco visible no llega al borde transparente.
    body.setSize(78, 12);
    body.setOffset(9, 4);
    this.activePuddles.push({ sprite: puddle, remainingMs: this.puddleDurationMs });
  }

  private setTelegraphVisible(visible: boolean): void {
    this.telegraphBeam.setVisible(visible);
    this.telegraphZone.setVisible(visible);
    this.telegraphFill.setVisible(visible);
    this.telegraphLabel.setVisible(visible);
  }
}
