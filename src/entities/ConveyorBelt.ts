import Phaser from 'phaser';
import type { ConveyorBeltDef } from '../types/game';
import type { Player } from './Player';

interface RuntimeConveyor {
  def: ConveyorBeltDef;
  tile: Phaser.GameObjects.TileSprite;
  label?: Phaser.GameObjects.Text;
  height: number;
  playerOnBelt: boolean;
}

export interface ConveyorTelemetry {
  count: number;
  pushes: number;
}

const DEFAULT_HEIGHT = 14;

/**
 * Cintas transportadoras de "Aduana e Importaciones".
 * Arrastran al jugador cuando está de pie sobre ellas: la deriva se aplica en
 * update() (después de Player.updatePlayer para no ser sobrescrita) y de forma
 * determinista con delta, sin timers ni tweens que sobrevivan al reinicio [R].
 */
export class ConveyorBeltManager {
  private readonly belts: RuntimeConveyor[] = [];
  private readonly onSceneShutdown: () => void;
  private pushes = 0;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    defs: ConveyorBeltDef[],
    private readonly player: Player
  ) {
    defs.forEach((def) => this.belts.push(this.buildBelt(def)));
    this.onSceneShutdown = (): void => this.destroy();
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onSceneShutdown);
  }

  public update(deltaMs: number): void {
    if (this.destroyed) return;
    const dt = deltaMs / 1000;
    const body = this.player.arcadeBody;
    const grounded = body.blocked.down || body.touching.down;

    for (const belt of this.belts) {
      const { def } = belt;
      belt.tile.setTilePosition(belt.tile.tilePositionX - def.speed * dt, 0);

      const halfWidth = def.width / 2;
      const insideX = Math.abs(this.player.x - def.x) <= halfWidth - 6;
      const onSurface = grounded && Math.abs(body.bottom - def.floorY) <= 14;
      const canRide =
        insideX &&
        onSurface &&
        this.player.hp > 0 &&
        !this.player.isFrozen &&
        !this.player.isDashing;

      if (canRide) {
        body.setVelocityX(body.velocity.x + def.speed);
        if (!belt.playerOnBelt) {
          this.pushes += 1;
          belt.playerOnBelt = true;
          belt.tile.setAlpha(1);
        }
      } else {
        belt.playerOnBelt = false;
        belt.tile.setAlpha(0.92);
      }
    }
  }

  public getTelemetry(): ConveyorTelemetry {
    return { count: this.belts.length, pushes: this.pushes };
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.scene.events.removeListener(Phaser.Scenes.Events.SHUTDOWN, this.onSceneShutdown);
    for (const belt of this.belts) {
      if (belt.tile.active) belt.tile.destroy();
      if (belt.label?.active) belt.label.destroy();
    }
    this.belts.length = 0;
  }

  private buildBelt(def: ConveyorBeltDef): RuntimeConveyor {
    const height = def.height ?? DEFAULT_HEIGHT;
    const tile = this.scene.add
      .tileSprite(def.x, def.floorY - height / 2, def.width, height, 'conveyor_belt')
      .setDepth(11)
      .setAlpha(0.92);
    tile.setFlipX(def.speed < 0);

    const label = this.scene.add
      .text(def.x, def.floorY - height - 26, def.label ?? 'CINTA DE CARGA', {
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#2dd4bf',
        stroke: '#0d1117',
        strokeThickness: 2
      })
      .setOrigin(0.5)
      .setDepth(12);

    return { def, tile, label, height, playerOnBelt: false };
  }
}

export function createConveyors(
  scene: Phaser.Scene,
  defs: ConveyorBeltDef[] | undefined,
  player: Player
): ConveyorBeltManager | undefined {
  if (!defs || defs.length === 0) return undefined;
  return new ConveyorBeltManager(scene, defs, player);
}
