import Phaser from 'phaser';
import { SoundFX } from '../../audio/SoundFX';
import type { BossRoarVariant } from '../../audio/BossRoarFX';
import type { GargoyleScore } from '../../audio/GargoyleScore';
import { GargoyleArena } from './GargoyleArena';
import { spawnBurst, spawnFloatingText, spawnShockwaveRing } from '../../effects/GameJuice';
import type { BossRoarConfig } from '../../types/game';

const INTRO = ['gate', 'stare', 'inhale', 'roar', 'recover'] as const;
export type BossRoarPhase = 'none' | typeof INTRO[number];

export interface BossRoarTelemetry {
  roarCount: number;
  roarActive: boolean;
  roarPhase: BossRoarPhase;
  introFrame?: number;
  gateClosed: boolean;
}

/**
 * Deterministic inhale -> roar visual/audio choreographer for bosses.
 * Runs purely on deltaMs and cleans up all graphics/text on SHUTDOWN or defeat.
 */
export class BossRoarState {
  private readonly gfx: Phaser.GameObjects.Graphics;
  private phase: BossRoarPhase = 'none';
  private variant: BossRoarVariant = 'intro';
  private elapsedInPhaseMs = 0;
  private roarCount = 0;
  private shakeTimerMs = 0;
  private waveTimerMs = 0;
  private papers: Array<{ x: number; y: number; vx: number; vy: number; rot: number; life: number }> = [];
  private destroyed = false;
  private arena?: GargoyleArena;
  private score?: GargoyleScore;
  private silenceRoar?: () => void;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly config: BossRoarConfig,
    private readonly name: string
  ) {
    this.gfx = scene.add.graphics().setDepth(23);
  }

  public getPhase(): BossRoarPhase {
    return this.phase;
  }

  public isActive(): boolean {
    return this.phase !== 'none';
  }

  public get inIntro(): boolean {
    return !!this.arena && this.variant === 'intro' && this.isActive();
  }

  public getTelemetry(): BossRoarTelemetry {
    return {
      roarCount: this.roarCount,
      roarActive: this.phase !== 'none',
      roarPhase: this.phase,
      introFrame: this.arena?.frame,
      gateClosed: this.arena?.closed ?? false
    };
  }

  public getWarningText(): string {
    if (this.phase === 'none') return '';
    if (this.variant === 'enraged') return '⚠ ¡RUGIDO DE MORA! FASE 2';
    return this.config.warningLabel ?? '⚠ FUNCIONARIO GÁRGOLA: ¡RUGE!';
  }

  public trigger(variant: BossRoarVariant, bossX: number, bossY: number): void {
    if (this.destroyed || !this.config.enabled) return;
    this.variant = variant;
    this.phase = 'inhale';
    this.elapsedInPhaseMs = 0;
    this.waveTimerMs = 0;
    this.shakeTimerMs = 0;
    this.roarCount += 1;

    if (variant === 'intro' && this.config.intro) {
      this.phase = 'gate';
      this.arena = new GargoyleArena(this.scene, this.name);
      this.score = SoundFX.getInstance().startGargoyleScore();
      return;
    }
    this.playRoar(this.config);
    spawnBurst(this.scene, bossX, bossY + 12, 0x9aa5b6, 10, 90, 4);
  }

  private playRoar(duration: Pick<BossRoarConfig, 'inhaleMs' | 'roarMs'>): void {
    this.silenceRoar?.();
    this.silenceRoar = SoundFX.getInstance().playBossRoar(this.variant, duration.inhaleMs, duration.roarMs);
  }

  private updateIntro(delta: number): void {
    const timing = this.config.intro;
    if (!timing || !this.arena) return;
    this.elapsedInPhaseMs += delta;
    while (this.phase !== 'none') {
      const duration = timing[`${this.phase}Ms`];
      if (this.elapsedInPhaseMs < duration) {
        this.arena.show(this.phase, this.elapsedInPhaseMs / duration, delta);
        return;
      }
      this.elapsedInPhaseMs -= duration;
      this.arena.show(this.phase, 1, 0);
      this.phase = INTRO[INTRO.indexOf(this.phase) + 1] ?? 'none';
      if (this.phase === 'stare') this.score?.slam();
      if (this.phase === 'inhale') this.playRoar(timing);
      if (this.phase === 'roar') this.score?.impact();
    }
    this.arena.finish();
  }

  public getScaleOffset(): { sx: number; sy: number } {
    if (this.phase === 'inhale') {
      const t = Math.min(1, this.elapsedInPhaseMs / Math.max(1, this.config.inhaleMs));
      return { sx: 1 - 0.08 * t, sy: 1 + 0.1 * t };
    }
    if (this.phase === 'roar') {
      const t = Math.min(1, this.elapsedInPhaseMs / Math.max(1, this.config.roarMs));
      const pulse = Math.sin(this.elapsedInPhaseMs * 0.055) * 0.03 * (1 - t);
      return { sx: 1.1 - 0.1 * t + pulse, sy: 0.94 + 0.06 * t - pulse };
    }
    return { sx: 1, sy: 1 };
  }

  public update(deltaMs: number, bossX: number, bossY: number, facingLeft: boolean): void {
    if (this.destroyed) return;
    if (this.inIntro) return this.updateIntro(deltaMs);
    this.score?.updateCombat();
    this.gfx.clear();
    this.updatePapers(deltaMs);

    if (this.phase === 'none') return;

    this.elapsedInPhaseMs += deltaMs;
    const dir = facingLeft ? -1 : 1;
    const mouthX = bossX + dir * 32;
    const mouthY = bossY - 12;

    if (this.phase === 'inhale') {
      const t = Math.min(1, this.elapsedInPhaseMs / Math.max(1, this.config.inhaleMs));
      const r = Math.max(8, 52 * (1 - t));
      this.gfx.lineStyle(2, 0xffa62b, 0.35 + 0.45 * t);
      this.gfx.strokeCircle(mouthX, mouthY, r);
      this.gfx.fillStyle(0xff6b35, 0.14 * t);
      this.gfx.fillCircle(bossX, bossY, 44 + 8 * t);

      if (this.elapsedInPhaseMs >= this.config.inhaleMs) {
        this.phase = 'roar';
        this.elapsedInPhaseMs = 0;
        this.spawnRoarBurst(mouthX, mouthY, dir);
      }
      return;
    }

    // Active roar: sweeping sonic arcs + periodic camera rumble.
    const ratio = Math.min(1, this.elapsedInPhaseMs / Math.max(1, this.config.roarMs));
    this.drawSonicArcs(mouthX, mouthY, dir, ratio);

    this.shakeTimerMs -= deltaMs;
    if (this.shakeTimerMs <= 0 && ratio < 0.85) {
      this.shakeTimerMs = 150;
      this.scene.cameras.main.shake(140, this.variant === 'enraged' ? 0.011 : 0.0085);
    }

    this.waveTimerMs -= deltaMs;
    if (this.waveTimerMs <= 0 && ratio < 0.72) {
      this.waveTimerMs = 260;
      spawnShockwaveRing(
        this.scene,
        mouthX,
        mouthY,
        this.variant === 'enraged' ? 0xff453a : 0xffa62b,
        this.variant === 'enraged' ? 110 : 88
      );
    }

    if (this.elapsedInPhaseMs >= this.config.roarMs) {
      this.phase = 'none';
      this.elapsedInPhaseMs = 0;
    }
  }

  private spawnRoarBurst(mouthX: number, mouthY: number, dir: number): void {
    const color = this.variant === 'enraged' ? 0xff453a : 0xffa62b;
    const text = this.variant === 'enraged' ? '¡GRRRAAAHHH!' : '¡ROOOAAAR!';
    spawnShockwaveRing(this.scene, mouthX, mouthY, color, 118);
    spawnBurst(this.scene, mouthX, mouthY, color, 14, 190, 5);
    spawnFloatingText(this.scene, mouthX, mouthY - 46, text, '#ffd33d', '15px');
    this.scene.cameras.main.shake(260, this.variant === 'enraged' ? 0.013 : 0.011);

    for (let i = 0; i < 10; i++) {
      this.papers.push({
        x: mouthX,
        y: mouthY + Phaser.Math.Between(-26, 26),
        vx: dir * Phaser.Math.Between(180, 390),
        vy: Phaser.Math.Between(-110, 95),
        rot: Phaser.Math.FloatBetween(0, Math.PI),
        life: Phaser.Math.Between(650, 1100)
      });
    }
  }

  private drawSonicArcs(mouthX: number, mouthY: number, dir: number, ratio: number): void {
    const baseAngle = dir < 0 ? Math.PI : 0;
    const color = this.variant === 'enraged' ? 0xff453a : 0xffa62b;
    for (let i = 0; i < 4; i++) {
      const wave = (ratio * 2.8 + i * 0.25) % 1;
      const radius = 26 + wave * 205;
      const alpha = (1 - wave) * (1 - ratio * 0.35) * 0.95;
      this.gfx.lineStyle(8 - wave * 4.5, i % 2 === 0 ? color : 0xfff3b0, alpha);
      this.gfx.beginPath();
      this.gfx.arc(mouthX, mouthY, radius, baseAngle - 0.62, baseAngle + 0.62);
      this.gfx.strokePath();
    }
  }

  private updatePapers(deltaMs: number): void {
    const dt = deltaMs / 1000;
    for (let i = this.papers.length - 1; i >= 0; i--) {
      const p = this.papers[i];
      p.life -= deltaMs;
      if (p.life <= 0) {
        this.papers.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 65 * dt;
      p.rot += 7 * dt;
      const alpha = Math.min(1, p.life / 300);
      this.gfx.fillStyle(0xf0f6fc, alpha * 0.9);
      this.gfx.fillRect(p.x - 5, p.y - 3, 10, 6);
      this.gfx.fillStyle(0xf85149, alpha * 0.85);
      this.gfx.fillRect(p.x - 4, p.y - 2, 8, 2);
    }
  }

  public stopAudio(): void {
    this.silenceRoar?.();
    this.silenceRoar = undefined;
    this.score?.stop();
    this.score = undefined;
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.stopAudio();
    this.arena?.destroy();
    this.arena = undefined;
    this.papers = [];
    if (this.gfx.active) this.gfx.destroy();
  }
}
