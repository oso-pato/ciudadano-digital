import Phaser from 'phaser';
import { spawnBurst } from '../../effects/GameJuice';

export type OctopusSurface = 'floor' | 'right_wall' | 'ceiling' | 'left_wall';

export interface OctopusMoveState {
  hopped: boolean;
  transitioned: boolean;
  surface: OctopusSurface;
  transitions: number;
}

const SURFACE_ORDER: ReadonlyArray<OctopusSurface> = ['floor', 'right_wall', 'ceiling', 'left_wall'];

/**
 * En Fase 2 el pulpo revelado persigue al Ciudadano y escala las paredes y el techo
 * de la arena de Derechos Reales con interpolación independiente de FPS.
 */
export class SealOctopusMove {
  private hopMs: number;
  private surfaceIndex = 0;
  private surfaceTimerMs = 2600;
  private transitions = 0;
  private readonly floorY = 436;
  private readonly ceilingY = 104;

  constructor(
    private readonly sprite: Phaser.Physics.Arcade.Sprite,
    private readonly speed: number,
    private readonly standoff: number,
    private readonly hopEveryMs: number
  ) {
    this.hopMs = hopEveryMs;
  }

  public getSurface(): OctopusSurface {
    return SURFACE_ORDER[this.surfaceIndex];
  }

  public getTransitions(): number {
    return this.transitions;
  }

  public update(
    deltaMs: number,
    playerX: number,
    arenaLeft: number,
    arenaRight: number,
    active: boolean,
    busy: boolean
  ): OctopusMoveState {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    if (!active) {
      body.setVelocity(0, 0);
      this.sprite.setAngle(0);
      this.hopMs = this.hopEveryMs;
      this.surfaceIndex = 0;
      this.surfaceTimerMs = 2600;
      return { hopped: false, transitioned: false, surface: 'floor', transitions: this.transitions };
    }

    const minX = arenaLeft + 88;
    const maxX = arenaRight - 64;
    const dt = deltaMs / 1000;
    const pace = busy ? 0.55 : 1.08;
    let transitioned = false;

    this.surfaceTimerMs -= deltaMs;
    if (this.surfaceTimerMs <= 0) {
      this.surfaceIndex = (this.surfaceIndex + 1) % SURFACE_ORDER.length;
      this.surfaceTimerMs = 2800;
      this.transitions += 1;
      transitioned = true;
      spawnBurst(this.sprite.scene, this.sprite.x, this.sprite.y, 0xa855f7, 8, 125, 4);
    }

    const surface = SURFACE_ORDER[this.surfaceIndex];
    let targetX = this.sprite.x;
    let targetY = this.sprite.y;
    let targetAngle = 0;

    if (surface === 'floor') {
      const dx = playerX - this.sprite.x;
      let vx = 0;
      if (Math.abs(dx) > this.standoff) vx = Math.sign(dx) * this.speed * pace;
      else if (Math.abs(dx) < this.standoff * 0.55) vx = -Math.sign(dx || -1) * this.speed * 0.65;
      targetX = Phaser.Math.Clamp(this.sprite.x + vx * dt, minX, maxX);
      targetY = this.floorY;
      targetAngle = 0;
    } else if (surface === 'right_wall') {
      targetX = maxX;
      targetY = this.floorY - 120 + Math.sin(this.sprite.scene.time.now * 0.0045) * 95;
      targetAngle = -90;
    } else if (surface === 'ceiling') {
      const trackedX = Phaser.Math.Clamp(playerX, minX + 40, maxX - 40);
      targetX = Phaser.Math.Linear(this.sprite.x, trackedX, 1 - Math.exp(-deltaMs / 460));
      targetY = this.ceilingY;
      targetAngle = 180;
    } else {
      targetX = minX;
      targetY = this.floorY - 120 + Math.cos(this.sprite.scene.time.now * 0.0045) * 95;
      targetAngle = 90;
    }

    const blend = 1 - Math.exp(-deltaMs / 180);
    const nextX = Phaser.Math.Clamp(Phaser.Math.Linear(this.sprite.x, targetX, blend), minX, maxX);
    const nextY = Phaser.Math.Clamp(Phaser.Math.Linear(this.sprite.y, targetY, blend), this.ceilingY, this.floorY);
    this.sprite.setPosition(nextX, nextY);
    body.setVelocity(0, 0);

    const nextAngle = Phaser.Math.Angle.RotateTo(
      Phaser.Math.DegToRad(this.sprite.angle),
      Phaser.Math.DegToRad(targetAngle),
      0.16 * (deltaMs / 16.67)
    );
    this.sprite.setAngle(Phaser.Math.RadToDeg(nextAngle));

    this.hopMs -= deltaMs;
    const hopped = this.hopMs <= 0 || transitioned;
    if (this.hopMs <= 0) this.hopMs = this.hopEveryMs;
    return { hopped, transitioned, surface, transitions: this.transitions };
  }
}
