import Phaser from 'phaser';
import { SoundFX } from '../audio/SoundFX';
import { spawnBurst, spawnDashAfterimage, spawnFloatingText } from '../effects/GameJuice';
import {
  createPlayerKeys,
  hasPlayerSpritesheet,
  PLAYER_ANCHOR_X,
  PLAYER_SHEET_KEY,
  PlayerKeys,
  registerPlayerAnimations,
  syncPlayerAnimation
} from './PlayerAnims';

export type { PlayerKeys };

export class Player extends Phaser.Physics.Arcade.Sprite {
  public hp = 5;
  public readonly maxHp = 5;
  public facing: 1 | -1 = 1;
  public dashCooldownTotalMs = 900;

  private readonly moveSpeed = 275;
  private readonly jumpVelocity = -535;
  private readonly dashSpeed = 590;
  private readonly dashDurationMs = 170;
  private readonly shootCooldownTotalMs = 200;

  private dashTimerMs = 0;
  private dashCooldownMs = 0;
  private shootCooldownMs = 0;
  private coyoteTimerMs = 0;
  private jumpBufferTimerMs = 0;
  private invulnTimerMs = 0;
  private frozenTimerMs = 0;
  private slowTimerMs = 0;
  private hurtFlashTimerMs = 0;
  private hurtAnimTimerMs = 0;
  private shootAnimTimerMs = 0;
  private walkAnimTimerMs = 0;
  private afterimageTimerMs = 0;
  private wasOnFloor = false;

  private iceShell: Phaser.GameObjects.Image | null = null;
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private keys: PlayerKeys | null = null;
  private readonly shotsGroup: Phaser.Physics.Arcade.Group;

  constructor(scene: Phaser.Scene, x: number, y: number, shotsGroup: Phaser.Physics.Arcade.Group) {
    const initialTexture = hasPlayerSpritesheet(scene) ? PLAYER_SHEET_KEY : 'player';
    super(scene, x, y, initialTexture, initialTexture === PLAYER_SHEET_KEY ? 0 : undefined);
    this.shotsGroup = shotsGroup;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(20);
    registerPlayerAnimations(scene);

    const body = this.arcadeBody;
    body.setSize(22, 40);
    const offsetX = initialTexture === PLAYER_SHEET_KEY ? PLAYER_ANCHOR_X - 11 : Math.round((this.width - 22) / 2);
    body.setOffset(offsetX, Math.max(0, this.height - 40));
    body.setCollideWorldBounds(true);

    if (scene.input.keyboard) {
      this.cursors = scene.input.keyboard.createCursorKeys();
      this.keys = createPlayerKeys(scene.input.keyboard);
    }

    this.once(Phaser.GameObjects.Events.DESTROY, () => this.clearIceShell());
  }

  public get arcadeBody(): Phaser.Physics.Arcade.Body {
    return this.body as Phaser.Physics.Arcade.Body;
  }

  public get isFrozen(): boolean {
    return this.frozenTimerMs > 0;
  }

  public get isSlowed(): boolean { return this.slowTimerMs > 0; }

  public get isDashing(): boolean {
    return this.dashTimerMs > 0;
  }

  public get dashReadyRatio(): number {
    return this.dashCooldownMs <= 0 ? 1 : Math.max(0, 1 - this.dashCooldownMs / this.dashCooldownTotalMs);
  }

  public applySlow(durationMs = 150): void {
    this.slowTimerMs = Math.max(this.slowTimerMs, durationMs);
  }

  public applyKnockback(vx: number, vy = -150): void {
    if (!this.isDashing && this.hp > 0) this.arcadeBody.setVelocity(vx, vy);
  }

  public applyFreeze(durationMs = 1200): void {
    if (this.isDashing || this.hp <= 0) return;
    const alreadyFrozen = this.frozenTimerMs > 0;
    this.frozenTimerMs = Math.max(this.frozenTimerMs, durationMs);

    if (!this.iceShell) {
      this.iceShell = this.scene.add.image(this.x, this.y, 'fx_ice_shell').setDepth(this.depth + 2);
    }
    if (!alreadyFrozen) {
      SoundFX.getInstance().playFreeze();
      spawnBurst(this.scene, this.x, this.y, 0x38bdf8, 10, 120, 6);
      spawnFloatingText(this.scene, this.x, this.y - 34, '¡CONGELADO!', '#7dd3fc');
      this.scene.cameras.main.shake(120, 0.008);
    }
  }

