import Phaser from 'phaser';
import { SoundFX } from '../../audio/SoundFX';
import { spawnBurst, spawnFloatingText, spawnShockwaveRing } from '../../effects/GameJuice';

interface ActiveInkPuddle {
  sprite: Phaser.Physics.Arcade.Image;
  remainingMs: number;
  bubbles: Phaser.GameObjects.Arc[];
}

interface InkDrop {
  sprite: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  lifeMs: number;
}

/**
 * Telegrafiado de caída del Sello, destello de impacto y charcos de tinta
 * con burbujas mientras duran.
 */
export class SealSlamFX {
  private readonly scene: Phaser.Scene;
  private readonly floorSurfaceY: number;
  private readonly puddleWidth: number;
  private readonly puddleDurationMs: number;

  private readonly fallLine: Phaser.GameObjects.Rectangle;
  private readonly fallHead: Phaser.GameObjects.Arc;
  private readonly preWave: Phaser.GameObjects.Ellipse;
  private readonly telegraphZone: Phaser.GameObjects.Rectangle;
  private readonly telegraphLabel: Phaser.GameObjects.Text;
  private readonly impactFlash: Phaser.GameObjects.Rectangle;
  private readonly inkPuddles: Phaser.Physics.Arcade.Group;
  private activePuddles: ActiveInkPuddle[] = [];
  private drops: InkDrop[] = [];
  private flashMs = 0;
  private targetX = 0;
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
    this.targetX = originX;

    this.fallLine = scene.add.rectangle(originX, 200, 4, 24, 0xff7b72, 0.85).setDepth(15).setVisible(false);
    this.fallHead = scene.add.circle(originX, 180, 6, 0xffd33d, 0.95).setDepth(16).setVisible(false);
    this.preWave = scene.add
      .ellipse(originX, floorSurfaceY - 6, puddleWidth + 28, 18, 0xf85149, 0.12)
      .setStrokeStyle(2, 0xff7b72, 0.8)
      .setDepth(13)
      .setVisible(false);
    this.telegraphZone = scene.add
      .rectangle(originX, floorSurfaceY - 8, puddleWidth, 16, 0xf85149, 0.35)
      .setStrokeStyle(2, 0xff7b72, 0.95)
      .setDepth(14)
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
    this.impactFlash = scene.add
      .rectangle(originX, floorSurfaceY - 10, puddleWidth + 18, 28, 0xfff7ed, 0.0)
      .setDepth(17)
      .setVisible(false);

