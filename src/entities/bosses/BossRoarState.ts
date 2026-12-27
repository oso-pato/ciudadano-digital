import Phaser from 'phaser';
import type { BossRoarVariant, VocalPhase } from '../../audio/BossRoarFX';
import type { GargoyleScore } from '../../audio/GargoyleScore';
import { SoundFX } from '../../audio/SoundFX';
import { GARGOYLE_FRAMES, ROAR_ACCENT } from '../../data/levelDefs/gargoyle';
import { spawnBurst, spawnFloatingText, spawnShockwaveRing } from '../../effects/GameJuice';
import type { BossRoarConfig } from '../../types/game';
import {
  BOSS_GROUNDED_Y,
  BOSS_SHELF_SPRITE_Y,
  type TaxArenaStage
} from './TaxArenaStage';
import { blowTaxWind } from './TaxBossWind';
import type { Player } from '../Player';


const ENTRANCE_ORDER = ['perch', 'descent', 'land', 'inhale', 'roar', 'recover'] as const;
const ENRAGED_ORDER = ['inhale', 'roar', 'recover'] as const;

export type BossRoarPhase =
  | 'none' | 'perch' | 'descent' | 'land'
  | 'gate' | 'stare' | 'inhale' | 'roar' | 'recover';

export interface BossRoarTelemetry {
  roarCount: number;
  roarActive: boolean;
  roarPhase: BossRoarPhase;
  introFrame?: number;
  landed: boolean;
  arenaShake: number;
  gateClosed: boolean;
}