  /**
   * Aplica daño al jugador. `ignoreDash` permite castigar acciones concretas
   * (ej.: multa por cruzar en luz roja dasheando) aunque el dash dé inmunidad.
   */
  public takeDamage(amount = 1, knockbackX = 0, ignoreDash = false): boolean {
    if (this.invulnTimerMs > 0 || (!ignoreDash && this.isDashing) || this.hp <= 0) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimerMs = 850;
    this.hurtFlashTimerMs = 140;
    this.hurtAnimTimerMs = 340;

    SoundFX.getInstance().playHitstop();
    this.scene.cameras.main.shake(130, 0.012);
    spawnBurst(this.scene, this.x, this.y, 0xf85149, 10, 140, 5);
    if (knockbackX !== 0) this.arcadeBody.setVelocity(knockbackX, -220);
    return true;
  }

  public updatePlayer(deltaMs: number): void {
    if (this.hp <= 0) {
      this.arcadeBody.setVelocityX(0);
      this.clearIceShell();
      return;
    }

    const wasFrozen = this.frozenTimerMs > 0;
    this.dashCooldownMs = Math.max(0, this.dashCooldownMs - deltaMs);
    this.shootCooldownMs = Math.max(0, this.shootCooldownMs - deltaMs);
    this.invulnTimerMs = Math.max(0, this.invulnTimerMs - deltaMs);
    this.frozenTimerMs = Math.max(0, this.frozenTimerMs - deltaMs);
    this.slowTimerMs = Math.max(0, this.slowTimerMs - deltaMs);
    this.hurtFlashTimerMs = Math.max(0, this.hurtFlashTimerMs - deltaMs);
    this.hurtAnimTimerMs = Math.max(0, this.hurtAnimTimerMs - deltaMs);
    this.shootAnimTimerMs = Math.max(0, this.shootAnimTimerMs - deltaMs);
    this.jumpBufferTimerMs = Math.max(0, this.jumpBufferTimerMs - deltaMs);

    if (wasFrozen && this.frozenTimerMs === 0) {
      this.clearIceShell();
      spawnBurst(this.scene, this.x, this.y, 0xbae6fd, 12, 150, 6);
      spawnFloatingText(this.scene, this.x, this.y - 30, '¡LIBRE!', '#bae6fd');
    }

    const body = this.arcadeBody;
    const onFloor = body.blocked.down || body.touching.down;
    if (onFloor && !this.wasOnFloor && body.velocity.y >= 0) {
      spawnBurst(this.scene, this.x, this.y + 20, 0x8b949e, 5, 65, 4);
      SoundFX.getInstance().playLand();
    }
    this.wasOnFloor = onFloor;
    this.coyoteTimerMs = onFloor ? 110 : Math.max(0, this.coyoteTimerMs - deltaMs);

    if (this.isFrozen) {
      this.setTint(0x38bdf8);
      body.setVelocityX(0);
      body.setAllowGravity(true);
      this.iceShell?.setPosition(this.x, this.y);
      return;
    }

    this.updateVisualFeedback();

    const leftDown = Boolean(this.cursors?.left.isDown || this.keys?.left.isDown);
    const rightDown = Boolean(this.cursors?.right.isDown || this.keys?.right.isDown);
    const jumpPressed = Boolean(
      (this.cursors && Phaser.Input.Keyboard.JustDown(this.cursors.up)) ||
        (this.keys && Phaser.Input.Keyboard.JustDown(this.keys.up)) ||
        (this.keys && Phaser.Input.Keyboard.JustDown(this.keys.jumpSpace))
    );
    const dashPressed = Boolean(
      (this.keys && Phaser.Input.Keyboard.JustDown(this.keys.dashShift)) ||
        (this.keys && Phaser.Input.Keyboard.JustDown(this.keys.dashAlt))
    );
    const shootDown = Boolean(
      this.keys?.shootPrimary.isDown ||
        this.keys?.shootAlt.isDown ||
        (this.keys && Phaser.Input.Keyboard.JustDown(this.keys.shootPrimary)) ||
        (this.keys && Phaser.Input.Keyboard.JustDown(this.keys.shootAlt))
    );

    if (jumpPressed) this.jumpBufferTimerMs = 110;

    if (dashPressed && this.dashCooldownMs <= 0 && !this.isDashing) {
      this.dashTimerMs = this.dashDurationMs;
      this.dashCooldownMs = this.dashCooldownTotalMs;
      this.afterimageTimerMs = 0;
      body.setAllowGravity(false);
      body.setVelocity(this.dashSpeed * this.facing, 0);
      this.syncAnimation(onFloor, true, 0);
      spawnDashAfterimage(this.scene, this);
      spawnBurst(this.scene, this.x - this.facing * 10, this.y, 0x00f5d4, 8, 120, 5);
      SoundFX.getInstance().playDash();
      return;
    }

    if (this.dashTimerMs > 0) {
      this.dashTimerMs = Math.max(0, this.dashTimerMs - deltaMs);
      this.afterimageTimerMs -= deltaMs;
      if (this.afterimageTimerMs <= 0) {
        spawnDashAfterimage(this.scene, this);
        this.afterimageTimerMs = 45;
      }
      body.setVelocity(this.dashSpeed * this.facing, 0);
      if (this.dashTimerMs === 0) body.setAllowGravity(true);
      return;
    }

    body.setAllowGravity(true);

    const speedFactor = this.slowTimerMs > 0 ? 0.55 : 1;
    let moving = false;
    if (leftDown && !rightDown) {
      this.facing = -1;
      this.setFlipX(true);
      body.setVelocityX(-this.moveSpeed * speedFactor);
      moving = true;
    } else if (rightDown && !leftDown) {
      this.facing = 1;
      this.setFlipX(false);
      body.setVelocityX(this.moveSpeed * speedFactor);
      moving = true;
    } else {
      body.setVelocityX(0);
    }

    if (this.jumpBufferTimerMs > 0 && this.coyoteTimerMs > 0) {
      body.setVelocityY(this.jumpVelocity);
      this.coyoteTimerMs = 0;
      this.jumpBufferTimerMs = 0;
      spawnBurst(this.scene, this.x, this.y + 18, 0x58a6ff, 6, 80, 4);
      SoundFX.getInstance().playJump();
    }

    if (shootDown && this.shootCooldownMs <= 0) {
      this.fireShot();
      this.shootCooldownMs = this.shootCooldownTotalMs;
      this.shootAnimTimerMs = 240;
      SoundFX.getInstance().playShoot();
    }

    this.syncAnimation(onFloor, moving, deltaMs);
  }

