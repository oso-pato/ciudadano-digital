import Phaser from 'phaser';
import { SoundFX } from '../audio/SoundFX';
import { spawnBurst, spawnFloatingText, spawnShockwaveRing } from '../effects/GameJuice';
import type { BoostPadDef } from '../types/game';
import type { Player } from './Player';

interface RuntimeBoostPad {
  def: BoostPadDef;
  base: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
  zone: Phaser.Physics.Arcade.Image;
  label?: Phaser.GameObjects.Text;
  width: number;
  height: number;
  cooldownMs: number;
  lastUsedMs: number;
}

export interface BoostPadTelemetry {
  count: number;
  uses: number;
}

const DEFAULT_WIDTH = 72;
const DEFAULT_HEIGHT = 16;
const DEFAULT_COOLDOWN_MS = 700;
const DEFAULT_LABEL = 'TRÁMITE EXPRESS';

/**
 * Impulsores speedrun "Trámite Express".
 * Lanzan al jugador hacia la ruta alta de tokens QR. La animación del pad es
 * determinista (avanza con delta, sin tweens) para poder medirla en E2E y para
 * no dejar callbacks vivos tras un reinicio con R.
 */
export class BoostPadManager {
  private readonly pads: RuntimeBoostPad[] = [];
  private readonly zones: Phaser.Physics.Arcade.StaticGroup;
  private readonly collider: Phaser.Physics.Arcade.Collider;
  private readonly onSceneShutdown: () => void;
  private elapsedMs = 0;
  private uses = 0;
  private destroyed = false;
  private pendingLaunchY: number | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    defs: BoostPadDef[],
    private readonly player: Player
  ) {
    this.zones = scene.physics.add.staticGroup();
    defs.forEach((def, index) => this.pads.push(this.buildPad(def, index)));

    this.collider = scene.physics.add.overlap(player, this.zones, (_playerObj, zoneObj) => {
      this.handleTouch(zoneObj as Phaser.Physics.Arcade.Image);
    });

    this.onSceneShutdown = (): void => this.destroy();
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onSceneShutdown);
  }

  public update(deltaMs: number): void {
    if (this.destroyed) return;
    this.elapsedMs += deltaMs;

    // El impulso se aplica aquí (no en el callback de overlap) para que el
    // collider jugador-suelo, registrado después, no cancele la velocidad vertical.
    if (this.pendingLaunchY !== null) {
      const launchY = this.pendingLaunchY;
      this.pendingLaunchY = null;
      if (this.player.active && this.player.hp > 0) this.player.arcadeBody.setVelocityY(launchY);
    }

    for (const pad of this.pads) {
      const sinceUse = this.elapsedMs - pad.lastUsedMs;
      const pulse = 0.35 + 0.2 * Math.sin(this.elapsedMs / 180);
      const flash = sinceUse < 240 ? (1 - sinceUse / 240) * 0.65 : 0;
      pad.glow.setAlpha(Math.min(1, pulse + flash));
      pad.glow.setScale(1 + flash * 0.18, 1 + flash * 0.35);
    }
  }

  public getTelemetry(): BoostPadTelemetry {
    return { count: this.pads.length, uses: this.uses };
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.scene.events.removeListener(Phaser.Scenes.Events.SHUTDOWN, this.onSceneShutdown);
    this.collider.destroy();

    // Limpieza sprite a sprite: nunca staticGroup.clear(true, true) en SHUTDOWN,
    // porque Phaser ya está desmontando el mundo de física y puede lanzar errores.
    for (const pad of this.pads) {
      if (pad.base.active) pad.base.destroy();
      if (pad.glow.active) pad.glow.destroy();
      if (pad.zone.active) pad.zone.destroy();
      pad.label?.destroy();
    }
    this.pads.length = 0;
  }

  private buildPad(def: BoostPadDef, index: number): RuntimeBoostPad {
    const width = def.width ?? DEFAULT_WIDTH;
    const height = def.height ?? DEFAULT_HEIGHT;
    const centerY = def.floorY - height / 2;

    const base = this.scene.add
      .image(def.x, centerY, 'boost_pad_base')
      .setDisplaySize(width, height)
      .setDepth(11);

    const glow = this.scene.add
      .image(def.x, centerY - 4, 'boost_pad_glow')
      .setDisplaySize(width + 12, height + 14)
      .setDepth(12)
      .setAlpha(0.4);

    const zone = this.zones.create(def.x, centerY, 'boost_pad_glow') as Phaser.Physics.Arcade.Image;
    // Zona de disparo más estrecha que el pad visual: exige pisar el centro y
    // evita que un simple roce al pasar por encima active el impulso.
    zone.setDisplaySize(Math.min(width, 30), height + 10).setVisible(false);
    zone.refreshBody();
    zone.setData('boostPadIndex', index);

    const label = this.scene.add
      .text(def.x, def.floorY - height + (def.labelOffsetY ?? -34), def.label ?? DEFAULT_LABEL, {
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#00f5d4',
        stroke: '#0d1117',
        strokeThickness: 2
      })
      .setOrigin(0.5)
      .setDepth(12);

    return {
      def,
      base,
      glow,
      zone,
      label,
      width,
      height,
      cooldownMs: def.cooldownMs ?? DEFAULT_COOLDOWN_MS,
      lastUsedMs: -DEFAULT_COOLDOWN_MS
    };
  }

  private handleTouch(zone: Phaser.Physics.Arcade.Image): void {
    if (this.destroyed) return;
    const index = zone.getData('boostPadIndex') as number | undefined;
    if (index === undefined) return;
    const pad = this.pads[index];
    if (!pad) return;

    const body = this.player.arcadeBody;
    const grounded = body.blocked.down || body.touching.down;
    if (!grounded || this.player.isDashing || this.player.isFrozen || this.player.hp <= 0) return;
    if (this.elapsedMs - pad.lastUsedMs < pad.cooldownMs) return;

    pad.lastUsedMs = this.elapsedMs;
    this.uses += 1;
    this.pendingLaunchY = pad.def.launchVelocityY;

    const burstY = pad.def.floorY - pad.height;
    SoundFX.getInstance().playBoostPad();
    spawnBurst(this.scene, pad.def.x, burstY, 0x00f5d4, 12, 150, 5);
    spawnShockwaveRing(this.scene, pad.def.x, burstY, 0x7ff7ea, 54);
    spawnFloatingText(
      this.scene,
      this.player.x,
      this.player.y - 38,
      '¡TRÁMITE EXPRESS!',
      '#00f5d4',
      '12px'
    );
    this.scene.cameras.main.shake(80, 0.004);
  }
}

export function createBoostPads(
  scene: Phaser.Scene,
  defs: BoostPadDef[] | undefined,
  player: Player
): BoostPadManager | undefined {
  if (!defs || defs.length === 0) return undefined;
  return new BoostPadManager(scene, defs, player);
}
