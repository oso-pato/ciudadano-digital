// Motivo en re frigio. El pulso se programa con el reloj del audio, sin intervalos de JS.
export class GargoyleScore {
  private readonly bus: GainNode;
  private nextBeat = 0;
  private beat = 0;

  constructor(private readonly ctx: AudioContext) {
    this.bus = ctx.createGain();
    this.bus.gain.value = 0.42;
    this.bus.connect(ctx.destination);
    const now = ctx.currentTime;
    this.note(now, 73.42, 69, 2.1, 0.28, 'triangle', 0.06);
    this.note(now, 110, 110.6, 1.9, 0.14, 'triangle', 0.35);
    this.note(now, 311, 294, 1.4, 0.062, 'sine', 0.45);
  }

  private note(
    at: number, from: number, to: number, duration: number, volume: number,
    type: OscillatorType = 'sine', attack = 0.006
  ): void {
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + duration * 0.8);
    amp.gain.setValueAtTime(0, at);
    amp.gain.linearRampToValueAtTime(volume, at + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(amp).connect(this.bus);
    osc.start(at);
    osc.stop(at + duration);
  }

  public slam(): void {
    const now = this.ctx.currentTime;
    this.note(now, 164, 32, 0.5, 0.54, 'triangle');
    for (const freq of [270, 495, 748, 1310, 2215]) {
      this.note(now, freq, freq * 0.98, 0.7, 0.095);
      this.note(now + 0.11, freq, freq * 0.97, 0.38, 0.045);
    }
    this.note(now + 0.24, 147, 146.5, 1.12, 0.16, 'triangle');
  }

  public impact(): void {
    this.note(this.ctx.currentTime, 130, 29, 0.66, 0.55);
    this.note(this.ctx.currentTime, 80, 35, 1, 0.22, 'triangle');
  }

  public updateCombat(): void {
    const now = this.ctx.currentTime;
    if (this.nextBeat < now) this.nextBeat = now;
    while (this.nextBeat < now + 0.08) {
      const at = this.nextBeat;
      const step = this.beat % 16;
      const root = [73.42, 77.78, 65.41, 55][Math.floor(this.beat / 16) % 4];
      if (step === 0) {
        this.note(at, root, root * 1.01, 3, 0.19, 'triangle', 0.16);
        this.note(at, root * 3, root * 3.02, 2.7, 0.08, 'sine', 0.42);
      }
      if ([0, 3, 6, 8, 11, 12, 14].includes(step)) {
        const f = root * (step === 6 || step === 14 ? 3 : 2);
        this.note(at, f * 1.02, f, 0.37, 0.14, 'triangle', 0.024);
        this.note(at, 135, 42, 0.31, step % 4 === 0 ? 0.32 : 0.16);
      }
      if (step === 4 || step === 12) this.note(at, 1180, 830, 0.18, 0.045, 'triangle');
      this.beat++;
      this.nextBeat += 0.16;
    }
  }

  public stop(): void {
    this.bus.disconnect();
  }
}
