import Phaser from 'phaser';

export interface SealMotionDebug {
  floatPx: number;
  squashMilli: number;
  squashPeakMilli: number;
  hitPulses: number;
  auraVisible: boolean;
}

/**
 * Respiración, flotación, squash del golpe y aura de Fase 2 del Sello.
 * La posición lógica vuelve al ancla con suavizado; no hay saltos de escala.
 */
export class SealBossMotion {
  private anchorX: number;
  private readonly anchorY: number;
  private readonly wax: Phaser.GameObjects.Image;
  private readonly glow: Phaser.GameObjects.Arc;
  private readonly leaves: Phaser.GameObjects.Arc[];
  private floatPx = 0;
  private kick = 0;
  private impulse = 0;
  private scaleX = 1;
  private scaleY = 1;
  private hitPulses = 0;
  private squashPeakMilli = 1000;
  private auraVisible = false;
  private destroyed = false;

  constructor(
    private readonly sprite: Phaser.Physics.Arcade.Sprite,
    private readonly baseScale = 1,
    private readonly showWax = true
  ) {
    this.anchorX = sprite.x;
    this.anchorY = sprite.y;
    const scene = sprite.scene;
    this.wax = scene.add.image(sprite.x, sprite.y, 'seal_wax_drip').setDepth(20).setVisible(false);
    this.glow = scene.add.circle(sprite.x, sprite.y, 46, 0xa855f7, 0.14).setDepth(16).setVisible(false);
    this.leaves = [0, 1, 2].map(() =>
      scene.add.circle(sprite.x, sprite.y, 5, 0xe9d5ff, 0.9).setDepth(18).setVisible(false)
    );
  }

  public noteHit(): void {
    this.hitPulses += 1;
    this.impulse = Math.max(this.impulse, 0.18);
    this.kick = -8;
  }

  public noteImpact(): void {
    this.impulse = Math.max(this.impulse, 0.24);
    this.kick = Math.min(this.kick, -4);
  }

  public noteHop(): void {
    this.kick = Math.min(this.kick, -11);
    this.impulse = Math.max(this.impulse, 0.12);
  }

  public update(deltaMs: number, state: string, phaseTwo: boolean): void {
    if (this.destroyed) return;
    if (phaseTwo) {
      this.anchorX = this.sprite.x;
    }
    const now = this.sprite.scene.time.now;
    const idle = state === 'idle' || state === 'retracting';
    const amp = phaseTwo ? 7 : 4.5;
    const targetFloat = idle ? Math.sin(now * (phaseTwo ? 0.0074 : 0.0042)) * amp : 0;
    const floatBlend = 1 - Math.exp(-deltaMs / 90);
    const prevFloat = this.floatPx;
    this.floatPx += (targetFloat - this.floatPx) * floatBlend;
    const prevKick = this.kick;
    this.kick += (0 - this.kick) * (1 - Math.exp(-deltaMs / 80));
    this.impulse += (0 - this.impulse) * (1 - Math.exp(-deltaMs / 70));

    const breath = 1 + Math.sin(now * 0.005) * (idle ? 0.03 : 0.012);
    const attack = state === 'slamming' || state === 'sweep_floor' ? 0.045 : 0;
    const ready = state === 'telegraph_slam' || state === 'telegraph_sweep' ? 0.03 : 0;
    const phase = phaseTwo ? 1.035 : 1;
    const targetSx = breath * (1 + this.impulse * 0.6) * phase;
    const targetSy = breath * (1 - this.impulse) * (1 + attack) * (1 - ready);
    const scaleBlend = 1 - Math.exp(-deltaMs / 55);
    this.scaleX += (targetSx - this.scaleX) * scaleBlend;
    this.scaleY += (targetSy - this.scaleY) * scaleBlend;
    this.sprite.setScale(this.scaleX * this.baseScale, this.scaleY * this.baseScale);
    if (phaseTwo) {
      const baseY = this.sprite.y - prevFloat - prevKick;
      this.sprite.setPosition(this.anchorX, baseY + this.floatPx + this.kick);
    } else {
      this.sprite.setPosition(this.anchorX, this.anchorY + this.floatPx + this.kick);
    }

    if (this.impulse > 0.04) {
      const milli = Math.round(this.scaleY * 1000);
      if (milli < this.squashPeakMilli) this.squashPeakMilli = milli;
    }

    this.placeWax(now);
    this.placeAura(now, phaseTwo);
  }

  public debug(): SealMotionDebug {
    return {
      floatPx: Math.round(this.floatPx * 10) / 10,
      squashMilli: Math.round(this.scaleY * 1000),
      squashPeakMilli: this.squashPeakMilli,
      hitPulses: this.hitPulses,
      auraVisible: this.auraVisible
    };
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    if (this.wax.active) this.wax.destroy();
    if (this.glow.active) this.glow.destroy();
    for (const leaf of this.leaves) {
      if (leaf.active) leaf.destroy();
    }
  }

  private placeWax(now: number): void {
    if (!this.wax.active) return;
    const visible = this.showWax && this.sprite.visible && this.sprite.alpha > 0;
    this.wax.setVisible(visible);
    this.wax.setPosition(this.sprite.x, this.sprite.y + this.sprite.displayHeight * 0.34);
    this.wax.setScale(1, 0.8 + this.impulse * 1.4);
    this.wax.setAlpha(0.72 + 0.28 * (0.5 + 0.5 * Math.sin(now * 0.006)));
  }

  private placeAura(now: number, phaseTwo: boolean): void {
    this.auraVisible = phaseTwo;
    this.glow.setVisible(phaseTwo);
    for (const leaf of this.leaves) leaf.setVisible(phaseTwo);
    if (!phaseTwo) return;
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.008);
    this.glow.setPosition(this.sprite.x, this.sprite.y).setScale(0.92 + pulse * 0.16);
    this.glow.setFillStyle(0xa855f7, 0.1 + pulse * 0.12);
    this.leaves.forEach((leaf, index) => {
      const angle = now * 0.003 + (index * Math.PI * 2) / 3;
      leaf.setPosition(
        this.sprite.x + Math.cos(angle) * 44,
        this.sprite.y + Math.sin(angle) * 26
      );
      leaf.setScale(0.75 + pulse * 0.35);
    });
  }
}