const DEFAULT_ENTRANCE = {
  perchMs: 420, descentMs: 480, landMs: 480,
  inhaleMs: 520, roarMs: 1280, recoverMs: 520
};
export class BossRoarState {
  private readonly gfx: Phaser.GameObjects.Graphics;
  private phase: BossRoarPhase = 'none';
  private variant: BossRoarVariant = 'intro';
  private elapsedInPhaseMs = 0;
  private roarCount = 0;
  private shakeTimerMs = 0;
  private waveTimerMs = 0;
  private currentFrame: number = GARGOYLE_FRAMES.PERCH_IDLE;
  private hasLanded = false;
  private posX = 0;
  private posY = BOSS_SHELF_SPRITE_Y;
  private startY = BOSS_SHELF_SPRITE_Y;
  private score?: GargoyleScore;
  private silenceRoar?: () => void;
  private destroyed = false;
  private leaning?: Player;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly config: BossRoarConfig,
    private readonly stage: TaxArenaStage
  ) {
    this.gfx = scene.add.graphics().setDepth(23);
    this.posX = stage.shelfX;
  }

  public getPhase(): BossRoarPhase { return this.phase; }
  public isActive(): boolean { return this.phase !== 'none'; }
  public get frame(): number { return this.currentFrame; }
  public get position(): { x: number; y: number } { return { x: this.posX, y: this.posY }; }

  public getTelemetry(): BossRoarTelemetry {
    return {
      roarCount: this.roarCount,
      roarActive: this.phase !== 'none',
      roarPhase: this.phase,
      introFrame: this.variant === 'intro' && this.phase !== 'none' ? this.currentFrame : undefined,
      landed: this.hasLanded,
      arenaShake: this.stage.shakeAmplitude,
      gateClosed: this.stage.isGateClosed
    };
  }

  public getWarningText(): string {
    if (this.phase === 'none') return '';
    if (this.variant === 'enraged') return '⚠ ¡RUGIDO DE MORA! FASE 2';
    if (this.phase === 'perch' || this.phase === 'descent') return '⚠ FUNCIONARIO GÁRGOLA BAJA DEL ESTANTE';
    if (this.phase === 'land') return '⚠ ¡IMPACTO COACTIVO!';
    return this.config.warningLabel ?? '⚠ FUNCIONARIO GÁRGOLA: ¡RUGE!';
  }

  public trigger(variant: BossRoarVariant, bossX: number, bossY: number): void {
    if (this.destroyed || !this.config.enabled) return;
    this.variant = variant;
    this.elapsedInPhaseMs = 0;
    this.waveTimerMs = 0;
    this.shakeTimerMs = 0;
    this.startY = bossY;

    if (variant === 'intro') {
      this.phase = 'perch';
      this.hasLanded = false;
      this.posX = this.stage.shelfX;
      this.posY = BOSS_SHELF_SPRITE_Y;
      this.currentFrame = GARGOYLE_FRAMES.PERCH_IDLE;
      this.stage.closeArenaGate();
      this.score = SoundFX.getInstance().startGargoyleScore();
      this.score?.slam();
      return;
    }

    this.phase = 'inhale';
    this.roarCount += 1;
    this.currentFrame = GARGOYLE_FRAMES.INHALE_OPEN;
    this.playRoar('inhale', this.config.inhaleMs);
    spawnBurst(this.scene, bossX, bossY + 18, 0xff9b42, 12, 110, 4);
  }

  private playRoar(phase: VocalPhase, durationMs: number): void {
    this.silenceRoar?.();
    this.silenceRoar = SoundFX.getInstance().playBossRoar(this.variant, phase, durationMs);
  }

  private getPhaseDuration(phase: BossRoarPhase): number {
    const ent = this.config.entrance ?? DEFAULT_ENTRANCE;
    if (this.variant === 'intro') {
      if (phase === 'perch') return ent.perchMs;
      if (phase === 'descent') return ent.descentMs;
      if (phase === 'land') return ent.landMs;
      if (phase === 'inhale') return ent.inhaleMs;
      if (phase === 'roar') return ent.roarMs;
      if (phase === 'recover') return ent.recoverMs;
      return 1;
    }
    return phase === 'inhale' ? this.config.inhaleMs : phase === 'roar' ? this.config.roarMs : 320;
  }

  public getScaleOffset(): { sx: number; sy: number } {
    if (this.phase === 'land' && this.elapsedInPhaseMs < 130) return { sx: 1.07, sy: 0.92 };
    if (this.phase === 'inhale') {
      const t = Math.min(1, this.elapsedInPhaseMs / Math.max(1, this.getPhaseDuration('inhale')));
      return { sx: 1 - 0.04 * t, sy: 1 + 0.05 * t };
    }
    if (this.phase === 'roar') {
      const t = Math.min(1, this.elapsedInPhaseMs / Math.max(1, this.getPhaseDuration('roar')));
      const pulse = Math.sin(this.elapsedInPhaseMs * 0.06) * 0.03 * (1 - t * 0.5);
      return { sx: 1.05 + pulse, sy: 0.97 - pulse };
    }
    return { sx: 1, sy: 1 };
  }

  public update(deltaMs: number, bossX: number, bossY: number, facingLeft: boolean, player: Player): void {
    if (this.destroyed) return;
    this.score?.updateCombat();
    this.gfx.clear();
    this.resetLean();
    const dir = facingLeft ? -1 : 1;

    if (this.phase === 'none') {
      this.stage.setRoarTremor(0, dir);
      return;
    }

    this.elapsedInPhaseMs += deltaMs;
    let dur = this.getPhaseDuration(this.phase);
    while (this.isActive() && this.elapsedInPhaseMs >= dur) {
      this.elapsedInPhaseMs -= dur;
      this.advancePhase(dir);
      dur = this.getPhaseDuration(this.phase);
    }

    if (!this.isActive()) {
      this.stage.setRoarTremor(0, dir);
      return;
    }

    const t = Phaser.Math.Clamp(this.elapsedInPhaseMs / Math.max(1, dur), 0, 1);
    this.updatePoseAndMovement(t, bossX, bossY);
    this.renderPhaseFX(t, deltaMs, dir, player);
  }

  private advancePhase(dir: number): void {
    const order: readonly BossRoarPhase[] = this.variant === 'intro' ? ENTRANCE_ORDER : ENRAGED_ORDER;
    const next = order[order.indexOf(this.phase) + 1] ?? 'none';
    this.phase = next;

    if (next === 'land') {
      this.hasLanded = true;
      this.posX = this.stage.landX;
      this.posY = BOSS_GROUNDED_Y;
      this.stage.triggerLandingImpact(this.stage.landX, 492);
    } else if (next === 'inhale') {
      this.playRoar('inhale', this.getPhaseDuration('inhale'));
    } else if (next === 'roar') {
      if (this.variant === 'intro') this.roarCount += 1;
      this.playRoar('roar', this.getPhaseDuration('roar'));
      const mouthX = this.posX + dir * 12, mouthY = this.posY - 14;
      const color = this.variant === 'enraged' ? 0xff453a : 0xffa62b;
      spawnShockwaveRing(this.scene, mouthX, mouthY, color, 134);
      spawnBurst(this.scene, mouthX, mouthY, color, 16, 210, 5);
      spawnFloatingText(
        this.scene, this.posX - 18, this.posY - 68,
        this.variant === 'enraged' ? '¡COBROS COACTIVOS!' : '¡ROOOAAAR FISCAL!', '#ffd33d', '15px'
      );
      this.scene.cameras.main.shake(280, this.variant === 'enraged' ? 0.015 : 0.013);
      this.waveTimerMs = 180;
      this.shakeTimerMs = 130;
    } else if (next === 'recover' || next === 'none') {
      this.stage.setRoarTremor(0, dir);
    }
  }

  private updatePoseAndMovement(t: number, bossX: number, bossY: number): void {
    const F = GARGOYLE_FRAMES;
    if (this.phase === 'perch') {
      this.posX = this.stage.shelfX;
      this.posY = BOSS_SHELF_SPRITE_Y;
      this.currentFrame = t < 0.34 ? F.PERCH_IDLE : t < 0.72 ? F.PERCH_WINGS : F.PERCH_LEAP;
      return;
    }
    if (this.phase === 'descent') {
      const arcY = t * t * 1.12 - 0.12 * Math.sin(t * Math.PI);
      this.posX = Phaser.Math.Linear(this.stage.shelfX - 8, this.stage.landX, Phaser.Math.Easing.Sine.Out(t));
      this.posY = Phaser.Math.Linear(BOSS_SHELF_SPRITE_Y - 14, BOSS_GROUNDED_Y, Phaser.Math.Clamp(arcY, 0, 1));
      this.currentFrame = t < 0.34 ? F.DESCENT_GLIDE_1 : t < 0.68 ? F.DESCENT_GLIDE_2 : F.DESCENT_DIVE;
      return;
    }
    this.posX = this.variant === 'intro' ? this.stage.landX : bossX;
    this.posY = this.phase === 'inhale' && this.variant === 'enraged'
      ? Phaser.Math.Linear(this.startY, BOSS_GROUNDED_Y, Math.min(1, t * 1.8))
      : BOSS_GROUNDED_Y;

    if (this.phase === 'land') {
      this.currentFrame = t < 0.28 ? F.LAND_IMPACT : t < 0.54 ? F.LAND_SETTLE : t < 0.78 ? F.LAND_CROUCH : F.STAND_UP;
    } else if (this.phase === 'inhale') {
      this.currentFrame = t < 0.36 ? F.INHALE_OPEN : t < 0.7 ? F.INHALE_HOLD : F.INHALE_STEAM;
    } else if (this.phase === 'roar') {
      const cycle = [F.ROAR_BLAST_1, F.ROAR_BLAST_2, F.ROAR_BLAST_3, F.ROAR_BLAST_4];
      this.currentFrame = t < 0.11 ? F.ROAR_LUNGE : cycle[Math.floor(this.elapsedInPhaseMs / 115) % cycle.length];
    } else if (this.phase === 'recover') {
      this.currentFrame = t < 0.26 ? F.RECOVER_STEAM : t < 0.5 ? F.RECOVER_GLARE : t < 0.82 ? F.RECOVER_GLASSES : F.GROUND_READY_1;
    } else {
      this.posY = bossY;
    }
  }

  private renderPhaseFX(t: number, deltaMs: number, dir: number, player: Player): void {
    const mouthX = this.posX + dir * 12, mouthY = this.posY - 14;
    if (this.phase === 'inhale') {
      this.stage.setRoarTremor(0.15 * t, dir);
      this.gfx.lineStyle(2, 0x7dd3fc, 0.35 + 0.45 * t).strokeCircle(mouthX, mouthY, Math.max(10, 56 * (1 - t)));
      return;
    }
    if (this.phase !== 'roar') {
      this.stage.setRoarTremor(0, dir);
      return;
    }
    const envelope = t < 0.86 ? 1 : (1 - t) / 0.14;
    const accentBoost = Math.abs(t - ROAR_ACCENT) < 0.12 ? 0.22 : 0;
    const enraged = this.variant === 'enraged';
    this.stage.setRoarTremor((enraged ? 1.25 : 1.08) * envelope + accentBoost, dir);
    blowTaxWind(this.gfx, mouthX, mouthY, dir, t, this.elapsedInPhaseMs, enraged, player);
    this.leaning = player;

    this.shakeTimerMs -= deltaMs;
    if (this.shakeTimerMs <= 0 && t < 0.88) {
      this.shakeTimerMs = 135;
      this.scene.cameras.main.shake(130, enraged ? 0.006 : 0.004);
    }
    this.waveTimerMs -= deltaMs;
    if (this.waveTimerMs <= 0 && t < 0.78) {
      this.waveTimerMs = 240;
      spawnShockwaveRing(this.scene, mouthX, mouthY, enraged ? 0xff453a : 0xff7b39, enraged ? 126 : 104);
    }
  }

  private resetLean(): void {
    if (this.leaning?.active) this.leaning.setAngle(0);
    this.leaning = undefined;
  }

  public stopAudio(): void {
    this.resetLean();
    this.silenceRoar?.();
    this.silenceRoar = undefined;
    this.score?.stop();
    this.score = undefined;
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.stopAudio();
    this.stage.setRoarTremor(0, -1);
    if (this.gfx.active) this.gfx.destroy();
  }
}
