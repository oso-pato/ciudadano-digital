import Phaser from 'phaser';

/**
 * En Fase 2 el pulpo persigue al Ciudadano con Arcade, sin salirse de la arena
 * y sin pegarse tanto que el contacto sea inevitable.
 */
export class SealOctopusMove {
  private hopMs: number;

  constructor(
    private readonly sprite: Phaser.Physics.Arcade.Sprite,
    private readonly speed: number,
    private readonly standoff: number,
    private readonly hopEveryMs: number
  ) {
    this.hopMs = hopEveryMs;
  }

  public update(
    deltaMs: number,
    playerX: number,
    arenaLeft: number,
    arenaRight: number,
    active: boolean,
    busy: boolean
  ): boolean {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    if (!active) {
      body.setVelocityX(0);
      this.hopMs = this.hopEveryMs;
      return false;
    }

    const minX = arenaLeft + 96;
    const maxX = arenaRight - 64;
    const dx = playerX - this.sprite.x;
    const pace = busy ? 0.32 : 1;
    let vx = 0;
    if (Math.abs(dx) > this.standoff) vx = Math.sign(dx) * this.speed * pace;
    else if (Math.abs(dx) < this.standoff * 0.55) vx = -Math.sign(dx || -1) * this.speed * 0.65;

    if (this.sprite.x <= minX && vx < 0) vx = 0;
    if (this.sprite.x >= maxX && vx > 0) vx = 0;
    body.setVelocityX(vx);
    if (this.sprite.x < minX) this.sprite.x = minX;
    if (this.sprite.x > maxX) this.sprite.x = maxX;

    this.hopMs -= deltaMs;
    if (this.hopMs > 0) return false;
    this.hopMs = this.hopEveryMs;
    return true;
  }
}
