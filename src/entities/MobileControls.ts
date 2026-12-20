import Phaser from 'phaser';
import type { HudSnapshot } from '../types/game';
import {
  isMobileControlsEnabled,
  queueTouchDash,
  queueTouchJump,
  resetTouchInput,
  setTouchMove
} from '../utils/mobile';

interface TouchPill {
  bg: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
}

const PAD_CENTER_X = 126;
const PAD_CENTER_Y = 503;
const PAD_WIDTH = 208;
const PAD_HEIGHT = 70;
const PAD_DEADZONE_PX = 10;

/**
 * Controles táctiles Mobile-First con máximo 3 controles en pantalla:
 * - Plataformas (Niveles 1-4): control deslizante unificado (IZQ/DER) + SALTAR + DASH.
 * - Minibús (Nivel 5): IZQ + DER + TURBO.
 * Incluye multi-touch por pointerId y limpieza total en SHUTDOWN.
 */
export class MobileControls {
  private readonly root: Phaser.GameObjects.Container;
  private readonly platformGroup: Phaser.GameObjects.Container;
  private readonly minibusGroup: Phaser.GameObjects.Container;
  private readonly quickGroup: Phaser.GameObjects.Container;

  private readonly moveKnob: Phaser.GameObjects.Arc;
  private readonly dashBtn: TouchPill;
  private readonly turboBtn: TouchPill;

  private activeMode: 'platformer' | 'minibus' = 'platformer';
  private playingVisible = false;
  private movePointerId: number | null = null;
  private readonly enabled: boolean;

