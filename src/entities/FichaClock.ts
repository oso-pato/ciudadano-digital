import Phaser from 'phaser';

export interface FichaClockConfig {
  windowMs: number;
  drainPerSec: number;
}

export interface FichaClockTelemetry {
  remainingMs: number;
  draining: boolean;
}

/**
 * Reloj de Ficha Agotada: si no recoges un turno a tiempo, el cronómetro
 * drena tiempo extra hasta la siguiente ficha. Guiado por delta, sin timers.
 */
export class FichaClock {
  private remainingMs: number;
  private draining = false;
  private destroyed = false;
  private readonly onShutdown: () => void;
  private readonly label: Phaser.GameObjects.Text;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly config: FichaClockConfig
  ) {
    this.remainingMs = config.windowMs;
    scene.data.set('fichaDraining', false);
    this.label = scene.add
      .text(0, 0, '', {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#99f6e4',
        stroke: '#0d1117',
        strokeThickness: 3
      })
      .setScrollFactor(0)
      .setDepth(40)
      .setVisible(false);
    this.onShutdown = (): void => this.destroy();
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown);
  }

  public update(deltaMs: number): number {
    if (this.destroyed) return 0;
    this.remainingMs -= deltaMs;
    this.draining = this.remainingMs <= 0;
    this.scene.data.set('fichaDraining', this.draining);
    const drain = this.draining ? (this.config.drainPerSec * deltaMs) / 1000 : 0;
    this.label
      .setVisible(true)
      .setPosition(18, 78)
      .setText(this.draining ? 'FICHA AGOTADA' : `FICHA ${Math.ceil(Math.max(0, this.remainingMs) / 1000)}s`)
      .setColor(this.draining ? '#fda4af' : '#99f6e4');
    return drain;
  }

  public collectTurn(): void {
    this.remainingMs = this.config.windowMs;
    this.draining = false;
    this.scene.data.set('fichaDraining', false);
  }

  public getTelemetry(): FichaClockTelemetry {
    return { remainingMs: Math.max(0, Math.round(this.remainingMs)), draining: this.draining };
  }

  public isDraining(): boolean {
    return this.draining;
  }

  public publishDebug(): void {
    if (!window.__GAME_DEBUG__) return;
    const telemetry = this.getTelemetry();
    window.__GAME_DEBUG__.fichaClockMs = telemetry.remainingMs;
    window.__GAME_DEBUG__.fichaDraining = telemetry.draining;
    if (telemetry.draining) {
      window.__GAME_DEBUG__.hudStatusNotice = '¡FICHA AGOTADA! RECOGE UN TURNO';
    }
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.scene.data.set('fichaDraining', false);
    this.scene.events.off(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown);
    if (this.label.active) this.label.destroy();
  }
}

export function createFichaClock(
  scene: Phaser.Scene,
  config: FichaClockConfig | undefined
): FichaClock | undefined {
  if (!config) return undefined;
  return new FichaClock(scene, config);
}
