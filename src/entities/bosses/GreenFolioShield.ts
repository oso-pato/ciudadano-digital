import Phaser from 'phaser';
import { SoundFX } from '../../audio/SoundFX';
import { spawnBurst, spawnFloatingText, spawnShockwaveRing } from '../../effects/GameJuice';

export interface FolioSpawnPoint {
  x: number;
  y: number;
}

/**
 * Handles the Registry Seal Boss Phase 2 mechanic ("Requisito Faltante"):
 * an invulnerable barrier around the boss that only breaks once the player
 * destroys the glowing "Folio Verde" spawned in the arena.
 */
export class GreenFolioShield {
  private readonly scene: Phaser.Scene;
  private readonly folioMaxHp: number;
  private readonly spawns: FolioSpawnPoint[];

  private readonly shieldAura: Phaser.GameObjects.Arc;
  private readonly shieldRing: Phaser.GameObjects.Arc;
  private readonly shieldLeaves: Phaser.GameObjects.Arc[];
  private readonly shieldBadge: Phaser.GameObjects.Text;
  private readonly link: Phaser.GameObjects.Rectangle;
  private readonly linkPulse: Phaser.GameObjects.Arc;
  private readonly folioGroup: Phaser.Physics.Arcade.Group;
  private readonly folioHalo: Phaser.GameObjects.Arc;
  private readonly folioLabel: Phaser.GameObjects.Text;

  private folioSprite: Phaser.Physics.Arcade.Sprite | null = null;
  private folioBaseY = 0;
  private folioHp = 0;
  private spawnIndex = 0;
  private shielded = false;
  private blockFeedbackCooldownMs = 0;
  private bounceMs = 0;
  private bounceCount = 0;
  private tintTimer: Phaser.Time.TimerEvent | null = null;
  private destroyed = false;

  constructor(
    scene: Phaser.Scene,
    bossX: number,
    bossY: number,
    folioMaxHp: number,
    spawns: FolioSpawnPoint[]
  ) {
    this.scene = scene;
    this.folioMaxHp = folioMaxHp;
    this.spawns = spawns.length > 0 ? spawns : [{ x: 2080, y: 352 }];

    this.shieldAura = scene.add
      .circle(bossX, bossY, 54, 0x3fb950, 0.16)
      .setStrokeStyle(3, 0x7ee787, 0.92)
      .setDepth(22)
      .setVisible(false);
    this.shieldRing = scene.add
      .circle(bossX, bossY, 66, 0x3fb950, 0)
      .setStrokeStyle(2, 0xbbf7d0, 0.85)
      .setDepth(22)
      .setVisible(false);
    this.shieldLeaves = [0, 1, 2].map(() =>
      scene.add.circle(bossX, bossY, 5, 0x86efac, 0.95).setDepth(23).setVisible(false)
    );
    this.link = scene.add
      .rectangle(bossX, bossY, 8, 3, 0x7ee787, 0.75)
      .setDepth(18)
      .setVisible(false);
    this.linkPulse = scene.add.circle(bossX, bossY, 4, 0xecfdf5, 0.95).setDepth(19).setVisible(false);

    this.shieldBadge = scene.add
      .text(bossX, bossY - 64, '🛡 ESCUDO ACTIVO', {
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#7ee787',
        stroke: '#0d1117',
        strokeThickness: 3
      })
      .setOrigin(0.5)
      .setDepth(23)
      .setVisible(false);

    this.folioHalo = scene.add
      .circle(bossX, bossY, 24, 0x3fb950, 0.2)
      .setStrokeStyle(2, 0x7ee787, 0.85)
      .setDepth(19)
      .setVisible(false);

    this.folioLabel = scene.add
      .text(bossX, bossY - 30, '', {
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#7ee787',
        stroke: '#0d1117',
        strokeThickness: 3
      })
      .setOrigin(0.5)
      .setDepth(23)
      .setVisible(false);

    this.folioGroup = scene.physics.add.group({ allowGravity: false, immovable: true });
  }

  public getFolioGroup(): Phaser.Physics.Arcade.Group {
    return this.folioGroup;
  }

