import Phaser from 'phaser';
import { spawnBurst } from '../../effects/GameJuice';
import { REGISTRY_SHEET_KEY, registrySheetReady } from '../../assets/RegistrySealSheet';

const IDLE_FRAMES: ReadonlyArray<readonly number[]> = [
  [0, 1, 2],
  [6, 7, 8],
  [9, 10, 11],
  [13, 14, 15]
];

/**
 * Elige el cuadro del Sello según la vida restante: primero el caparazón,
 * luego las grietas y al final el pulpo.
 */
export class SealBossReveal {
  private stage = 0;
  private hurtMs = 0;
  private breakMs = 0;
  private frame = 0;
  private readonly enabled: boolean;

  constructor(private readonly sprite: Phaser.Physics.Arcade.Sprite) {
    this.enabled = registrySheetReady(sprite.scene);
    if (!this.enabled) return;
    sprite.setTexture(REGISTRY_SHEET_KEY, '0');
    this.frame = 0;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getStage(): number {
    return this.stage;
  }

  public getFrame(): number {
    return this.frame;
  }

  public noteHit(): void {
    this.hurtMs = 180;
  }

  public update(deltaMs: number, hp: number, maxHp: number, state: string): void {
    if (!this.enabled) return;
    this.hurtMs = Math.max(0, this.hurtMs - deltaMs);
    this.breakMs = Math.max(0, this.breakMs - deltaMs);
    const next = stageForHp(hp, maxHp);
    if (next > this.stage) {
      this.stage = next;
      spawnBurst(this.sprite.scene, this.sprite.x, this.sprite.y, 0xc4b5fd, 10 + next * 4, 140, 5);
      this.sprite.scene.events.emit('registry:reveal', next);
      if (next >= 3) this.breakMs = 340;
    } else {
      this.stage = next;
    }
    const frame = this.breakMs > 0 ? 12 : this.pickFrame(state);
    this.frame = frame;
    if (this.sprite.frame.name !== String(frame)) {
      this.sprite.setFrame(String(frame));
    }
  }

  private pickFrame(state: string): number {
    if (this.hurtMs > 0 && this.stage >= 2) return this.stage >= 3 ? 28 : 27;
    const attacking = state === 'slamming' || state === 'sweep_floor';
    const ready = state === 'telegraph_slam' || state === 'telegraph_sweep';
    if (this.stage === 0) {
      if (attacking) return 4 + (Math.floor(this.sprite.scene.time.now / 180) % 2);
      if (ready) return 3;
      return IDLE_FRAMES[0][Math.floor(this.sprite.scene.time.now / 320) % 3];
    }
    if (this.stage === 1) {
      if (attacking) return 8;
      if (ready) return 7;
      return IDLE_FRAMES[1][Math.floor(this.sprite.scene.time.now / 280) % 3];
    }
    if (this.stage === 2) {
      if (attacking) return 12;
      if (ready) return 11;
      return IDLE_FRAMES[2][Math.floor(this.sprite.scene.time.now / 260) % 3];
    }
    if (attacking) return 20 + (Math.floor(this.sprite.scene.time.now / 140) % 3);
    if (ready) return 16;
    return IDLE_FRAMES[3][Math.floor(this.sprite.scene.time.now / 240) % 3];
  }
}

export function stageForHp(hp: number, maxHp: number): number {
  const ratio = maxHp <= 0 ? 0 : hp / maxHp;
  if (ratio > 0.75) return 0;
  if (ratio > 0.5) return 1;
  return 3;
}
