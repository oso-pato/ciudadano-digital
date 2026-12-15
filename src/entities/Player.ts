import Phaser from 'phaser';
import { SoundFX } from '../audio/SoundFX';

export interface PlayerKeys {
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
  up: Phaser.Input.Keyboard.Key;
  jumpSpace: Phaser.Input.Keyboard.Key;
  dashShift: Phaser.Input.Keyboard.Key;
  dashAlt: Phaser.Input.Keyboard.Key;
  shootPrimary: Phaser.Input.Keyboard.Key;
  shootAlt: Phaser.Input.Keyboard.Key;
}

export class Player extends Phaser.Physics.Arcade.Sprite {
  public hp = 5;
  public readonly maxHp = 5;
  public facing: 1 | -1 = 1;

  private readonly moveSpeed = 270;
  private readonly jumpVelocity = -530;
  private readonly dashSpeed = 580;
  private readonly dashDurationMs = 170;
  public dashCooldownTotalMs = 900;
  private readonly shootCooldownTotalMs = 210;
  private readonly coyoteDurationMs = 100;

  private dashTimerMs = 0;
  private dashCooldownMs = 0;
  private shootCooldownMs = 0;
  private coyoteTimerMs = 0;
  private invulnTimerMs = 0;
  private frozenTimerMs = 0;
  private slowTimerMs = 0;
  private afterimageTimerMs = 0;
  public hitstopTimerMs = 0;
  private readonly hitstopDurationMs = 150;

  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private keys: PlayerKeys | null = null;
  private readonly shotsGroup: Phaser.Physics.Arcade.Group;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    shotsGroup: Phaser.Physics.Arcade.Group
  ) {
    super(scene, x, y, 'player');
    this.shotsGroup = shotsGroup;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.arcadeBody;
    body.setSize(22, 40);
    body.setOffset(5, 4);
    body.setCollideWorldBounds(true);

    if (scene.input.keyboard) {
      this.cursors = scene.input.keyboard.createCursorKeys();
      this.keys = {
        left: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        right: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        up: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        jumpSpace: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        dashShift: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
        dashAlt: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.K),
        shootPrimary: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.J),
        shootAlt: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F)
      };
    }

    // Create animations
    const anims = scene.anims;
    anims.create({
      key: 'player_idle',
      frames: [{ key: 'player', frame: 'player_idle' }],
      frameRate: 1,
      repeat: -1
    });

    anims.create({
      key: 'player_walk',
      frames: [
        { key: 'player', frame: 'player_walk' },
        { key: 'player', frame: 'player_idle' }
      ],
      frameRate: 8,
      repeat: -1
    });

    anims.create({
      key: 'player_jump',
      frames: [
        { key: 'player', frame: 'player_jump' },
        { key: 'player', frame: 'player_idle' }
      ],
      frameRate: 8,
      repeat: -1
    });

    anims.create({
      key: 'player_dash',
      frames: [
        { key: 'player', frame: 'player_dash' },
        { key: 'player', frame: 'player_idle' }
      ],
      frameRate: 8,
      repeat: -1
    });
  }

  public get arcadeBody(): Phaser.Physics.Arcade.Body {
    return this.body as Phaser.Physics.Arcade.Body;
  }

  public get isFrozen(): boolean {
    return this.frozenTimerMs > 0;
  }

  public get isDashing(): boolean {
    return this.dashTimerMs > 0;
  }

  public get dashReadyRatio(): number {
    if (this.dashCooldownMs <= 0) return 1;
    return Math.max(0, 1 - this.dashCooldownMs / this.dashCooldownTotalMs);
  }

  public applySlow(durationMs = 150): void {
    this.slowTimerMs = Math.max(this.slowTimerMs, durationMs);
  }

  public applyFreeze(durationMs = 1200): void {
    if (this.isDashing) return;
    this.frozenTimerMs = Math.max(this.frozenTimerMs, durationMs);
    
    // Add visual effect for freeze
    const freezeIndicator = this.scene.add.rectangle(this.x, this.y - 40, 30, 30, 0x38bdf8);
    freezeIndicator.setOrigin(0.5);
    freezeIndicator.setAlpha(0.7);
    freezeIndicator.setDepth(1001); // Ensure it's on top
    
    this.scene.tweens.add({
      targets: freezeIndicator,
      alpha: 0,
      scale: 1.5,
      duration: 600,
      onComplete: () => {
        if (freezeIndicator.active) {
          freezeIndicator.destroy();
        }
      }
    });
    
    // Play freeze sound effect
    try {
      SoundFX.getInstance().playFreeze();
    } catch (e) {
      console.warn('Failed to play freeze sound:', e);
    }
  }

  public takeDamage(amount = 1, knockbackX = 0): boolean {
    if (this.invulnTimerMs > 0 || this.isDashing || this.hp <= 0) {
      return false;
    }
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimerMs = 850;
    // Apply hitstop and screen shake on damage
    if (amount > 0) {
      this.hitstopTimerMs = this.hitstopDurationMs; // 150ms hitstop
      SoundFX.getInstance().playHitstop();
      // Add screen shake effect
      this.scene.cameras.main.shake(100, 0.02);
      
      // Add visual hitstop effect: flash the player and camera
      this.setTint(0xff0000); // Flash red
      this.scene.tweens.add({
        targets: this,
        tint: 0xffffff, // Return to normal color
        duration: 100,
        ease: 'Linear'
      });
    }
    if (knockbackX !== 0) {
      this.arcadeBody.setVelocity(knockbackX, -220);
    }
    return true;
  }

  public updatePlayer(deltaMs: number): void {
    if (this.hp <= 0) {
      this.arcadeBody.setVelocityX(0);
      return;
    }

    this.dashCooldownMs = Math.max(0, this.dashCooldownMs - deltaMs);
    this.shootCooldownMs = Math.max(0, this.shootCooldownMs - deltaMs);
    this.invulnTimerMs = Math.max(0, this.invulnTimerMs - deltaMs);
    this.frozenTimerMs = Math.max(0, this.frozenTimerMs - deltaMs);
    this.slowTimerMs = Math.max(0, this.slowTimerMs - deltaMs);
    this.afterimageTimerMs = Math.max(0, this.afterimageTimerMs - deltaMs);
    
    // Apply hitstop logic
    if (this.hitstopTimerMs > 0) {
      this.hitstopTimerMs = Math.max(0, this.hitstopTimerMs - deltaMs);
      // During hitstop, prevent all player actions to avoid freezing
      // Do not set velocity to zero here; instead, allow movement but ignore input
      return;
    }

    const body = this.arcadeBody;
    const onFloor = body.blocked.down || body.touching.down;
    if (onFloor) {
      this.coyoteTimerMs = this.coyoteDurationMs;
    } else {
      this.coyoteTimerMs = Math.max(0, this.coyoteTimerMs - deltaMs);
    }

    // Visual state feedback
    if (this.isFrozen) {
      this.setTint(0x38bdf8);
      body.setVelocityX(0);
      body.setAllowGravity(true);
      return;
    }

    if (this.invulnTimerMs > 0) {
      this.setAlpha(Math.floor(this.invulnTimerMs / 80) % 2 === 0 ? 0.45 : 1);
    } else {
      this.setAlpha(1);
    }

    if (this.slowTimerMs > 0 && !this.isDashing) {
      this.setTint(0xd29922);
    } else if (this.isDashing) {
      this.setTint(0x00f5d4);
    } else {
      this.clearTint();
    }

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
      this.keys?.shootPrimary.isDown || this.keys?.shootAlt.isDown
    );

    // Start dash
    if (dashPressed && this.dashCooldownMs <= 0 && !this.isDashing) {
      this.dashTimerMs = this.dashDurationMs;
      this.dashCooldownMs = this.dashCooldownTotalMs;
      body.setAllowGravity(false);
      body.setVelocityY(0);
      body.setVelocityX(this.dashSpeed * this.facing);
      // Create afterimage effect
      this.createAfterimage();
      SoundFX.getInstance().playDash();
      this.setTexture('player_dash');
      
      // Add visual dash effect
      const dashEffect = this.scene.add.rectangle(this.x, this.y, 40, 15, 0x00f5d4);
      dashEffect.setOrigin(0.5);
      dashEffect.setAlpha(0.6);
      dashEffect.setDepth(1000); // Ensure it's on top
      
      this.scene.tweens.add({
        targets: dashEffect,
        alpha: 0,
        scale: 2,
        duration: 200,
        onComplete: () => {
          if (dashEffect.active) {
            dashEffect.destroy();
          }
        }
      });
      
      return;
    }

    // Active dash
    if (this.dashTimerMs > 0) {
      this.dashTimerMs = Math.max(0, this.dashTimerMs - deltaMs);
      body.setVelocityX(this.dashSpeed * this.facing);
      body.setVelocityY(0);
      if (this.dashTimerMs === 0) {
        body.setAllowGravity(true);
        this.setTexture('player');
      }
      return;
    }

    body.setAllowGravity(true);

    // Horizontal movement
    const speedFactor = this.slowTimerMs > 0 ? 0.55 : 1;
    if (leftDown && !rightDown) {
      this.facing = -1;
      this.setFlipX(true);
      body.setVelocityX(-this.moveSpeed * speedFactor);
      this.setTexture('player');
    } else if (rightDown && !leftDown) {
      this.facing = 1;
      this.setFlipX(false);
      body.setVelocityX(this.moveSpeed * speedFactor);
      this.setTexture('player');
    } else {
      body.setVelocityX(0);
      this.setTexture('player');
    }

    // Jump with coyote time
    if (jumpPressed && this.coyoteTimerMs > 0) {
      body.setVelocityY(this.jumpVelocity);
      this.coyoteTimerMs = 0;
      SoundFX.getInstance().playJump();
      this.setTexture('player_jump');
    }

    // Shoot Firma Digital
    if (shootDown && this.shootCooldownMs <= 0) {
      this.fireShot();
      this.shootCooldownMs = this.shootCooldownTotalMs;
      SoundFX.getInstance().playShoot();
    }
  }

  private createAfterimage(): void {
    if (this.scene.time.now < (this.getData('lastAfterimageTime') || 0) + 50) return;
    
    this.setData('lastAfterimageTime', this.scene.time.now);
    
    const afterimage = this.scene.add.sprite(this.x, this.y, 'player');
    afterimage.setTint(0x00f5d4);
    afterimage.setAlpha(0.4);
    afterimage.setScale(this.scaleX, this.scaleY);
    afterimage.setRotation(this.rotation);
    afterimage.setFlipX(this.flipX);
    
    this.scene.tweens.add({
      targets: afterimage,
      alpha: 0,
      duration: 300,
      onComplete: () => {
        if (afterimage.active) {
          afterimage.destroy();
        }
      }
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
    shotBody.setVelocityX(this.facing * 640);
    shot.setFlipX(this.facing < 0);
    shot.setData('bornAt', this.scene.time.now);
    
    // Add visual effect for shot
    const shotEffect = this.scene.add.rectangle(shot.x, shot.y, 10, 10, 0xffd700);
    shotEffect.setOrigin(0.5);
    shotEffect.setAlpha(0.8);
    shotEffect.setDepth(1000); // Ensure it's on top
    
    this.scene.tweens.add({
      targets: shotEffect,
      alpha: 0,
      scale: 2,
      duration: 300,
      onComplete: () => {
        if (shotEffect.active) {
          shotEffect.destroy();
        }
      }
    });
  }
}