  private updateVisualFeedback(): void {
    this.setAlpha(this.invulnTimerMs > 0 && Math.floor(this.invulnTimerMs / 80) % 2 === 0 ? 0.45 : 1);
    if (this.hurtFlashTimerMs > 0) this.setTint(0xff6b6b);
    else if (this.slowTimerMs > 0 && !this.isDashing) this.setTint(0xd29922);
    else if (this.isDashing) this.setTint(0x00f5d4);
    else this.clearTint();
  }

  private syncAnimation(onFloor: boolean, moving: boolean, deltaMs: number): void {
    this.walkAnimTimerMs = moving && onFloor ? this.walkAnimTimerMs + deltaMs : 0;
    syncPlayerAnimation(this, {
      onFloor,
      moving,
      slowed: this.slowTimerMs > 0,
      dashing: this.isDashing,
      velocityY: this.arcadeBody.velocity.y,
      hurtAnimTimerMs: this.hurtAnimTimerMs,
      shootAnimTimerMs: this.shootAnimTimerMs,
      walkAnimTimerMs: this.walkAnimTimerMs
    });
  }

  private fireShot(): void {
    const shot = this.shotsGroup.create(
      this.x + this.facing * 20,
      this.y - 2,
      'player_shot'
    ) as Phaser.Physics.Arcade.Sprite | undefined;
    if (!shot) return;
    const shotBody = shot.body as Phaser.Physics.Arcade.Body;
    shotBody.setAllowGravity(false);
    shotBody.setVelocityX(this.facing * 660);
    shot.setFlipX(this.facing < 0);
    shot.setDepth(25);
    shot.setData('bornAt', this.scene.time.now);
    spawnBurst(this.scene, shot.x, shot.y, 0x00f5d4, 4, 65, 4);
  }

  private clearIceShell(): void {
    if (this.iceShell && this.iceShell.active) this.iceShell.destroy();
    this.iceShell = null;
  }
}
