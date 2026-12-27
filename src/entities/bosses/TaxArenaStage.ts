import Phaser from 'phaser';
import { TAX_ARCHIVES } from '../../data/levelDefs/gargoyle';
import { taxCombatShift } from '../../data/levelDefs/mapWorld';
import { TaxArenaDamage } from './TaxArenaDamage';
import { SoundFX } from '../../audio/SoundFX';
import { spawnBurst, spawnShockwaveRing } from '../../effects/GameJuice';
import {
  BOSS_FLOOR_Y,
  BOSS_GROUNDED_Y,
  BOSS_SHELF_SPRITE_Y,
  BOSS_SHELF_X,
  buildTiledTaxScenario,
  type HangingLamp,
  type ShakeTarget
} from './TaxArenaBuilder';

export { BOSS_FLOOR_Y, BOSS_GROUNDED_Y, BOSS_SHELF_SPRITE_Y, BOSS_SHELF_X };

interface FlyingFolder {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  color: number;
  lifeMs: number;
}

/**
 * Runtime controller for Level 1's 100% Tiled Boss Arena.
 * Animates the iron security gate, heavy landing jolt, and continuous seismic
 * shaking of all tiled walls, shelves, lamps, and folders during the boss roar.
 */
export class TaxArenaStage {
  private readonly damage: TaxArenaDamage;
  private nextBay = 0;
  private readonly targets: ShakeTarget[];
  private readonly lamps: HangingLamp[];
  private readonly ownedObjects: Phaser.GameObjects.GameObject[];
  private readonly folders: FlyingFolder[] = [];
  private readonly folderGfx: Phaser.GameObjects.Graphics;
  private gateVisual?: Phaser.GameObjects.TileSprite;
  private floorCrack?: Phaser.GameObjects.Image;
  private gateDropProgress = 0;
  private gateClosing = false;
  private gateClosed = false;
  private clockMs = 0;
  private landingJolt = 0;
  private roarIntensity = 0;
  private windDir = -1;
  private folderSpawnTimerMs = 0;
  private currentShakeAmplitude = 0;
  private destroyed = false;
  private readonly onShutdown: () => void;
  public readonly shelfX: number;
  public readonly landX: number;
  private readonly shiftX: number;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly arenaLeftX: number,
    private readonly arenaRightX: number
  ) {
    this.shiftX = taxCombatShift(arenaRightX);
    this.shelfX = BOSS_SHELF_X + this.shiftX;
    this.landX = 2596 + this.shiftX;
    const built = buildTiledTaxScenario(scene, arenaLeftX, arenaRightX);
    this.targets = built.targets;
    this.lamps = built.lamps;
    this.ownedObjects = built.ownedObjects;
    this.damage = new TaxArenaDamage(scene, this.ownedObjects, this.shiftX);
    this.folderGfx = scene.add.graphics().setDepth(9);
    this.ownedObjects.push(this.folderGfx);

    this.onShutdown = (): void => this.destroy();
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown);
  }

  public get isGateClosed(): boolean {
    return this.gateClosed;
  }

  public get shakeAmplitude(): number {
    return Math.round(this.currentShakeAmplitude * 100) / 100;
  }

  public closeArenaGate(): void {
    if (this.gateClosing || this.gateClosed || this.destroyed) return;
    this.gateClosing = true;
    this.gateDropProgress = 0;
    this.gateVisual = this.scene.add
      .tileSprite(this.arenaLeftX - 16, 44, 32, 448, 'tile_iron_gate')
      .setOrigin(0.5, 0)
      .setDepth(14);
    this.gateVisual.height = 8;
    this.ownedObjects.push(this.gateVisual);
  }

  public triggerLandingImpact(landX: number, floorY: number): void {
    if (this.destroyed) return;
    this.landingJolt = 1;
    if (!this.floorCrack) {
      this.floorCrack = this.scene.add.image(landX, floorY - 2, 'fx_floor_crack').setDepth(11).setAlpha(0.92);
      this.ownedObjects.push(this.floorCrack);
    } else {
      this.floorCrack.setPosition(landX, floorY - 2);
    }
    SoundFX.getInstance().playSealSlam();
    spawnShockwaveRing(this.scene, landX, floorY - 6, 0xffdeb0, 86);
    spawnBurst(this.scene, landX, floorY - 8, 0xd8c39e, 16, 175, 5);
    this.scene.cameras.main.shake(210, 0.012);
    this.spawnShelfFolderBurst(5, -1, 0.7);
  }

  public setRoarTremor(intensity: number, windDir: number): void {
    this.roarIntensity = Phaser.Math.Clamp(intensity, 0, 1.35);
    this.windDir = windDir < 0 ? -1 : 1;
  }

  private spawnShelfFolderBurst(count: number, dir: number, power = 1): void {

    const palette = [0xe0a958, 0xf0f6fc, 0xc94a4a, 0x58a6ff];
    for (let i = 0; i < count; i++) {
      const bay = TAX_ARCHIVES[this.nextBay++ % TAX_ARCHIVES.length];
      const row = Phaser.Math.Between(1, bay.shelfH / 48);
      this.folders.push({
        x: bay.x + this.shiftX + Phaser.Math.Between(-36, 36),
        y: 428 - row * 48 + 26,
        vx: dir * Phaser.Math.Between(65, 180) * power + Phaser.Math.Between(-45, 45),
        vy: Phaser.Math.Between(-130, 30),
        rot: Phaser.Math.FloatBetween(0, Math.PI * 2),
        vrot: Phaser.Math.FloatBetween(-9, 9),
        color: palette[this.nextBay % palette.length],
        lifeMs: Phaser.Math.Between(1350, 1900)
      });
    }
  }

  public update(deltaMs: number): void {
    if (this.destroyed) return;
    this.clockMs += deltaMs;
    const dt = Math.min(0.05, deltaMs / 1000);

    if (this.gateClosing && !this.gateClosed && this.gateVisual) {
      this.gateDropProgress = Math.min(1, this.gateDropProgress + deltaMs / 210);
      this.gateVisual.height = 8 + 440 * this.gateDropProgress;
      if (this.gateDropProgress >= 1) {
        this.gateClosed = true;
        this.landingJolt = Math.max(this.landingJolt, 0.55);
        spawnBurst(this.scene, this.arenaLeftX - 16, BOSS_FLOOR_Y - 6, 0xffd33d, 10, 130, 4);
      }
    }

    this.landingJolt = Math.max(0, this.landingJolt - deltaMs / 340);
    const tremor = Math.max(this.roarIntensity, this.landingJolt * 0.85);
    this.currentShakeAmplitude = tremor * 9;

    const wFast = this.clockMs * 0.062;
    const wCross = this.clockMs * 0.047;
    const bounceY = this.landingJolt > 0 ? Math.sin(this.landingJolt * Math.PI * 3) * 8 * this.landingJolt : 0;

    const wind = this.roarIntensity * this.windDir;
    this.damage.update(dt, this.clockMs, wind, this.landingJolt, BOSS_FLOOR_Y);
    for (const t of this.targets) {
      if (!t.obj.active) continue;
      if (t.shelf) {
        const s = t.shelf;
        const torque = wind * (7 + 6 * Math.sin(this.clockMs * 0.013 + t.phase)) - this.landingJolt * 5;
        s.velocity += (torque - 145 * s.angle - 6 * s.velocity) * dt;
        s.angle += s.velocity * dt;
        t.obj.setRotation(s.angle);
      }
      if (tremor <= 0.004) {
        t.obj.setPosition(t.baseX, t.baseY);
        if (t.tiltAmp !== 0) t.obj.setAngle(0);
        continue;
      }
      t.obj.setPosition(
        t.baseX + Math.sin(wFast + t.phase) * t.ampX * this.roarIntensity,
        t.baseY + Math.cos(wCross + t.phase * 1.3) * t.ampY * this.roarIntensity + bounceY
      );
      if (t.tiltAmp !== 0) {
        t.obj.setAngle(Math.sin(wFast * 0.85 + t.phase) * t.tiltAmp * tremor);
      }
    }

    const windTorque = -wind * 1.35;
    for (let i = 0; i < this.lamps.length; i++) {
      const lamp = this.lamps[i];
      if (!lamp.img.active) continue;
      const gust = windTorque * (0.85 + 0.25 * Math.sin(this.clockMs * 0.025 + i));
      lamp.vel += (-14 * lamp.angle - 3.2 * lamp.vel + gust * 5.2) * dt;
      lamp.angle = Phaser.Math.Clamp(lamp.angle + lamp.vel * dt, -0.52, 0.52);
      lamp.img.setRotation(lamp.angle);
    }

    if (this.roarIntensity > 0.25) {
      this.folderSpawnTimerMs -= deltaMs;
      if (this.folderSpawnTimerMs <= 0) {
        this.folderSpawnTimerMs = 130;
        this.spawnShelfFolderBurst(2, this.windDir, 0.85 + this.roarIntensity * 0.4);
      }
    }
    this.updateFolders(deltaMs, dt);
  }

  private updateFolders(deltaMs: number, dt: number): void {
    this.folderGfx.clear();
    for (let i = this.folders.length - 1; i >= 0; i--) {
      const f = this.folders[i];
      f.lifeMs -= deltaMs;
      if (f.lifeMs <= 0 || f.y > BOSS_FLOOR_Y + 12) {
        this.folders.splice(i, 1);
        continue;
      }
      const flutter = Math.sin(f.rot * 2);
      const flying = f.y < BOSS_FLOOR_Y - 5 || f.vy < 0;
      if (flying) {
        f.vx += (this.windDir * this.roarIntensity * 330 - f.vx * 1.2) * dt;
        f.vy += (515 - this.roarIntensity * 185 + flutter * 170 - f.vy * 0.65) * dt;
        f.rot += f.vrot * dt;
      } else {
        f.vx *= Math.exp(-9 * dt);
        f.rot *= Math.exp(-18 * dt);
      }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      const boundedX = Phaser.Math.Clamp(f.x, this.arenaLeftX + 11, this.arenaRightX - 11);
      if (boundedX !== f.x) {
        f.x = boundedX;
        f.vx *= -0.46;
        f.vrot *= -0.65;
      }
      if (f.y >= BOSS_FLOOR_Y - 5) {
        f.y = BOSS_FLOOR_Y - 5;
        f.vy = f.vy > 105 ? -0.24 * f.vy : 0;
        f.vx *= 0.7;
        f.rot %= Math.PI;
      }
      const alpha = Math.min(1, f.lifeMs / 300) * 0.94;
      const g = this.folderGfx;
      g.save().translateCanvas(f.x, f.y).rotateCanvas(f.rot).scaleCanvas(1, flying ? 0.68 + flutter * 0.32 : 0.35);
      g.fillStyle(0x161d26, alpha).fillRect(-9, -6, 18, 13);
      g.fillStyle(f.color, alpha).fillRect(-8, -7, 7, 3).fillRect(-8, -5, 16, 11);
      g.fillStyle(0xfff4d9, alpha).fillRect(-7, -4, 14, 2).fillRect(-6, 0, 7, 3);
      g.fillStyle(0xa32227, alpha).fillCircle(4, 2, 1.6);
      g.restore();
    }
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.scene.events.off(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown);
    this.folders.length = 0;
    this.targets.length = 0;
    this.lamps.length = 0;
    for (const obj of this.ownedObjects) {
      if (obj.active) obj.destroy();
    }
    this.ownedObjects.length = 0;
  }
}