  public isShieldActive(): boolean {
    return this.shielded;
  }

  public isLinkVisible(): boolean {
    return this.shielded && this.link.visible;
  }

  public getBounceCount(): number {
    return this.bounceCount;
  }

  public isFolioActive(): boolean {
    return this.folioSprite !== null && this.folioSprite.active;
  }

  public getFolioHp(): number {
    return this.isFolioActive() ? this.folioHp : 0;
  }

  public activate(bossX: number, bossY: number): void {
    if (this.destroyed || this.shielded) return;
    this.shielded = true;
    this.folioHp = this.folioMaxHp;

    const spot = this.spawns[this.spawnIndex % this.spawns.length];
    this.spawnIndex += 1;
    this.folioBaseY = spot.y;

    this.shieldAura.setPosition(bossX, bossY).setVisible(true);
    this.shieldRing.setPosition(bossX, bossY).setVisible(true);
    this.shieldLeaves.forEach((leaf) => leaf.setVisible(true));
    this.link.setVisible(true);
    this.linkPulse.setVisible(true);
    this.shieldBadge.setPosition(bossX, bossY - 64).setVisible(true);

    const sprite = this.folioGroup.create(
      spot.x,
      spot.y,
      'green_folio'
    ) as Phaser.Physics.Arcade.Sprite | undefined;
    if (sprite) {
      sprite.setDepth(20);
      const body = sprite.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(false);
      body.setImmovable(true);
      this.folioSprite = sprite;
    }

    this.folioHalo.setPosition(spot.x, spot.y).setVisible(true);
    this.folioLabel
      .setPosition(spot.x, spot.y - 30)
      .setText(`FOLIO VERDE ${this.folioHp}/${this.folioMaxHp}`)
      .setVisible(true);

    SoundFX.getInstance().playShieldUp();
    this.scene.cameras.main.shake(150, 0.01);
    spawnShockwaveRing(this.scene, bossX, bossY, 0x7ee787, 74);
    spawnShockwaveRing(this.scene, spot.x, spot.y, 0x3fb950, 48);
    spawnFloatingText(this.scene, bossX, bossY - 82, '¡REQUISITO FALTANTE!', '#7ee787', '13px');
    spawnFloatingText(this.scene, spot.x, spot.y - 46, '¡DESTRUYE EL FOLIO!', '#ffd33d', '11px');
  }

  public update(deltaMs: number, bossX: number, bossY: number): void {
    if (this.destroyed) return;
    this.blockFeedbackCooldownMs = Math.max(0, this.blockFeedbackCooldownMs - deltaMs);
    this.bounceMs = Math.max(0, this.bounceMs - deltaMs);
    if (!this.shielded) return;

    const t = this.scene.time.now;
    const pulse = 0.5 + 0.5 * Math.sin(t * 0.012);
    const bounce = this.bounceMs > 0 ? 1 + 0.12 * (this.bounceMs / 180) : 1;
    this.shieldAura.setPosition(bossX, bossY).setScale((0.96 + pulse * 0.07) * bounce);
    this.shieldAura.setFillStyle(0x3fb950, 0.12 + pulse * 0.14);
    this.shieldRing.setPosition(bossX, bossY).setScale(0.94 + pulse * 0.1).setRotation(t * 0.0015);
    this.shieldLeaves.forEach((leaf, index) => {
      const angle = t * 0.0032 + (index * Math.PI * 2) / 3;
      leaf.setPosition(bossX + Math.cos(angle) * 62, bossY + Math.sin(angle) * 36);
    });
    this.shieldBadge.setPosition(bossX, bossY - 64);

    if (this.folioSprite?.active) {
      const bobY = this.folioBaseY + Math.sin(t * 0.006) * 5;
      this.folioSprite.setY(bobY);
      this.folioHalo.setPosition(this.folioSprite.x, bobY).setScale(0.92 + pulse * 0.16);
      this.folioLabel.setPosition(this.folioSprite.x, bobY - 30);
      this.placeLink(bossX, bossY, this.folioSprite.x, bobY, t);
    }
  }

