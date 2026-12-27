import Phaser from 'phaser';
import { createTexture } from '../assets/WorldTextures';

interface DriftProp {
  sprite: Phaser.Physics.Arcade.Image;
  spin: number;
}

/**
 * Papeles y sellos del Nivel 2 movidos con Arcade: gravedad, rebote y giro.
 * Viven detrás del combate y se limpian al reiniciar con R.
 */
export class RegistryArenaFX {
  private readonly props: DriftProp[] = [];
  private readonly floor: Phaser.Physics.Arcade.Image;
  private readonly shards: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly onSlam: (x: number) => void;
  private readonly onReveal: (stage: number) => void;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly worldWidth: number,
    private readonly floorY: number
  ) {
    ensurePropTextures(scene);
    this.floor = scene.physics.add.staticImage(worldWidth / 2, floorY + 10, 'registry_floor');
    this.floor.setVisible(false);
    const floorBody = this.floor.body as Phaser.Physics.Arcade.StaticBody;
    floorBody.setSize(worldWidth, 18);
    floorBody.updateFromGameObject();

    for (let i = 0; i < 14; i += 1) this.spawnProp(i, i % 3 !== 0);
    this.shards = scene.add.particles(0, 0, 'registry_shard', {
      speed: { min: 40, max: 160 },
      lifespan: 520,
      scale: { start: 1, end: 0 },
      gravityY: 280,
      emitting: false
    }).setDepth(18);

    this.onSlam = (x: number) => this.kickNear(x, -260);
    this.onReveal = (stage: number) => {
      this.shards.explode(8 + stage * 4, 2640, 420);
      this.kickNear(2640, -180 - stage * 30);
    };
    scene.events.on('registry:slam', this.onSlam);
    scene.events.on('registry:reveal', this.onReveal);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroy());
    scene.data.set('registryPropCount', this.props.length);
  }

  public update(deltaMs: number): void {
    if (this.destroyed) return;
    const dt = deltaMs / 1000;
    for (const prop of this.props) {
      const body = prop.sprite.body as Phaser.Physics.Arcade.Body;
      prop.sprite.rotation += prop.spin * dt;
      if (prop.sprite.y > this.floorY + 36 || prop.sprite.x < -30 || prop.sprite.x > this.worldWidth + 30) {
        this.recycle(prop);
      } else if (body.blocked.down && Math.abs(body.velocity.x) < 8) {
        body.setVelocityX(Phaser.Math.Between(-28, 28));
        body.setAccelerationX(Phaser.Math.Between(-26, 26));
      }
    }
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.scene.events.off('registry:slam', this.onSlam);
    this.scene.events.off('registry:reveal', this.onReveal);
    for (const prop of this.props) {
      if (prop.sprite.active) prop.sprite.destroy();
    }
    this.props.length = 0;
    if (this.floor.active) this.floor.destroy();
    if (this.shards.active) this.shards.destroy();
    this.scene.data.set('registryPropCount', 0);
  }

  private spawnProp(index: number, paper: boolean): void {
    const x = 180 + ((index * 173) % Math.max(200, this.worldWidth - 260));
    const y = 80 + ((index * 67) % 280);
    const sprite = this.scene.physics.add.image(x, y, paper ? 'registry_paper' : 'registry_stamp_prop');
    sprite.setDepth(paper ? -12 : -9).setAlpha(paper ? 0.88 : 0.94).setScale(paper ? 1.15 : 1.05);
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(true);
    body.setGravityY(paper ? 36 : 92);
    body.setBounce(paper ? 0.42 : 0.58, paper ? 0.28 : 0.46);
    body.setDrag(paper ? 18 : 8, 0);
    body.setVelocity(Phaser.Math.Between(-42, 42), Phaser.Math.Between(-16, 28));
    body.setAccelerationX(paper ? Phaser.Math.Between(-22, 22) : Phaser.Math.Between(-10, 10));
    body.setCollideWorldBounds(true);
    this.scene.physics.add.collider(sprite, this.floor);
    this.props.push({ sprite, spin: paper ? 1.4 : 0.6 });
  }

  private recycle(prop: DriftProp): void {
    const body = prop.sprite.body as Phaser.Physics.Arcade.Body;
    prop.sprite.setPosition(Phaser.Math.Between(80, this.worldWidth - 80), Phaser.Math.Between(40, 160));
    body.setVelocity(Phaser.Math.Between(-40, 40), Phaser.Math.Between(10, 40));
  }

  private kickNear(x: number, lift: number): void {
    for (const prop of this.props) {
      if (Math.abs(prop.sprite.x - x) > 220) continue;
      const body = prop.sprite.body as Phaser.Physics.Arcade.Body;
      body.setVelocity(body.velocity.x + Phaser.Math.Between(-80, 80), lift);
    }
  }
}

function ensurePropTextures(scene: Phaser.Scene): void {
  createTexture(scene, 'registry_paper', 16, 20, (g) => {
    g.fillStyle(0xf3e8ff, 1);
    g.fillRect(1, 1, 14, 18);
    g.fillStyle(0xc4b5fd, 1);
    g.fillRect(3, 5, 10, 2);
    g.fillRect(3, 10, 8, 2);
    g.lineStyle(1, 0x6d28d9, 1);
    g.strokeRect(1, 1, 14, 18);
  });
  createTexture(scene, 'registry_stamp_prop', 18, 18, (g) => {
    g.fillStyle(0x6d28d9, 1);
    g.fillCircle(9, 9, 8);
    g.fillStyle(0xf5c542, 1);
    g.fillCircle(9, 9, 4);
    g.fillStyle(0x3b1f6e, 1);
    g.fillCircle(9, 9, 2);
  });
  createTexture(scene, 'registry_shard', 8, 8, (g) => {
    g.fillStyle(0xa371f7, 1);
    g.fillTriangle(0, 8, 4, 0, 8, 6);
  });
  createTexture(scene, 'registry_floor', 8, 8, (g) => {
    g.fillStyle(0x000000, 0);
    g.fillRect(0, 0, 8, 8);
  });
}