    this.inkPuddles = scene.physics.add.group({ allowGravity: false, immovable: true });
  }

  public getInkPuddlesGroup(): Phaser.Physics.Arcade.Group {
    return this.inkPuddles;
  }

  public getActiveInkPuddleCount(): number {
    return this.activePuddles.length;
  }

  public getLiveFxCount(): number {
    const bubbles = this.activePuddles.reduce((sum, puddle) => sum + puddle.bubbles.length, 0);
    return this.drops.length + bubbles + (this.flashMs > 0 ? 1 : 0);
  }

  public showTelegraph(targetX: number): void {
    this.targetX = targetX;
    this.fallLine.setPosition(targetX, 210);
    this.fallHead.setPosition(targetX, 176);
    this.preWave.setPosition(targetX, this.floorSurfaceY - 6).setScale(1.35);
    this.telegraphZone.setPosition(targetX, this.floorSurfaceY - 8);
    this.telegraphLabel.setPosition(targetX, this.floorSurfaceY - 28);
    this.setTelegraphVisible(true);
    SoundFX.getInstance().playSealTelegraph();
  }

  public updateTelegraph(progress: number): number {
    const pulse = 0.5 + 0.5 * Math.sin(this.scene.time.now * (0.022 + progress * 0.016));
    const dropY = 176 + progress * (this.floorSurfaceY - 196);
    this.fallHead.setPosition(this.targetX, dropY).setScale(0.8 + progress * 0.5);
    this.fallLine.setPosition(this.targetX, 176 + (dropY - 176) / 2);
    this.fallLine.setDisplaySize(3 + progress * 3, Math.max(12, dropY - 168));
    this.fallLine.setAlpha(0.35 + 0.55 * progress);
    this.preWave.setScale(1.35 - progress * 0.55).setAlpha(0.25 + 0.55 * pulse);
    this.telegraphZone.setFillStyle(0xf85149, 0.25 + 0.45 * pulse);
    this.telegraphZone.setStrokeStyle(2, 0xff7b72, 0.65 + 0.35 * pulse);
    this.telegraphLabel.setAlpha(0.65 + 0.35 * pulse);
    return pulse;
  }

  public hideTelegraph(): void {
    this.setTelegraphVisible(false);
  }

  public triggerImpact(impactX: number, labelY: number, phaseTwo = false): void {
    const impactY = this.floorSurfaceY - 4;
    SoundFX.getInstance().playSealSlam();
    this.scene.cameras.main.shake(phaseTwo ? 240 : 150, phaseTwo ? 0.018 : 0.011);
    spawnBurst(this.scene, impactX, impactY, 0xa371f7, phaseTwo ? 18 : 12, 150, 5);
    spawnBurst(this.scene, impactX, impactY, 0xf85149, phaseTwo ? 12 : 8, 120, 4);
    spawnBurst(this.scene, impactX, impactY, 0xc4b5a0, phaseTwo ? 12 : 5, phaseTwo ? 170 : 110, 4);
    spawnShockwaveRing(this.scene, impactX, impactY, 0xf85149, phaseTwo ? 72 : 48);
    spawnFloatingText(this.scene, impactX, labelY, '¡DENEGADO!', '#ff7b72', '13px');
    this.flashMs = phaseTwo ? 180 : 120;
    this.impactFlash.setPosition(impactX, this.floorSurfaceY - 10).setVisible(true).setAlpha(0.85);
    this.spawnSplashes(impactX, impactY, phaseTwo ? 8 : 5);
    this.spawnInkPuddle(impactX);
    this.scene.events.emit('registry:slam', impactX);
  }

  public updatePuddles(deltaMs: number): void {
    this.tickFlash(deltaMs);
    this.tickDrops(deltaMs);
    const remaining: ActiveInkPuddle[] = [];
    for (const p of this.activePuddles) {
      if (!p.sprite.active) {
        this.destroyBubbles(p);
        continue;
      }
      p.remainingMs -= deltaMs;
      if (p.remainingMs <= 0) {
        this.destroyBubbles(p);
        p.sprite.destroy();
        continue;
      }
      const fadeAlpha =
        p.remainingMs < 450
          ? (p.remainingMs / 450) * 0.9
          : 0.88 + 0.08 * Math.sin(this.scene.time.now * 0.012);
      p.sprite.setAlpha(fadeAlpha);
      this.tickBubbles(p);
      remaining.push(p);
    }
    this.activePuddles = remaining;
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.fallLine.destroy();
    this.fallHead.destroy();
    this.preWave.destroy();
    this.telegraphZone.destroy();
    this.telegraphLabel.destroy();
    this.impactFlash.destroy();
    for (const drop of this.drops) {
      if (drop.sprite.active) drop.sprite.destroy();
    }
    this.drops = [];
    for (const p of this.activePuddles) {
      this.destroyBubbles(p);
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
    body.setSize(78, 12);
    body.setOffset(9, 4);
    const bubbles = [0, 1, 2].map((index) =>
      this.scene.add.circle(x - 16 + index * 16, this.floorSurfaceY - 10, 2.4, 0xf5e1ff, 0.8).setDepth(13)
    );
    this.activePuddles.push({ sprite: puddle, remainingMs: this.puddleDurationMs, bubbles });
  }

  private spawnSplashes(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i += 1) {
      const dir = i % 2 === 0 ? -1 : 1;
      const sprite = this.scene.add.circle(x, y, 3, 0x6d28d9, 0.9).setDepth(18);
      this.drops.push({
        sprite,
        vx: dir * (40 + i * 18),
        vy: -160 - i * 12,
        lifeMs: 420
      });
    }
  }

  private tickFlash(deltaMs: number): void {
    if (this.flashMs <= 0) return;
    this.flashMs = Math.max(0, this.flashMs - deltaMs);
    this.impactFlash.setAlpha(0.85 * (this.flashMs / 180));
    if (this.flashMs <= 0) this.impactFlash.setVisible(false);
  }

  private tickDrops(deltaMs: number): void {
    const dt = deltaMs / 1000;
    const kept: InkDrop[] = [];
    for (const drop of this.drops) {
      drop.lifeMs -= deltaMs;
      drop.vy += 520 * dt;
      if (!drop.sprite.active || drop.lifeMs <= 0) {
        if (drop.sprite.active) drop.sprite.destroy();
        continue;
      }
      drop.sprite.x += drop.vx * dt;
      drop.sprite.y += drop.vy * dt;
      drop.sprite.setAlpha(Math.max(0, drop.lifeMs / 420));
      kept.push(drop);
    }
    this.drops = kept;
  }

  private tickBubbles(puddle: ActiveInkPuddle): void {
    const now = this.scene.time.now;
    puddle.bubbles.forEach((bubble, index) => {
      if (!bubble.active) return;
      const bob = Math.sin(now * 0.008 + index) * 3;
      bubble.setPosition(puddle.sprite.x - 16 + index * 16, this.floorSurfaceY - 12 + bob);
      bubble.setScale(0.7 + 0.4 * (0.5 + 0.5 * Math.sin(now * 0.01 + index)));
      bubble.setAlpha(puddle.sprite.alpha);
    });
  }

  private destroyBubbles(puddle: ActiveInkPuddle): void {
    for (const bubble of puddle.bubbles) {
      if (bubble.active) bubble.destroy();
    }
    puddle.bubbles = [];
  }

  private setTelegraphVisible(visible: boolean): void {
    this.fallLine.setVisible(visible);
    this.fallHead.setVisible(visible);
    this.preWave.setVisible(visible);
    this.telegraphZone.setVisible(visible);
    this.telegraphLabel.setVisible(visible);
  }
}