  private placeLink(bossX: number, bossY: number, folioX: number, folioY: number, now: number): void {
    const dx = folioX - bossX;
    const dy = folioY - bossY;
    const length = Math.max(8, Math.hypot(dx, dy));
    this.link.setPosition((bossX + folioX) / 2, (bossY + folioY) / 2);
    this.link.setDisplaySize(length, 3);
    this.link.setRotation(Math.atan2(dy, dx));
    this.link.setAlpha(0.45 + 0.4 * (0.5 + 0.5 * Math.sin(now * 0.01)));
    const travel = (now * 0.00045) % 1;
    this.linkPulse.setPosition(bossX + dx * travel, bossY + dy * travel);
  }

  public onShieldBlocked(bossX: number, bossY: number): void {
    SoundFX.getInstance().playShieldBlock();
    spawnBurst(this.scene, bossX - 36, bossY, 0x7ee787, 5, 95, 4);
    this.bounceMs = 180;
    this.bounceCount += 1;
    this.shieldAura.setFillStyle(0x7ee787, 0.45);
    spawnShockwaveRing(this.scene, bossX, bossY, 0xbbf7d0, 58);
    if (this.blockFeedbackCooldownMs <= 0) {
      this.blockFeedbackCooldownMs = 650;
      spawnFloatingText(this.scene, bossX, bossY - 46, '¡ESCUDO! FALTA FOLIO VERDE', '#7ee787', '11px');
    }
  }

  public damageFolio(amount: number, bossX: number, bossY: number): boolean {
    if (!this.shielded || !this.folioSprite?.active) return false;
    this.folioHp = Math.max(0, this.folioHp - amount);

    const { x, y } = this.folioSprite;
    SoundFX.getInstance().playImpact();
    spawnBurst(this.scene, x, y, 0x7ee787, 7, 115, 4);
    this.folioSprite.setTint(0xffffff);
    const ref = this.folioSprite;
    this.clearTintTimer();
    this.tintTimer = this.scene.time.delayedCall(75, () => {
      this.tintTimer = null;
      if (ref.active) ref.clearTint();
    });

    if (this.folioHp > 0) {
      this.folioLabel.setText(`FOLIO VERDE ${this.folioHp}/${this.folioMaxHp}`);
      return false;
    }

    this.breakShield(x, y, bossX, bossY);
    return true;
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.clearTintTimer();
    this.shieldAura.destroy();
    this.shieldRing.destroy();
    this.shieldLeaves.forEach((leaf) => leaf.destroy());
    this.link.destroy();
    this.linkPulse.destroy();
    this.shieldBadge.destroy();
    this.folioHalo.destroy();
    this.folioLabel.destroy();
    if (this.folioSprite?.active) this.folioSprite.destroy();
    this.folioSprite = null;
  }

  private clearTintTimer(): void {
    if (!this.tintTimer) return;
    this.tintTimer.remove(false);
    this.tintTimer = null;
  }

  private breakShield(folioX: number, folioY: number, bossX: number, bossY: number): void {
    this.shielded = false;
    this.clearTintTimer();
    this.shieldAura.setVisible(false);
    this.shieldRing.setVisible(false);
    this.shieldLeaves.forEach((leaf) => leaf.setVisible(false));
    this.link.setVisible(false);
    this.linkPulse.setVisible(false);
    this.shieldBadge.setVisible(false);
    this.folioHalo.setVisible(false);
    this.folioLabel.setVisible(false);
    if (this.folioSprite?.active) this.folioSprite.destroy();
    this.folioSprite = null;

    SoundFX.getInstance().playShieldBreak();
    this.scene.cameras.main.shake(170, 0.012);
    spawnBurst(this.scene, folioX, folioY, 0x7ee787, 16, 175, 5);
    spawnShockwaveRing(this.scene, folioX, folioY, 0x7ee787, 64);
    spawnShockwaveRing(this.scene, bossX, bossY, 0x00f5d4, 78);
    spawnFloatingText(this.scene, folioX, folioY - 24, '¡FOLIO PRESENTADO!', '#7ee787', '13px');
    spawnFloatingText(this.scene, bossX, bossY - 56, '¡ESCUDO ROTO!', '#00f5d4', '14px');
  }
}
