import { playBossRoarFX, type BossRoarVariant, type VocalPhase } from './BossRoarFX';
import { GargoyleScore } from './GargoyleScore';

/**
 * Procedural Web Audio synthesizer for Ciudadano Digital.
 * Safe in headless browsers (Playwright) and resumes cleanly on user gesture.
 */
interface WebkitWindow extends Window {
  webkitAudioContext?: typeof AudioContext;
}

export class SoundFX {
  private static instance: SoundFX;
  private ctx: AudioContext | null = null;

  private constructor() {
    // Lazy init on first sound call so user gestures unlock audio cleanly.
  }

  public static getInstance(): SoundFX {
    if (!SoundFX.instance) {
      SoundFX.instance = new SoundFX();
    }
    return SoundFX.instance;
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtor = window.AudioContext || (window as WebkitWindow).webkitAudioContext;
        if (!AudioCtor) return null;
        this.ctx = new AudioCtor();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => undefined);
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    durationSec: number,
    gainPeak: number,
    delaySec = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, startFreq), now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + durationSec);

      gain.gain.setValueAtTime(gainPeak, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

      osc.start(now);
      osc.stop(now + durationSec);
    } catch {
      // Ignore audio errors in restricted/headless contexts
    }
  }

  public playJump(): void {
    this.tone('sine', 240, 680, 0.11, 0.16);
  }

  public playLand(): void {
    this.tone('triangle', 130, 55, 0.06, 0.08);
  }

  public playDash(): void {
    this.tone('sawtooth', 520, 190, 0.09, 0.12);
    this.tone('sine', 780, 1100, 0.07, 0.07, 0.02);
  }

  public playShoot(): void {
    this.tone('square', 920, 420, 0.07, 0.07);
    this.tone('triangle', 460, 260, 0.06, 0.05, 0.02);
  }

  public playImpact(): void {
    this.tone('triangle', 180, 52, 0.12, 0.14);
  }

  public playPickup(): void {
    this.tone('sine', 660, 880, 0.08, 0.12);
    this.tone('sine', 990, 1320, 0.11, 0.12, 0.06);
  }

  public playPushWave(): void {
    this.tone('sawtooth', 260, 95, 0.18, 0.12);
  }

  public playPlatformCrack(): void {
    this.tone('square', 440, 220, 0.07, 0.07);
  }

  public playBossAttack(): void {
    this.tone('sawtooth', 140, 55, 0.22, 0.16);
  }

  public playBossRoar(variant: BossRoarVariant, phase: VocalPhase, durationMs: number): (() => void) | undefined {
    return playBossRoarFX(this.getContext(), variant, phase, durationMs);
  }

  public startGargoyleScore(): GargoyleScore | undefined {
    const ctx = this.getContext();
    if (ctx) return new GargoyleScore(ctx);
  }

  public playSealTelegraph(): void {
    this.tone('triangle', 260, 420, 0.14, 0.09);
    this.tone('sine', 340, 520, 0.14, 0.07, 0.16);
  }

  public playSealSlam(): void {
    this.tone('sawtooth', 120, 38, 0.24, 0.19);
    this.tone('triangle', 220, 65, 0.14, 0.12, 0.03);
  }

  public playStampPressTelegraph(): void {
    this.tone('square', 340, 460, 0.08, 0.06);
    this.tone('square', 420, 560, 0.07, 0.05, 0.12);
  }

  public playStampPressSlam(): void {
    this.tone('sawtooth', 160, 42, 0.18, 0.18);
    this.tone('square', 90, 48, 0.12, 0.12, 0.02);
  }

  public playBoostPad(): void {
    this.tone('sine', 320, 980, 0.18, 0.13);
    this.tone('sawtooth', 180, 640, 0.12, 0.07, 0.03);
  }

  public playShieldUp(): void {
    this.tone('sine', 300, 740, 0.18, 0.12);
    this.tone('triangle', 480, 960, 0.16, 0.09, 0.06);
  }

  public playShieldBlock(): void {
    this.tone('square', 680, 520, 0.07, 0.08);
  }

  public playShieldBreak(): void {
    this.tone('sawtooth', 620, 140, 0.24, 0.15);
    this.tone('sine', 880, 1240, 0.16, 0.12, 0.05);
  }

  public playFreezeAttack(): void {
    this.tone('sine', 820, 340, 0.22, 0.12);
    this.tone('triangle', 1200, 620, 0.18, 0.08, 0.04);
  }

  public playFreeze(): void {
    this.tone('sine', 620, 210, 0.28, 0.16);
    this.tone('triangle', 980, 420, 0.24, 0.1, 0.05);
  }

  public playHitstop(): void {
    this.tone('square', 220, 80, 0.08, 0.14);
  }

  public playTrafficLightWarn(): void {
    this.tone('square', 520, 400, 0.07, 0.05);
    this.tone('square', 460, 350, 0.07, 0.045, 0.12);
  }

  public playTrafficFine(): void {
    this.tone('sawtooth', 320, 120, 0.22, 0.16);
    this.tone('square', 240, 90, 0.16, 0.1, 0.04);
  }

  public playRadarFlash(): void {
    this.tone('sine', 1200, 2400, 0.1, 0.1);
    this.tone('square', 900, 300, 0.14, 0.08, 0.05);
  }

  public playTrafficCone(): void {
    this.tone('triangle', 420, 240, 0.12, 0.09);
  }

  public playRadarSweep(): void {
    this.tone('sawtooth', 180, 520, 0.3, 0.1);
    this.tone('sine', 640, 320, 0.26, 0.07, 0.06);
  }

  public playCustomsTelegraph(): void {
    this.tone('square', 300, 420, 0.08, 0.06);
    this.tone('triangle', 380, 520, 0.09, 0.05, 0.12);
  }

  public playCustomsThrow(): void {
    this.tone('triangle', 460, 220, 0.12, 0.1);
    this.tone('sawtooth', 260, 140, 0.1, 0.06, 0.04);
  }

  public playCustomsSlam(): void {
    this.tone('sawtooth', 140, 40, 0.22, 0.18);
    this.tone('square', 210, 70, 0.14, 0.11, 0.03);
  }

  public playBusHorn(): void {
    this.tone('square', 220, 262, 0.16, 0.11);
    this.tone('square', 330, 392, 0.16, 0.08, 0.02);
  }

  public playVictory(): void {
    this.tone('triangle', 523.25, 523.25, 0.12, 0.15, 0);
    this.tone('triangle', 659.25, 659.25, 0.12, 0.15, 0.1);
    this.tone('triangle', 783.99, 783.99, 0.14, 0.15, 0.2);
    this.tone('sine', 1046.5, 1046.5, 0.32, 0.18, 0.32);
  }
}