  constructor(private readonly scene: Phaser.Scene) {
    this.enabled = isMobileControlsEnabled();
    this.root = scene.add.container(0, 0).setDepth(50).setVisible(false);
    this.platformGroup = scene.add.container(0, 0);
    this.minibusGroup = scene.add.container(0, 0).setVisible(false);
    this.quickGroup = scene.add.container(0, 0);

    // Control 1 (Plataformas): deslizador / rocker unificado ◀ MOVER ▶
    const padBg = scene.add
      .rectangle(PAD_CENTER_X, PAD_CENTER_Y, PAD_WIDTH, PAD_HEIGHT, 0x0d1117, 0.05)
      .setInteractive({ useHandCursor: true });
    const rim = scene.add.rectangle(PAD_CENTER_X, PAD_CENTER_Y + 10, PAD_WIDTH, 50, 0x0d1117, 0.28)
      .setStrokeStyle(2, 0x58a6ff, 0.8);
    const padHints = scene.add
      .text(PAD_CENTER_X, PAD_CENTER_Y + 8, '◀        ▶', {
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#8b949e'
      })
      .setOrigin(0.5);
    const padCaption = scene.add
      .text(PAD_CENTER_X, PAD_CENTER_Y + 22, 'MOVER', {
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#7dd3fc'
      })
      .setOrigin(0.5);
    this.moveKnob = scene.add
      .circle(PAD_CENTER_X, PAD_CENTER_Y - 1, 16, 0x58a6ff, 0.77)
      .setStrokeStyle(2, 0xf0f6fc, 0.9);

    padBg.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.enabled || !this.playingVisible || this.activeMode !== 'platformer') return;
      this.movePointerId = pointer.id;
      this.applyMovePointer(pointer.x);
    });

    // Control 2 & 3 (Plataformas): SALTAR y DASH
    const jumpBtn = this.createActionButton(768, 503, 104, 70, 'SALTAR', 0x58a6ff, () => {
      if (this.activeMode === 'platformer') queueTouchJump();
    });
    this.dashBtn = this.createActionButton(886, 503, 104, 70, 'DASH', 0x00f5d4, () => {
      if (this.activeMode === 'platformer') queueTouchDash();
    });
    this.platformGroup.add([padBg, rim, padHints, padCaption, this.moveKnob, jumpBtn.bg, jumpBtn.label, this.dashBtn.bg, this.dashBtn.label]);

    // 3 botones (Nivel 5 Minibús): IZQ, DER y TURBO
    const leftBtn = this.createActionButton(76, 474, 108, 72, '◀ IZQ', 0x58a6ff, () => {
      this.emitToGameScene('keydown-LEFT');
    });
    const rightBtn = this.createActionButton(196, 474, 108, 72, 'DER ▶', 0x58a6ff, () => {
      this.emitToGameScene('keydown-RIGHT');
    });
    this.turboBtn = this.createActionButton(860, 474, 144, 72, '⚡ TURBO', 0x00f5d4, () => {
      this.emitToGameScene('keydown-SPACE');
    });
    this.minibusGroup.add([leftBtn.bg, leftBtn.label, rightBtn.bg, rightBtn.label, this.turboBtn.bg, this.turboBtn.label]);

    // Botones rápidos en barra superior (zona libre x=627..719)
    const restartQuick = this.createActionButton(648, 26, 42, 34, '↻', 0x58a6ff, () => {
      this.emitToGameScene('keydown-R');
    });
    const menuQuick = this.createActionButton(698, 26, 42, 34, '☰', 0x8b949e, () => {
      this.emitToGameScene('keydown-ESC');
    });
    this.quickGroup.add([restartQuick.bg, restartQuick.label, menuQuick.bg, menuQuick.label]);

    this.root.add([this.platformGroup, this.minibusGroup, this.quickGroup]);
    this.root.setVisible(this.enabled);
    this.playingVisible = this.enabled;

    scene.input.on('pointermove', this.handlePointerMove, this);
    scene.input.on('pointerup', this.handlePointerUp, this);
    scene.input.on('pointerupoutside', this.handlePointerUp, this);
  }

  public get isEnabled(): boolean {
    return this.enabled;
  }

  public sync(s: HudSnapshot): void {
    const mode = s.mode === 'minibus' ? 'minibus' : 'platformer';
    this.activeMode = mode;
    const isPlaying = s.status === 'playing' || s.status === 'boss';
    this.playingVisible = this.enabled && isPlaying && !s.bossIntroActive;
    this.root.setVisible(this.playingVisible);

    if (!this.playingVisible) {
      if (this.movePointerId !== null) this.releaseMovePointer();
      return;
    }

    this.platformGroup.setVisible(mode === 'platformer');
    this.minibusGroup.setVisible(mode === 'minibus');

    const ready = s.dashReadyRatio >= 1;
    this.dashBtn.bg.setAlpha(ready ? 0.92 : 0.45);
    this.dashBtn.label.setAlpha(ready ? 1 : 0.6);
    const horn = mode === 'minibus' && s.minibusUseHorn;
    this.turboBtn.bg.setAlpha(horn || ready ? 0.92 : 0.45);
    this.turboBtn.label.setText(horn ? 'BOCINA' : '⚡ TURBO').setAlpha(horn || ready ? 1 : 0.6);
  }

  public triggerOverlayAction(key: 'keydown-R' | 'keydown-ESC' | 'keydown-N'): void {
    this.emitToGameScene(key);
  }

  public destroy(): void {
    this.scene.input.off('pointermove', this.handlePointerMove, this);
    this.scene.input.off('pointerup', this.handlePointerUp, this);
    this.scene.input.off('pointerupoutside', this.handlePointerUp, this);
    this.releaseMovePointer();
  }

  private createActionButton(
    x: number,
    y: number,
    w: number,
    h: number,
    text: string,
    accent: number,
    onPress: () => void
  ): TouchPill {
    const bg = this.scene.add
      .rectangle(x, y, w, h, 0x0d1117, 0.84)
      .setStrokeStyle(2, accent, 0.92)
      .setInteractive({ useHandCursor: true });
    const label = this.scene.add
      .text(x, y, text, {
        fontSize: h < 40 ? '14px' : '15px',
        fontStyle: 'bold',
        color: '#f0f6fc'
      })
      .setOrigin(0.5);

    bg.on('pointerdown', () => {
      bg.setFillStyle(0x1f2937, 0.95).setScale(0.95);
      onPress();
    });
    bg.on('pointerup', () => bg.setFillStyle(0x0d1117, 0.84).setScale(1));
    bg.on('pointerout', () => bg.setFillStyle(0x0d1117, 0.84).setScale(1));

    return { bg, label };
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (this.movePointerId !== pointer.id || !this.playingVisible) return;
    if (!pointer.isDown) {
      this.releaseMovePointer();
      return;
    }
    this.applyMovePointer(pointer.x);
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    if (this.movePointerId === pointer.id) {
      this.releaseMovePointer();
    }
  }

  private applyMovePointer(pointerX: number): void {
    const dx = pointerX - PAD_CENTER_X;
    const clampedDx = Phaser.Math.Clamp(dx, -64, 64);
    this.moveKnob.setX(PAD_CENTER_X + clampedDx);
    if (dx < -PAD_DEADZONE_PX) {
      setTouchMove(true, false);
    } else if (dx > PAD_DEADZONE_PX) {
      setTouchMove(false, true);
    } else {
      setTouchMove(false, false);
    }
  }

  private releaseMovePointer(): void {
    this.movePointerId = null;
    this.moveKnob.setX(PAD_CENTER_X);
    setTouchMove(false, false);
    resetTouchInput();
  }

  private emitToGameScene(eventName: string): void {
    for (const activeScene of this.scene.scene.manager.getScenes(true)) {
      const key = activeScene.scene.key;
      if (key === 'LevelScene' || key === 'MinibusScene') {
        activeScene.input.keyboard?.emit(eventName);
        return;
      }
    }
  }
}
