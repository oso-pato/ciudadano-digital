import Phaser from 'phaser';

export type TutorialAction =
  | { kind: 'key'; key: string }
  | { kind: 'red_light' };

export interface TutorialStep {
  id: string;
  label: string;
  actions: TutorialAction[];
}

export interface TutorialDef {
  clearX?: number;
  steps: TutorialStep[];
}

export interface TutorialContext {
  playerX: number;
  stoppedInRedLight: boolean;
}

/**
 * Guía breve por nivel. Los pasos con tecla se completan al presionar la
 * combinación; los pasos `red_light` se completan cuando el jugador está
 * detenido dentro de una zona de semáforo en rojo. `destroy()` libera todos
 * los listeners de teclado antes del SHUTDOWN/reinicio.
 */
export class TutorialGuide {
  private readonly def: TutorialDef;
  private readonly completed = new Set<string>();
  private readonly listeners: Array<{ event: string; handler: () => void }> = [];
  private lastX = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    def: TutorialDef
  ) {
    this.def = def;
    scene.events.on('citizen:action', this.complete, this);
    for (const step of def.steps) {
      for (const action of step.actions) {
        if (action.kind !== 'key') continue;
        const handler = (): void => this.complete(step.id);
        const event = `keydown-${action.key}`;
        scene.input.keyboard?.on(event, handler);
        this.listeners.push({ event, handler });
      }
    }
  }

  public update(context: TutorialContext): void {
    this.lastX = context.playerX;
    for (const step of this.def.steps) {
      if (this.completed.has(step.id)) continue;
      if (step.actions.some((a) => a.kind === 'red_light') && context.stoppedInRedLight) {
        this.complete(step.id);
      }
    }
  }

  public get visible(): boolean {
    if (this.isComplete()) return false;
    if (this.def.clearX !== undefined && this.lastX >= this.def.clearX) return false;
    return true;
  }

  public get steps(): TutorialStep[] {
    return this.def.steps;
  }

  public isStepDone(id: string): boolean {
    return this.completed.has(id);
  }

  public destroy(): void {
    this.scene.events.off('citizen:action', this.complete, this);
    for (const { event, handler } of this.listeners) {
      this.scene.input.keyboard?.off(event, handler);
    }
    this.listeners.length = 0;
  }

  private complete(id: string): void {
    this.completed.add(id);
  }

  private isComplete(): boolean {
    return this.def.steps.length > 0 && this.def.steps.every((step) => this.completed.has(step.id));
  }
}