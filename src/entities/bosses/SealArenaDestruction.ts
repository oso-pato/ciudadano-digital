import Phaser from 'phaser';
import { ensureRegistryArenaTextures } from '../../assets/RegistryArenaTextures';
import { SoundFX } from '../../audio/SoundFX';
import { spawnBurst, spawnFloatingText } from '../../effects/GameJuice';

type ArenaPropKind = 'desk' | 'cabinet' | 'house_blueprint' | 'land_plot' | 'stamp';

interface ArenaProp {
  kind: ArenaPropKind;
  sprite: Phaser.Physics.Arcade.Image;
  intact: boolean;
  wallMounted: boolean;
  spin: number;
}

interface FlyingDebris {
  sprite: Phaser.Physics.Arcade.Image;
  lifeMs: number;
  spin: number;
}

/**
 * Escenario destructible del despacho de Derechos Reales:
 * planos de casas y terrenos, escritorios, archivadores y sellos.
 * Al agrietarse la armadura del boss, los props salen disparados con física Arcade.
 */
export class SealArenaDestruction {
  private readonly props: ArenaProp[] = [];
  private readonly debris: FlyingDebris[] = [];
  private readonly floorCollider: Phaser.Physics.Arcade.Image;
  private destroyedProps = 0;
  private rampageBursts = 0;
  private destroyed = false;
  private readonly floorY = 492;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly arenaLeftX: number,
    private readonly arenaRightX: number,
    private readonly enemyShots: Phaser.Physics.Arcade.Group
  ) {
    ensureRegistryArenaTextures(scene);
    this.floorCollider = scene.physics.add
      .staticImage((arenaLeftX + arenaRightX) / 2, this.floorY + 10, 'rr_debris_wood')
      .setVisible(false);
    const floorBody = this.floorCollider.body as Phaser.Physics.Arcade.StaticBody;
    floorBody.setSize(arenaRightX - arenaLeftX + 80, 20);
    floorBody.updateFromGameObject();

    this.populateArena();
  }

  public getTotalProps(): number {
    return this.props.length;
  }

  public getDestroyedProps(): number {
    return this.destroyedProps;
  }

  public getRampageBursts(): number {
    return this.rampageBursts;
  }

  /** Suelta planos o sacude escritorios cerca de un golpe de sello. */
  public onSlamNear(impactX: number): void {
    if (this.destroyed) return;
    for (const prop of this.props) {
      if (Math.abs(prop.sprite.x - impactX) > 190) continue;
      if (!prop.intact) {
        const body = prop.sprite.body as Phaser.Physics.Arcade.Body;
        body.setVelocity(body.velocity.x + Phaser.Math.Between(-90, 90), -210);
        continue;
      }
      if (prop.wallMounted && Phaser.Math.Between(0, 1) === 0) {
        this.shatterProp(prop, impactX, 420);
      } else {
        this.scene.tweens.add({
          targets: prop.sprite,
          y: prop.sprite.y - 6,
          duration: 75,
          yoyo: true,
          ease: 'Quad.easeOut'
        });
      }
    }
  }

  /** Cuando la armadura se agrieta o se rompe, destruye parte del escenario y lanza sellos/planos. */
  public triggerArmorBreak(stage: number, bossX: number, bossY: number): void {
    if (this.destroyed) return;
    const targetToBreak = stage >= 3 ? this.props.length : Math.min(this.props.length, stage * 3 + 1);
    const intact = this.props.filter((p) => p.intact);
    const count = Math.max(0, Math.min(intact.length, targetToBreak - this.destroyedProps));

    for (let i = 0; i < count; i += 1) {
      this.shatterProp(intact[i], bossX, bossY);
    }

    this.scene.cameras.main.shake(220, 0.012 + stage * 0.004);
    SoundFX.getInstance().playSealSlam();
    const label = stage >= 3 ? '¡TODO DESTRUIDO! ¡EL PULPO!' : '¡ARMADURA EN LLAMAS!';
    spawnFloatingText(this.scene, bossX, bossY - 68, label, '#ff7b72', '14px');
    this.triggerRampageBurst(bossX, bossY, Math.min(3, 1 + stage));
  }

  /** Lanza sellos y planos con física Arcade que rebotan en el suelo. */
  public triggerRampageBurst(bossX: number, bossY: number, count = 2): void {
    if (this.destroyed) return;
    this.rampageBursts += 1;

    // Si aún hay props intactos, rompe uno en el frenesí
    const intact = this.props.find((p) => p.intact);
    if (intact) this.shatterProp(intact, bossX, bossY);

    for (let i = 0; i < count; i += 1) {
      const tex = i % 2 === 0 ? 'rr_stamp_proj' : 'rr_house_blueprint';
      const shot = this.enemyShots.create(bossX - 24, bossY - 12, tex) as Phaser.Physics.Arcade.Sprite | undefined;
      if (!shot) continue;
      shot.setDepth(21);
      if (tex === 'rr_house_blueprint') shot.setScale(0.62);
      shot.setData('spawnTime', this.scene.time.now);
      shot.setData('bouncing', true);
      const body = shot.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(true);
      body.setGravityY(480);
      body.setBounce(0.76, 0.72);
      body.setSize(18, 18);
      const speedX = -210 - i * 65 - Phaser.Math.Between(0, 45);
      const speedY = -220 - Phaser.Math.Between(30, 120);
      body.setVelocity(speedX, speedY);
      shot.setAngularVelocity(Phaser.Math.Between(-340, 340));
      this.scene.physics.add.collider(shot, this.floorCollider);
    }

    spawnBurst(this.scene, bossX, bossY, 0xf85149, 8, 160, 5);
  }

  public update(deltaMs: number): void {
    if (this.destroyed) return;
    const dt = deltaMs / 1000;
    for (const prop of this.props) {
      if (prop.intact || !prop.sprite.active) continue;
      prop.sprite.rotation += prop.spin * dt;
      const body = prop.sprite.body as Phaser.Physics.Arcade.Body;
      if (body.blocked.down) {
        prop.spin *= 0.94;
      }
      if (prop.sprite.x < this.arenaLeftX + 16) {
        prop.sprite.x = this.arenaLeftX + 16;
        body.setVelocityX(Math.abs(body.velocity.x) * 0.5);
      } else if (prop.sprite.x > this.arenaRightX - 16) {
        prop.sprite.x = this.arenaRightX - 16;
        body.setVelocityX(-Math.abs(body.velocity.x) * 0.5);
      }
    }

    const alive: FlyingDebris[] = [];
    for (const piece of this.debris) {
      if (!piece.sprite.active) continue;
      piece.lifeMs -= deltaMs;
      if (piece.lifeMs <= 0) {
        piece.sprite.destroy();
        continue;
      }
      piece.sprite.rotation += piece.spin * dt;
      if (piece.lifeMs < 350) piece.sprite.setAlpha(piece.lifeMs / 350);
      alive.push(piece);
    }
    this.debris.length = 0;
    this.debris.push(...alive);
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    for (const prop of this.props) {
      if (prop.sprite.active) prop.sprite.destroy();
    }
    this.props.length = 0;
    for (const piece of this.debris) {
      if (piece.sprite.active) piece.sprite.destroy();
    }
    this.debris.length = 0;
    if (this.floorCollider.active) this.floorCollider.destroy();
  }

  private populateArena(): void {
    const left = this.arenaLeftX;
    const specs: Array<{ kind: ArenaPropKind; x: number; y: number; texture: string; wall: boolean }> = [
      { kind: 'house_blueprint', x: left + 120, y: 210, texture: 'rr_house_blueprint', wall: true },
      { kind: 'land_plot', x: left + 270, y: 205, texture: 'rr_land_plot', wall: true },
      { kind: 'house_blueprint', x: left + 440, y: 196, texture: 'rr_house_blueprint', wall: true },
      { kind: 'land_plot', x: left + 600, y: 214, texture: 'rr_land_plot', wall: true },
      { kind: 'house_blueprint', x: left + 740, y: 202, texture: 'rr_house_blueprint', wall: true },
      { kind: 'cabinet', x: left + 145, y: 465, texture: 'rr_filing_cabinet', wall: false },
      { kind: 'desk', x: left + 310, y: 474, texture: 'rr_office_desk', wall: false },
      { kind: 'stamp', x: left + 322, y: 448, texture: 'rr_desk_stamp', wall: false },
      { kind: 'cabinet', x: left + 530, y: 465, texture: 'rr_filing_cabinet', wall: false },
      { kind: 'desk', x: left + 655, y: 474, texture: 'rr_office_desk', wall: false }
    ];

    for (const s of specs) {
      const sprite = this.scene.physics.add.image(s.x, s.y, s.texture);
      sprite.setDepth(s.wall ? 6 : 8).setAlpha(s.wall ? 0.94 : 0.98);
      const body = sprite.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(false);
      body.setImmovable(true);
      this.scene.physics.add.collider(sprite, this.floorCollider);
      this.props.push({
        kind: s.kind,
        sprite,
        intact: true,
        wallMounted: s.wall,
        spin: 0
      });
    }
  }

  private shatterProp(prop: ArenaProp, fromX: number, fromY: number): void {
    if (!prop.intact || !prop.sprite.active) return;
    prop.intact = false;
    this.destroyedProps += 1;
    const { sprite } = prop;
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(true);
    body.setImmovable(false);
    body.setGravityY(prop.wallMounted ? 360 : 620);
    body.setBounce(0.42, 0.36);
    body.setDrag(28, 0);

    const dir = sprite.x >= fromX ? 1 : -1;
    body.setVelocity(dir * Phaser.Math.Between(110, 260), -Phaser.Math.Between(180, 340));
    prop.spin = dir * (prop.wallMounted ? Phaser.Math.FloatBetween(2.2, 4.5) : Phaser.Math.FloatBetween(1.4, 2.8));
    sprite.setDepth(11).setAlpha(0.78).setTint(0xcbd5e1);

    const debrisTex = prop.wallMounted ? 'rr_debris_paper' : 'rr_debris_wood';
    for (let i = 0; i < 3; i += 1) {
      const piece = this.scene.physics.add.image(sprite.x, sprite.y, debrisTex).setDepth(15);
      const pBody = piece.body as Phaser.Physics.Arcade.Body;
      pBody.setAllowGravity(true);
      pBody.setGravityY(520);
      pBody.setBounce(0.45);
      pBody.setVelocity(dir * Phaser.Math.Between(60, 220), -Phaser.Math.Between(160, 320));
      this.scene.physics.add.collider(piece, this.floorCollider);
      this.debris.push({
        sprite: piece,
        lifeMs: Phaser.Math.Between(750, 1250),
        spin: Phaser.Math.FloatBetween(-6, 6)
      });
    }
    spawnBurst(this.scene, sprite.x, Math.min(sprite.y, fromY + 80), prop.wallMounted ? 0x38bdf8 : 0xb45309, 5, 115, 4);
  }
}
